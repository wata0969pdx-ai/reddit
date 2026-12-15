import { createAdminSupabase } from '@/lib/supabase-admin'
import { formatRelativeTime } from '@/lib/time'
import { banIp, unbanIp } from '@/app/control-room/actions'
import ConfirmSubmit from '@/components/admin/ConfirmSubmit'

export const dynamic = 'force-dynamic'

type Ban = { ip: string; reason: string | null; created_at: string }

export default async function AdminBansPage() {
  const admin = createAdminSupabase()
  const { data } = await admin
    .from('banned_ips')
    .select('ip, reason, created_at')
    .order('created_at', { ascending: false })

  const bans = (data ?? []) as Ban[]

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-gray-800">アクセス禁止（IP）</h1>

      {/* 手動でIPを追加 */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-bold text-gray-700 text-sm mb-3">IPを手動で禁止する</h2>
        <form action={banIp} className="flex flex-col sm:flex-row gap-2">
          <input
            name="ip"
            placeholder="IPアドレス（例：203.0.113.1）"
            required
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <input
            name="reason"
            placeholder="理由（任意）"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button type="submit" className="px-5 py-2 rounded-lg text-sm font-semibold text-white whitespace-nowrap" style={{ background: '#c2410c' }}>
            禁止する
          </button>
        </form>
      </div>

      {/* 禁止中のIP一覧 */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="font-bold text-gray-700 text-sm">禁止中のIP（{bans.length}件）</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-4 py-3 font-semibold whitespace-nowrap">IPアドレス</th>
                <th className="px-4 py-3 font-semibold">理由</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">禁止日時</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bans.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-400">禁止中のIPはありません</td>
                </tr>
              ) : (
                bans.map((b) => (
                  <tr key={b.ip} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-800">{b.ip}</td>
                    <td className="px-4 py-3 text-gray-600">{b.reason ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-400">{formatRelativeTime(b.created_at)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <form action={unbanIp}>
                        <input type="hidden" name="ip" value={b.ip} />
                        <ConfirmSubmit message={`IP ${b.ip} の禁止を解除しますか？`} className="text-xs font-semibold text-green-700 hover:text-green-900 hover:underline">
                          解除
                        </ConfirmSubmit>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
