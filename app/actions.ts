'use server'

import { updateTag } from 'next/cache'
import { headers } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { getClientIp } from '@/lib/ip'
import { isIpBanned, logRequest } from '@/lib/moderation'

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
}): Promise<{ id?: string; error?: string }> {
  const title = input.title?.trim()
  const body = input.body?.trim()
  if (!title || !body) return { error: 'タイトルと本文を入力してください' }

  const ip = await getClientIp()
  if (await isIpBanned(ip)) return { error: BAN_MESSAGE }

  const ua = (await headers()).get('user-agent')
  const client = await getWriteClient()
  const { data, error } = await client
    .from('posts')
    .insert({ title, body, category: input.category, image_url: input.imageUrl })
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
