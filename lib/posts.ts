// 投稿一覧の取得ロジック。
// サーバー（初期表示・unstable_cacheでキャッシュ）と
// クライアント（無限スクロールの追加読み込み）の両方から呼ぶため、
// next/cache などサーバー専用の仕組みには依存しない純粋な関数にしている。

import { createSupabaseClient } from '@/lib/supabase'
import { jstDayRangeUtc } from '@/lib/date'
import { Post } from '@/types'

export type PostsParams = {
  category?: string
  search?: string
  sort?: string
  date?: string // 'YYYY-MM-DD'(JST) 指定時はその日の投稿だけに絞り込む
  board?: string // 板（クラブ別など）の slug
  offset?: number
  limit?: number
}

// 1ページ分の投稿を取得する
export async function fetchPostsPage(params: PostsParams): Promise<Post[]> {
  const { category, search, sort, date, board, offset = 0, limit = 20 } = params
  const supabase = createSupabaseClient()

  // 並べ替えの方式。人気順は hot（新しくて評価が高いものが上）。
  // hot 列はマイグレーション008で追加されるので、まだ無い場合はいいね数順で代用する。
  const buildQuery = (orderBy: 'hot' | 'likes' | 'created_at') => {
    let query = supabase.from('posts').select('*, comments(count)')

    if (orderBy === 'created_at') {
      query = query.order('created_at', { ascending: false })
    } else {
      query = query.order(orderBy, { ascending: false }).order('created_at', { ascending: false })
    }

    // 板で絞り込み
    if (board) {
      query = query.eq('board', board)
    }

    // カテゴリー絞り込み
    if (category && category !== 'all') {
      query = query.eq('category', category)
    }

    // キーワード検索（フィルター構文を壊す記号は除去）
    if (search) {
      const keyword = search.replace(/[,()%]/g, '').trim()
      if (keyword) {
        query = query.or(`title.ilike.%${keyword}%,body.ilike.%${keyword}%`)
      }
    }

    // 日付で絞り込み（その日のJST 0:00〜翌0:00）
    if (date) {
      const { startUtc, endUtc } = jstDayRangeUtc(date)
      query = query.gte('created_at', startUtc).lt('created_at', endUtc)
    }

    // ページング
    return query.range(offset, offset + limit - 1)
  }

  let { data, error } = await buildQuery(sort === 'popular' ? 'hot' : 'created_at')
  if (error && sort === 'popular') {
    ;({ data, error } = await buildQuery('likes'))
  }

  if (error) {
    console.error('投稿の取得に失敗しました:', error)
    return []
  }

  // comments(count) の結果を comment_count に変換
  const posts: Post[] = (data ?? []).map((post) => ({
    ...post,
    comment_count: (post.comments as { count: number }[])[0]?.count ?? 0,
    comments: undefined,
    // まずは投稿自身の画像をサムネ候補にする
    thumbnail_url: post.image_url ?? null,
  }))

  // 投稿に画像がない場合は、そのスレッドのコメントに貼られた画像を優先的にサムネに使う。
  // （投稿画像 → コメント画像 → カテゴリー絵文字 の優先順）
  const missingIds = posts.filter((p) => !p.thumbnail_url).map((p) => p.id)
  if (missingIds.length > 0) {
    const { data: commentImages } = await supabase
      .from('comments')
      .select('post_id, image_url, created_at')
      .in('post_id', missingIds)
      .not('image_url', 'is', null)
      .order('created_at', { ascending: true })
      .limit(200)

    // 各投稿について、いちばん古い（最初の）画像コメントを採用する
    const firstImageByPost = new Map<string, string>()
    for (const row of commentImages ?? []) {
      const r = row as { post_id: string; image_url: string | null }
      if (r.image_url && !firstImageByPost.has(r.post_id)) {
        firstImageByPost.set(r.post_id, r.image_url)
      }
    }
    for (const p of posts) {
      if (!p.thumbnail_url && firstImageByPost.has(p.id)) {
        p.thumbnail_url = firstImageByPost.get(p.id) ?? null
      }
    }
  }

  // コメント数順はDB側で並べ替えできないため、取得後にJS側で並べ替える
  // （この並べ替えはページング（無限スクロール）とは併用しない前提）
  if (sort === 'comments') {
    posts.sort((a, b) => (b.comment_count ?? 0) - (a.comment_count ?? 0))
  }

  return posts
}
