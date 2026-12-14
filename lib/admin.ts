import 'server-only'
import { createServerSupabase } from './supabase-server'

// 管理者のメールアドレス一覧（環境変数 ADMIN_EMAILS にカンマ区切りで設定）
function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

// ログイン中のユーザーが管理者なら、そのメールアドレスを返す。違えば null。
// 画面側・サーバーアクション側の両方で、操作前に必ずこれで確認する。
export async function getAdminEmail(): Promise<string | null> {
  const supabase = await createServerSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const email = user?.email?.toLowerCase()
  if (email && adminEmails().includes(email)) return email
  return null
}
