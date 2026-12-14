import Link from 'next/link'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { todayJst, jstDayRangeUtc, formatJstDateLabel } from '@/lib/date'
import { formatRelativeTime } from '@/lib/time'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const admin = createAdminSupabase()
  const { startUtc, endUtc } = jstDayRangeUtc(todayJst())

  const [postsRes, commentsRes, todayRes, recentRes] = await Promise.all([
    admin.from('posts').select('*', { count: 'exact', head: true }),
    admin.from('comments').select('*', { count: 'exact', head: true }),
    admin.from('posts').select('*', { count: 'exact', head: true }).gte('created_at', startUtc).lt('created_at', endUtc),
    admin.from('posts').select('id, title, created_at, comments(count)').order('created_at', { ascending: false }).limit(5),
  ])

  const stats = [
    { label: '投稿数', value: postsRes.count ?? 0, color: '#2e7d32' },
    { label: 'コメント数', value: commentsRes.count ?? 0, color: '#0369a1' },
    { label: '今日の投稿', value: todayRes.count ?? 0, color: '#b45309' },
  ]

  type RecentPost = { id: string; title: string; created_at: string; comments: { count: number }[] }
  const recent = (recentRes.data ?? []) as RecentPost[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-800">ダッシュボード</h1>
        <p className="text-sm text-gray-500 mt-1">{formatJstDateLabel(todayJst())} 時点</p>
      </div>

      {/* 統計カード */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="text-3xl font-bold mt-1" style={{ color: s.color }}>
              {s.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* 最近の投稿 */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-700">最近の投稿</h2>
          <Link href="/control-room/posts" className="text-sm font-semibold text-green-700 hover:underline">
            すべて見る
          </Link>
        </div>
        <ul className="divide-y divide-gray-100">
          {recent.length === 0 ? (
            <li className="px-5 py-6 text-sm text-gray-400 text-center">投稿がありません</li>
          ) : (
            recent.map((p) => (
              <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <Link href={`/posts/${p.id}`} target="_blank" className="text-sm text-gray-800 hover:text-green-700 truncate">
                  {p.title}
                </Link>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  💬 {p.comments?.[0]?.count ?? 0}・{formatRelativeTime(p.created_at)}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
