import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'サカボード - サッカーファンのコミュニティ',
  description: '日本代表・Jリーグ・海外サッカーについて自由に投稿・コメントできるサッカーファンのコミュニティサイト',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className="min-h-screen" style={{ background: '#f0f4f8' }}>
        {/* ヘッダー（サッカーの芝をイメージした黄緑） */}
        <header style={{ background: 'linear-gradient(180deg, #7cb342 0%, #589b2e 100%)' }} className="text-white shadow-md sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            {/* ロゴ */}
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">⚽</span>
              <span className="text-xl font-bold tracking-tight" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.25)' }}>サカボード</span>
            </Link>

            {/* 投稿ボタン（緑ヘッダーで目立つよう白地＋緑文字） */}
            <Link
              href="/posts/new"
              className="text-sm font-bold px-4 py-2 rounded-full transition-colors shadow-sm hover:bg-green-50"
              style={{ background: 'white', color: '#4e8a2f' }}
            >
              + 投稿する
            </Link>
          </div>
        </header>

        {/* メインコンテンツ */}
        <main className="max-w-5xl mx-auto px-4 py-6">
          {children}
        </main>

        {/* フッター */}
        <footer className="text-center text-sm text-gray-400 py-8 mt-8">
          <p>© 2025 サカボード - サッカーファンのコミュニティ</p>
        </footer>
      </body>
    </html>
  )
}
