import Link from 'next/link'
import { createAdminSupabase } from '@/lib/supabase-admin'
import { getIpsForTargets } from '@/lib/moderation'
import { formatRelativeTime } from '@/lib/time'
import { deleteComment, banIp } from '@/app/control-room/actions'
import ConfirmSubmit from '@/components/admin/ConfirmSubmit'

export const dynamic = 'force-dynamic'

type Row = {
  id: string
  post_id: string
  body: string
  created_at: string
  image_url: string | null
}

export default async function AdminCommentsPage() {
  const admin = createAdminSupabase()
  const { data } = await admin
    .from('comments')
    .select('id, post_id, body, created_at, image_url')
    .order('created_at', { ascending: false })
    .limit(50)

  const comments = (data ?? []) as Row[]
  const ipMap = await getIpsForTargets('comment', comments.map((c) => c.id))

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-gray-800">コメント管理</h1>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-4 py-3 font-semibold">コメント</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">スレッド</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">IPアドレス</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">投稿日時</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {comments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">コメントがありません</td>
                </tr>
              ) : (
                comments.map((c) => {
                  const ip = ipMap.get(c.id)
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 max-w-md">
                        <p className="text-gray-800 line-clamp-2">{c.body}</p>
                        {c.image_url && <span className="text-xs text-gray-400">［画像あり］</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link href={`/posts/${c.post_id}`} target="_blank" className="text-green-700 hover:underline text-xs font-semibold">
                          スレッドを見る ↗
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-600">{ip ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-400">{formatRelativeTime(c.created_at)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <form action={deleteComment}>
                            <input type="hidden" name="id" value={c.id} />
                            <ConfirmSubmit message="このコメントを削除しますか？" className="text-xs font-semibold text-red-600 hover:text-red-800 hover:underline">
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
      <p className="text-xs text-gray-400">最新50件を表示しています。IPは記録が有効なコメントのみ表示されます。</p>
    </div>
  )
}
