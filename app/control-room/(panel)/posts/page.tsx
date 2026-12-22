import Link from 'next/link'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { getIpsForTargets } from '@/lib/moderation'
import { CATEGORY_LABELS } from '@/types'
import { getBoard } from '@/lib/boards'
import { formatRelativeTime } from '@/lib/time'
import { deletePost, banIp } from '@/app/control-room/actions'
import ConfirmSubmit from '@/components/admin/ConfirmSubmit'

export const dynamic = 'force-dynamic'

type Row = {
  id: string
  title: string
  category: string
  likes: number
  dislikes?: number
  board?: string | null
  created_at: string
  comments: { count: number }[]
}

export default async function AdminPostsPage() {
  const admin = createAdminSupabase()
  const { data } = await admin
    .from('posts')
    // '*' にしておくと、マイグレーション前（dislikes/board 列が無い）でも壊れない
    .select('*, comments(count)')
    .order('created_at', { ascending: false })
    .limit(50)

  const posts = (data ?? []) as Row[]
  const ipMap = await getIpsForTargets('post', posts.map((p) => p.id))

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-gray-800">投稿管理</h1>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-4 py-3 font-semibold">タイトル</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">カテゴリー</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">板</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">評価</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">コメント</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">IPアドレス</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">投稿日時</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">投稿がありません</td>
                </tr>
              ) : (
                posts.map((p) => {
                  const ip = ipMap.get(p.id)
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 max-w-xs">
                        <Link href={`/posts/${p.id}`} target="_blank" className="text-gray-800 hover:text-green-700 font-medium line-clamp-1">
                          {p.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">{CATEGORY_LABELS[p.category] ?? p.category}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">{getBoard(p.board)?.name ?? '総合'}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <span className="text-green-700 font-semibold">+{p.likes ?? 0}</span>
                        <span className="text-gray-400 ml-1.5">-{p.dislikes ?? 0}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">{p.comments?.[0]?.count ?? 0}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-600">{ip ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">{formatRelativeTime(p.created_at)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <form action={deletePost}>
                            <input type="hidden" name="id" value={p.id} />
                            <ConfirmSubmit message="この投稿を削除しますか？コメントも一緒に削除されます。" className="text-xs font-semibold text-red-600 hover:text-red-800 hover:underline">
                              削除
                            </ConfirmSubmit>
                          </form>
                          {ip && (
                            <form action={banIp}>
                              <input type="hidden" name="ip" value={ip} />
                              <ConfirmSubmit message={`IP ${ip} をアクセス禁止にしますか？`} className="text-xs font-semibold text-orange-600 hover:text-orange-800 hover:underline">
                                IP禁止
                              </ConfirmSubmit>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-gray-400">最新50件を表示しています。IPは記録が有効な投稿のみ表示されます。</p>
    </div>
  )
}
