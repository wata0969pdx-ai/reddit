import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import './globals.css'

export const metadata: Metadata = {
  title: 'サカボード - サッカーファンのコミュニティ',
  description: '日本代表・Jリーグ・海外サッカーについて自由に投稿・コメントできるサッカーファンのコミュニティサイト',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // 管理画面（/control-room）では公開サイトのヘッダー・フッターを出さず、
  // 管理画面が独自の全画面レイアウトを使えるようにする。
  const pathname = (await headers()).get('x-pathname') ?? ''
  const isAdminArea = pathname.startsWith('/control-room')

  return (
    <html lang="ja">
      <body className="min-h-screen" style={{ background: '#f0f4f8' }}>
        {isAdminArea ? (
          children
        ) : (
          <>
            {/* ヘッダー（ガルちゃん風バナー：中央ロゴ＋右に投稿アイコン） */}
            <header style={{ background: 'linear-gradient(180deg, #7cb342 0%, #589b2e 100%)' }} className="text-white shadow-md sticky top-0 z-50">
              <div className="relative max-w-5xl mx-auto px-4 py-4">
                {/* 中央ロゴ */}
                <Link href="/" className="flex flex-col items-center">
                  <span className="flex items-center gap-2 text-2xl font-bold tracking-wide" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.25)' }}>
                    <span>⚽</span>
                    <span>サカボード</span>
                  </span>
                  <span className="text-xs text-white/85 mt-0.5">サッカーファンの掲示板</span>
                </Link>

                {/* 右：投稿（ペン）アイコン */}
                <Link
                  href="/posts/new"
                  aria-label="投稿する"
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl border-2 border-white/80 flex items-center justify-center transition-colors hover:bg-white/15"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                  </svg>
                </Link>
              </div>
            </header>

            {/* メインコンテンツ */}
            <main className="max-w-5xl mx-auto px-4 py-6">
              {children}
            </main>

            {/* フッター */}
            <footer className="text-center text-sm text-gray-400 py-8 mt-8 space-y-2">
              <Link href="/guide" className="text-green-700 font-semibold hover:underline">
                📖 使い方
              </Link>
              <p>© 2026 サカボード - サッカーファンのコミュニティ</p>
            </footer>
          </>
        )}
      </body>
    </html>
  )
}

