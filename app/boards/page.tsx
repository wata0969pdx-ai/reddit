import Link from 'next/link'
import { BOARDS, BOARD_GROUPS } from '@/lib/boards'

export const metadata = {
  title: 'クラブ別の板 - サカボード',
  description: '日本代表・Jクラブ・海外クラブごとの掲示板一覧',
}

export default function BoardsPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <nav className="text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-green-700">ホーム</Link>
        <span className="mx-2">›</span>
        <span>クラブ別の板</span>
      </nav>

      <h1 className="text-xl font-bold text-gray-800 mb-1">クラブ別の板</h1>
      <p className="text-sm text-gray-500 mb-6">応援しているチームの板で語り合おう。</p>

      <div className="space-y-6">
        {BOARD_GROUPS.map((g) => (
          <section key={g.key}>
            <h2 className="text-sm font-bold text-gray-500 mb-2">{g.label}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BOARDS.filter((b) => b.group === g.key).map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/?board=${b.slug}`}
                    className="flex items-center gap-3 bg-white rounded-lg border border-gray-200 px-4 py-3 hover:border-green-400 hover:shadow-sm transition-all"
                  >
                    <span className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: b.color }} aria-hidden />
                    <span className="font-semibold text-gray-800 truncate">{b.name}</span>
                    <span className="ml-auto text-gray-300" aria-hidden>›</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
