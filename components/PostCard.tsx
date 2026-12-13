import Link from 'next/link'
import { Post, CATEGORY_THUMB, DEFAULT_THUMB } from '@/types'
import { formatRelativeTime } from '@/lib/time'

type Props = {
  post: Post
  rank?: number
}

// ランキング順位に応じたバッジの色（画像の上でも読めるように調整）
// 1〜3位は金色、それ以降は半透明の濃いグレー。
function rankBadgeClass(rank: number): string {
  if (rank <= 3) return 'bg-amber-400 text-white'
  return 'bg-gray-800/80 text-white'
}

export default function PostCard({ post, rank }: Props) {
  // サムネ画像：投稿画像 → コメント画像（lib/postsで解決済み）→ なければカテゴリー絵文字
  const imageUrl = post.thumbnail_url ?? post.image_url
  const thumb = CATEGORY_THUMB[post.category] ?? DEFAULT_THUMB

  return (
    <Link
      href={`/posts/${post.id}`}
      className="flex gap-3 p-3 items-start hover:bg-gray-50 transition-colors"
    >
      {/* 左：サムネイル（左上にランキングを重ねて表示） */}
      <div
        className="relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border border-gray-200 bg-gray-100 flex items-center justify-center"
        style={imageUrl ? undefined : { background: thumb.bg }}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-3xl" aria-hidden>{thumb.emoji}</span>
        )}
        {rank != null && (
          <span
            className={`absolute top-0 left-0 min-w-[22px] text-center px-1 py-0.5 text-xs font-bold rounded-br-md shadow-sm ${rankBadgeClass(rank)}`}
          >
            {rank}
          </span>
        )}
      </div>

      {/* 右：メタ情報＋タイトル */}
      <div className="flex-1 min-w-0">
        {/* 上段：コメント数・時間 */}
        <div className="flex items-center gap-2 flex-wrap text-xs text-gray-400 mb-1">
          {/* コメント数バッジ（ガルちゃん風の目立つ吹き出し） */}
          <span className="inline-flex items-center gap-1 rounded-full bg-green-600 text-white font-bold px-2 py-0.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 17 0z" />
            </svg>
            {post.comment_count ?? 0}
          </span>
          <span>{formatRelativeTime(post.created_at)}</span>
        </div>

        {/* タイトル（クリックでスレッドへ） */}
        <h2 className="text-sm sm:text-base font-bold text-gray-900 leading-snug line-clamp-2 hover:text-green-700">
          {post.title}
        </h2>
      </div>
    </Link>
  )
}
