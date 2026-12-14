import Link from 'next/link'
import AdminNav from './AdminNav'
import { signOut } from '@/app/control-room/actions'

type Props = {
  email: string
  children: React.ReactNode
}

// WordPressの管理画面のような、左サイドバー＋上部バーのレイアウト
export default function AdminShell({ email, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-100 md:flex">
      {/* サイドバー */}
      <aside className="bg-[#20392b] text-white md:w-60 md:min-h-screen md:flex md:flex-col flex-shrink-0">
        <div className="px-4 py-4 flex items-center gap-2 border-b border-white/10">
          <span className="text-xl">⚽</span>
          <span className="font-bold tracking-tight">サカボード管理</span>
        </div>

        <div className="p-3 md:flex-1">
          <AdminNav />
        </div>

        <div className="p-3 border-t border-white/10">
          <p className="text-xs text-white/60 mb-2 break-all">{email}</p>
          <form action={signOut}>
            <button
              type="submit"
              className="w-full text-sm font-semibold bg-white/10 hover:bg-white/20 text-white rounded-md py-2 transition-colors"
            >
              ログアウト
            </button>
          </form>
        </div>
      </aside>

      {/* メイン */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
          <span className="font-bold text-gray-700">管理画面</span>
          <Link
            href="/"
            target="_blank"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            サイトを見る ↗
          </Link>
        </header>
        <main className="p-4 sm:p-6 flex-1">{children}</main>
      </div>
    </div>
  )
}
