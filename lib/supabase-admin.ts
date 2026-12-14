import 'server-only'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// service_role キーは RLS を無視できる強力な鍵。絶対にクライアント（ブラウザ）に出さない。
// 管理者だけが使う削除などのサーバー処理で、サーバー側からのみ利用する。
export function createAdminSupabase() {
  if (!serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY が設定されていません')
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
