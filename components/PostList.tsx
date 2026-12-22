'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import PostCard from './PostCard'
import { Post } from '@/types'
import { fetchPostsPage } from '@/lib/posts'

const PAGE_SIZE = 20

type Props = {
  initialPosts: Post[]
  category?: string
  search?: string
  sort?: string
  date?: string
  board?: string
  // さらに読み込める余地があるか（コメント数順・日付指定時などは false）
  canLoadMore: boolean
}

// 投稿一覧＋無限スクロール。初期ぶんはサーバーから受け取り、
// 画面下に近づいたらブラウザから次のページを取得して追記する。
export default function PostList({ initialPosts, category, search, sort, date, board, canLoadMore }: Props) {
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [hasMore, setHasMore] = useState(canLoadMore && initialPosts.length >= PAGE_SIZE)
  const [loading, setLoading] = useState(false)
  const loadingRef = useRef(false) // 多重実行の防止
  const sentinelRef = useRef<HTMLDivElement>(null)

  // 絞り込み条件が変わってサーバーから新しい初期ぶんが来たらリセットする
  // （Reactの推奨パターン：effectではなく、描画中に前回の値と比べて調整する）
  const [prevInitial, setPrevInitial] = useState(initialPosts)
  const [prevCanLoadMore, setPrevCanLoadMore] = useState(canLoadMore)
  if (initialPosts !== prevInitial || canLoadMore !== prevCanLoadMore) {
    setPrevInitial(initialPosts)
    setPrevCanLoadMore(canLoadMore)
    setPosts(initialPosts)
    setHasMore(canLoadMore && initialPosts.length >= PAGE_SIZE)
  }

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return
    loadingRef.current = true
    setLoading(true)
    try {
      const next = await fetchPostsPage({
        category,
        search,
        sort,
        date,
        board,
        offset: posts.length,
        limit: PAGE_SIZE,
      })
      setPosts((prev) => [...prev, ...next])
      setHasMore(next.length >= PAGE_SIZE)
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }, [hasMore, posts.length, category, search, sort, date, board])

  // 画面下のセンチネルが見えたら追加読み込み
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { rootMargin: '300px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [loadMore])

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 overflow-hidden">
        {posts.map((post, i) => (
          <PostCard key={post.id} post={post} rank={i + 1} />
        ))}
      </div>

      {hasMore && (
        <div ref={sentinelRef} className="py-6 text-center text-sm text-gray-400">
          {loading ? '読み込み中…' : 'さらに読み込み中…'}
        </div>
      )}
    </>
  )
}
