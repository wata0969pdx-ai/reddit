import Link from 'next/link'
import { Post, CATEGORY_LABELS, CATEGORY_COLORS } from '@/types'
import { formatRelativeTime } from '@/lib/time'

type Props = {
  post: Post
  rank?: number
}

// ランキング順位に応じたバッジの色（上位ほど目立たせる）
function rankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-rose-500 text-white'
  if (rank <= 3) return 'bg-rose-400 text-white'
  return 'bg-gray-300 text-gray-700'
}

export default function PostCard({ post, rank }: Props) {
  const categoryLabel = CATEGORY_LABELS[post.category] ?? post.category
  const categoryColor = CATEGORY_COLORS[post.category] ?? 'bg-gray-100 text-gray-700'

  return (
    <Link
      href={`/posts/${post.id}`}
      className="flex gap-3 p-3 items-start hover:bg-gray-50 transition-colors"
    >
      {/* 左：サムネイル（画像がなければプレースホルダー） */}
      <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border border-gray-200 bg-gray-100 flex items-center justify-center">
        {post.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-2xl opacity-40">⚽</span>
        )}
      </div>

      {/* 右：メタ情報＋タイトル */}
      <div className="flex-1 min-w-0">
        {/* 上段：順位・コメント数・時間・カテゴリー */}
        <div className="flex items-center gap-2 flex-wrap text-xs text-gray-400 mb-1">
          {rank != null && (
            <span className={`font-bold px-1.5 py-0.5 rounded ${rankBadgeClass(rank)}`}>
              {rank}位
            </span>
          )}
          <span className="flex items-center gap-1 text-gray-500 font-semibold">
            <span>💬</span>
            <span>{post.comment_count ?? 0}コメント</span>
          </span>
          <span>{formatRelativeTime(post.created_at)}</span>
          <span className={`inline-block px-1.5 py-0.5 rounded-full ${categoryColor}`}>
            {categoryLabel}
          </span>
        </div>

        {/* タイトル（クリックでスレッドへ） */}
        <h2 className="text-sm sm:text-base font-bold text-gray-900 leading-snug line-clamp-2 hover:text-blue-700">
          {post.title}
        </h2>
      </div>
    </Link>
  )
}
