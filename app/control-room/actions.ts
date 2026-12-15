'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { getAdminEmail } from '@/lib/admin'

type SignInState = { error?: string }

// 管理者ログイン。メール/パスワードで認証し、管理者許可リストにいるか確認する。
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { error: 'メールアドレスとパスワードを入力してください' }
  }

  const supabase = await createServerSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    return { error: 'メールアドレスまたはパスワードが違います' }
  }

  // ログインできても、管理者許可リストに無ければ締め出す
  const adminEmail = await getAdminEmail()
  if (!adminEmail) {
    await supabase.auth.signOut()
    return { error: 'このアカウントには管理者権限がありません' }
  }

  redirect('/control-room')
}

// ログアウト
export async function signOut() {
  const supabase = await createServerSupabase()
  await supabase.auth.signOut()
  redirect('/control-room/login')
}

// 投稿を削除（管理者のみ）。サーバー側で権限を確認してから service_role で実行。
export async function deletePost(formData: FormData) {
  const adminEmail = await getAdminEmail()
  if (!adminEmail) throw new Error('権限がありません')

  const id = String(formData.get('id') ?? '')
  if (!id) throw new Error('IDがありません')

  const admin = createAdminSupabase()
  const { error } = await admin.from('posts').delete().eq('id', id)
  if (error) throw error

  updateTag('posts') // 公開側の一覧キャッシュを即時更新
  revalidatePath('/control-room/posts')
  revalidatePath('/control-room')
}

// コメントを削除（管理者のみ）
export async function deleteComment(formData: FormData) {
  const adminEmail = await getAdminEmail()
  if (!adminEmail) throw new Error('権限がありません')

  const id = String(formData.get('id') ?? '')
  if (!id) throw new Error('IDがありません')

  const admin = createAdminSupabase()
  const { error } = await admin.from('comments').delete().eq('id', id)
  if (error) throw error

  updateTag('posts') // コメント数が変わるので公開側も更新
  revalidatePath('/control-room/comments')
  revalidatePath('/control-room')
}

// IPをアクセス禁止にする（管理者のみ）
export async function banIp(formData: FormData) {
  const adminEmail = await getAdminEmail()
  if (!adminEmail) throw new Error('権限がありません')

  const ip = String(formData.get('ip') ?? '').trim()
  if (!ip || ip === 'unknown') return

  const reason = String(formData.get('reason') ?? '').trim() || null

  const admin = createAdminSupabase()
  const { error } = await admin.from('banned_ips').upsert({ ip, reason })
  if (error) throw error

  revalidatePath('/control-room/bans')
  revalidatePath('/control-room/posts')
  revalidatePath('/control-room/comments')
}

// IPのアクセス禁止を解除する（管理者のみ）
export async function unbanIp(formData: FormData) {
  const adminEmail = await getAdminEmail()
  if (!adminEmail) throw new Error('権限がありません')

  const ip = String(formData.get('ip') ?? '').trim()
  if (!ip) return

  const admin = createAdminSupabase()
  const { error } = await admin.from('banned_ips').delete().eq('ip', ip)
  if (error) throw error

  revalidatePath('/control-room/bans')
}
