'use server'

import { createHash, randomUUID } from 'node:crypto'
import { revalidateTag, updateTag } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { getClientIp } from '@/lib/ip'
import { isIpBanned, logRequest } from '@/lib/moderation'
import { getBoard } from '@/lib/boards'

// 投稿一覧・人気投稿のキャッシュ（tag: 'posts'）を即座に無効化する。
export async function revalidatePosts() {
  updateTag('posts')
}

// 書き込み用クライアント：service_role があればそれを、無ければ匿名サーバークライアントを使う。
// （service_role 未設定でも投稿が止まらないようにするため）
async function getWriteClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return createAdminSupabase()
  return await createServerSupabase()
}

const BAN_MESSAGE = 'アクセスが制限されています。投稿できません。'

// 投稿を作成（サーバー経由）。IPを記録し、BAN済みIPは拒否する。
export async function createPost(input: {
  title: string
  body: string
  category: string
  imageUrl: string | null
  board?: string | null
}): Promise<{ id?: string; error?: string }> {
  const title = input.title?.trim()
  const body = input.body?.trim()
  if (!title || !body) return { error: 'タイトルと本文を入力してください' }

  // 板は一覧にあるものだけ受け付ける（未指定は「総合」）
  const board = getBoard(input.board)?.slug ?? null

  const ip = await getClientIp()
  if (await isIpBanned(ip)) return { error: BAN_MESSAGE }

  const ua = (await headers()).get('user-agent')
  const client = await getWriteClient()
  const row: Record<string, unknown> = { title, body, category: input.category, image_url: input.imageUrl }
  // 板の列はマイグレーション008で追加。未指定のときは列自体を送らない（移行前でも投稿できるように）
  if (board) row.board = board
  const { data, error } = await client
    .from('posts')
    .insert(row)
    .select('id')
    .single()

  if (error || !data) return { error: '投稿に失敗しました。もう一度お試しください。' }

  await logRequest('post', data.id, ip, ua)
  updateTag('posts')
  return { id: data.id }
}

// コメントを作成（サーバー経由）。IPを記録し、BAN済みIPは拒否する。
export async function createComment(input: {
  postId: string
  body: string
  replyToId: string | null
  imageUrl: string | null
}): Promise<{ ok?: boolean; error?: string }> {
  const body = input.body?.trim()
  if (!body) return { error: 'コメントを入力してください' }

  const ip = await getClientIp()
  if (await isIpBanned(ip)) return { error: BAN_MESSAGE }

  const ua = (await headers()).get('user-agent')
  const client = await getWriteClient()
  const { data, error } = await client
    .from('comments')
    .insert({
      post_id: input.postId,
      body,
      reply_to_id: input.replyToId,
      image_url: input.imageUrl,
    })
    .select('id')
    .single()

  if (error || !data) return { error: 'コメントの送信に失敗しました。もう一度お試しください。' }

  await logRequest('comment', data.id, ip, ua)
  updateTag('posts')
  return { ok: true }
}

// ---------- ＋／−投票 ----------

const VOTER_COOKIE = 'sakaboard_voter'

// 投票者を見分ける匿名ID（サーバーが発行し、Cookieに保存。JavaScriptからは読めない）
async function getOrCreateVoterId(): Promise<string> {
  const store = await cookies()
  const existing = store.get(VOTER_COOKIE)?.value
  if (existing && /^[0-9a-f-]{36}$/.test(existing)) return existing
  const id = randomUUID()
  store.set(VOTER_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365 * 2, // 2年
  })
  return id
}

// IPはそのまま保存せず、秘密の値を混ぜてハッシュ化する（あとから元のIPに戻せないように）
function hashIp(ip: string): string | null {
  if (!ip || ip === 'unknown') return null
  const salt = process.env.IP_HASH_SALT ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex')
}

export type VoteResult =
  | { likes: number; dislikes: number; myVote: -1 | 0 | 1 }
  | { error: string }

// 投票する。value は「押したあとの状態」（1=＋、-1=−、0=取り消し）
export async function vote(input: {
  targetType: 'post' | 'comment'
  targetId: string
  value: -1 | 0 | 1
}): Promise<VoteResult> {
  const { targetType, targetId, value } = input
  if (targetType !== 'post' && targetType !== 'comment') return { error: '不正なリクエストです' }
  if (![-1, 0, 1].includes(value)) return { error: '不正なリクエストです' }
  if (!/^[0-9a-f-]{36}$/i.test(targetId)) return { error: '不正なリクエストです' }

  // 投票は service_role（サーバー専用キー）でだけ記録できる
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { error: '投票は準備中です' }

  const ip = await getClientIp()
  if (await isIpBanned(ip)) return { error: 'アクセスが制限されています。' }

  const voterId = await getOrCreateVoterId()
  const admin = createAdminSupabase()
  const { data, error } = await admin.rpc('cast_vote', {
    p_type: targetType,
    p_id: targetId,
    p_voter: voterId,
    p_value: value,
    p_ip_hash: hashIp(ip),
  })

  const row = Array.isArray(data) ? data[0] : data
  if (error || !row) return { error: '投票できませんでした。時間をおいてお試しください。' }

  // 投稿の評価は人気順（hot）に影響するので一覧キャッシュを更新。
  // 投票のたびに即時無効化すると負荷が上がるため、裏で入れ替える方式（max）にする
  if (targetType === 'post') revalidateTag('posts', 'max')

  return {
    likes: row.out_likes ?? 0,
    dislikes: row.out_dislikes ?? 0,
    myVote: (row.out_my_vote ?? 0) as -1 | 0 | 1,
  }
}
