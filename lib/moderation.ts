import 'server-only'
import { createAdminSupabase } from './supabase-admin'

// IPログ・BANは service_role（サーバー専用キー）が必要。
// 未設定でも投稿自体は止めないよう、ここは「ベストエフォート」で安全に失敗する。
function adminAvailable(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
}

// 指定IPがBANされているか（未設定・テーブル未作成時は false 扱い）
export async function isIpBanned(ip: string): Promise<boolean> {
  if (!adminAvailable() || !ip || ip === 'unknown') return false
  try {
    const admin = createAdminSupabase()
    const { data, error } = await admin.from('banned_ips').select('ip').eq('ip', ip).maybeSingle()
    if (error) return false
    return Boolean(data)
  } catch {
    return false
  }
}

// 投稿・コメントの作成元IPを記録する（失敗しても無視）
export async function logRequest(
  targetType: 'post' | 'comment',
  targetId: string,
  ip: string,
  userAgent: string | null
): Promise<void> {
  if (!adminAvailable()) return
  try {
    const admin = createAdminSupabase()
    await admin.from('request_log').insert({
      target_type: targetType,
      target_id: targetId,
      ip,
      user_agent: userAgent,
    })
  } catch {
    // ログ失敗で投稿を止めない
  }
}

// 管理画面用：対象ID → IP のマップを返す（最初に記録されたIPを採用）
export async function getIpsForTargets(
  targetType: 'post' | 'comment',
  ids: string[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  if (!adminAvailable() || ids.length === 0) return map
  try {
    const admin = createAdminSupabase()
    const { data } = await admin
      .from('request_log')
      .select('target_id, ip')
      .eq('target_type', targetType)
      .in('target_id', ids)
    for (const r of (data ?? []) as { target_id: string; ip: string | null }[]) {
      if (r.ip && !map.has(r.target_id)) map.set(r.target_id, r.ip)
    }
  } catch {
    // 取得失敗時は空マップ
  }
  return map
}
