import { Suspense } from 'react'
import { unstable_cache } from 'next/cache'
import { createSupabaseClient } from '@/lib/supabase'
import { fetchPostsPage } from '@/lib/posts'
import CategoryFilter from '@/components/CategoryFilter'
import SearchBar from '@/components/SearchBar'
import TabBar from '@/components/TabBar'
import DateNav from '@/components/DateNav'
import PostList from '@/components/PostList'
import Sidebar from '@/components/Sidebar'
import Link from 'next/link'
import { Post } from '@/types'

type SearchParams = Promise<{ category?: string; search?: string; sort?: string; date?: string; find?: string }>

// 1ページあたりの件数（無限スクロールの単位）。PostList 側と合わせる。
const PAGE_SIZE = 20
// 日付指定・コメント数順など、ページングしない表示での取得上限
const CAP = 100
// 一覧キャッシュの再検証間隔（秒）。新規投稿/コメントは updateTag('posts') で即時反映。
const REVALIDATE_SECONDS = 30

// 初期表示ぶんの投稿を取得（キャッシュ対象）。引数は自動でキャッシュキーになる。
const getInitialPosts = unstable_cache(
  async (
    category?: string,
    search?: string,
    sort?: string,
    date?: string,
    limit?: number
  ): Promise<Post[]> => fetchPostsPage({ category, search, sort, date, offset: 0, limit }),
  ['home-posts'],
  { revalidate: REVALIDATE_SECONDS, tags: ['posts'] }
)

// サイドバー用：いいねが多い人気の投稿を取得する（キャッシュ対象）
const fetchPopularPosts = unstable_cache(
  async (): Promise<Post[]> => {
    const supabase = createSupabaseClient()
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('likes', { ascending: false })
      .limit(5)

    if (error) {
      console.error('人気の投稿の取得に失敗しました:', error)
      return []
    }

    return data ?? []
  },
  ['popular-posts'],
  { revalidate: REVALIDATE_SECONDS, tags: ['posts'] }
)

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const { category, search, sort, date, find } = await searchParams

  // 表示モードの判定
  const isDateMode = Boolean(date)
  const isComments = sort === 'comments'
  // 新着順・人気順の通常表示だけ無限スクロール（日付指定・コメント数順は全件表示）
  const paginated = !isDateMode && !isComments
  const limit = paginated ? PAGE_SIZE : CAP

  // 投稿一覧とサイドバー用の人気投稿を並行して取得する
  const [posts, popularPosts] = await Promise.all([
    getInitialPosts(category, search, sort, date, limit),
    fetchPopularPosts(),
  ])

  return (
    <div className="flex gap-6 items-start">
      {/* 左：メインカラム */}
      <div className="flex-1 min-w-0">
        {/* ページタイトル */}
        <div className="mb-4">
          <h1 className="text-lg font-bold text-gray-700">
            {search ? `「${search}」の検索結果` : category && category !== 'all' ? '絞り込み結果' : '最新の投稿'}
          </h1>
        </div>

        {/* アイコンタブバー（並べ替え＋さがす） */}
        <Suspense fallback={<div className="h-14 bg-gray-100 animate-pulse mb-4 -mx-4" />}>
          <TabBar />
        </Suspense>

        {/* 検索・カテゴリー */}
        <div>
          {/* 検索ボックスは「さがす」タブを押したとき、または検索中のみ表示 */}
          {(find || search) && (
            <Suspense fallback={<div className="h-10 bg-gray-100 rounded-full animate-pulse mb-4" />}>
              <SearchBar />
            </Suspense>
          )}

          {/* カテゴリーフィルター */}
          <Suspense fallback={<div className="h-10 bg-gray-100 rounded animate-pulse mb-4" />}>
            <CategoryFilter />
          </Suspense>
        </div>

        {/* 日付ナビ（検索中は非表示） */}
        {!search && (
          <Suspense fallback={<div className="h-6 bg-gray-100 rounded animate-pulse mb-4" />}>
            <DateNav />
          </Suspense>
        )}

        {/* 投稿一覧 */}
        {posts.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">⚽</p>
            {search ? (
              <>
                <p className="text-sm">「{search}」に一致する投稿が見つかりませんでした</p>
                <Link href="/" className="inline-block mt-4 text-sm font-semibold text-green-700 hover:underline">
                  検索条件をクリアする
                </Link>
              </>
            ) : isDateMode ? (
              <>
                <p className="text-sm">この日の投稿はありません</p>
                <Link href="/" className="inline-block mt-4 text-sm font-semibold text-green-700 hover:underline">
                  最近の投稿をすべて見る
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm">まだ投稿がありません</p>
                <p className="text-sm">最初の投稿をしてみましょう！</p>
                <Link
                  href="/posts/new"
                  className="inline-block mt-4 text-sm font-semibold px-6 py-2 rounded-full text-white"
                  style={{ background: '#2e7d32' }}
                >
                  投稿する
                </Link>
              </>
            )}
          </div>
        ) : (
          <PostList
            initialPosts={posts}
            category={category}
            search={search}
            sort={sort}
            date={date}
            canLoadMore={paginated}
          />
        )}
      </div>

      {/* 右：サイドバー */}
      <Sidebar popularPosts={popularPosts} />
    </div>
  )
}
