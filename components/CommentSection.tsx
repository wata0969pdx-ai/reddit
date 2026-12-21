'use client'

import { useState } from 'react'
import { Comment } from '@/types'
import CommentForm from '@/components/CommentForm'
import CommentLikeButton from '@/components/CommentLikeButton'
import CommentBody from '@/components/CommentBody'

type ReplyTarget = {
  id: string
  number: number
} | null

type Props = {
  postId: string
  comments: Comment[]
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

// 「2026/12/21(月) 08:54:38」形式（日本時間）
function formatDate(dateString: string): string {
  const d = new Date(new Date(dateString).getTime() + 9 * 3600 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}(${WEEKDAYS[d.getUTCDay()]}) ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}

// 指定番号のコメントへスクロールして一瞬ハイライトする
function jumpTo(number: number) {
  const target = document.getElementById(`comment-${number}`)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  target.classList.add('comment-highlight')
  setTimeout(() => target.classList.remove('comment-highlight'), 1500)
}

type ItemProps = {
  comment: Comment
  numberById: Map<string, number>
  repliesById: Map<string, Comment[]>
  onReply: (target: { id: string; number: number }) => void
  // 一覧本体の項目だけジャンプ先のidを持たせる（返信展開内では重複させない）
  anchor: boolean
}

function CommentItem({ comment, numberById, repliesById, onReply, anchor }: ItemProps) {
  const [open, setOpen] = useState(false)
  const number = numberById.get(comment.id) ?? 0
  const parentNumber = comment.reply_to_id ? numberById.get(comment.reply_to_id) : undefined
  const replies = repliesById.get(comment.id) ?? []

  return (
    <div id={anchor ? `comment-${number}` : undefined} className="rounded-lg transition-colors duration-300">
      {/* ヘッダー：番号・日時・返信ボタン */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-xs text-gray-400 tabular-nums">
          <span className="font-semibold text-gray-500">{number}.</span> 匿名 {formatDate(comment.created_at)}
        </p>
        <button
          onClick={() => onReply({ id: comment.id, number })}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-green-700 transition-colors flex-shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 17 0z" />
          </svg>
          返信
        </button>
      </div>

      {/* 返信先（>>番号） */}
      {parentNumber && (
        <button
          onClick={() => jumpTo(parentNumber)}
          className="inline-block mb-1.5 px-2 py-0.5 rounded bg-green-50 text-green-700 text-sm font-bold hover:bg-green-100"
        >
          &gt;&gt;{parentNumber}
        </button>
      )}

      <CommentBody text={comment.body} />

      {/* 添付画像 */}
      {comment.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={comment.image_url}
          alt=""
          className="mt-2 max-h-60 max-w-full w-auto rounded-lg border border-gray-200 object-contain bg-white"
        />
      )}

      {/* フッター：◯件の返信・いいね */}
      <div className="flex items-center justify-between gap-3 mt-3">
        {replies.length > 0 ? (
          <button
            onClick={() => setOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-semibold transition-colors ${
              open ? 'bg-green-600 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'
            }`}
            aria-expanded={open}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 17 0z" />
            </svg>
            {replies.length}件の返信
            <span className="text-xs">{open ? '▲' : '▼'}</span>
          </button>
        ) : (
          <span />
        )}
        <CommentLikeButton commentId={comment.id} initialLikes={comment.likes} />
      </div>

      {/* 展開した返信一覧 */}
      {open && replies.length > 0 && (
        <div className="mt-3 ml-2 sm:ml-4 pl-3 sm:pl-4 border-l-2 border-green-200 space-y-4">
          {replies.map((r) => (
            <div key={r.id} className="bg-green-50/50 rounded-lg p-3">
              <CommentItem
                comment={r}
                numberById={numberById}
                repliesById={repliesById}
                onReply={onReply}
                anchor={false}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function CommentSection({ postId, comments }: Props) {
  const [replyTo, setReplyTo] = useState<ReplyTarget>(null)

  // コメントID → 番号（何番目のコメントか）
  const numberById = new Map(comments.map((c, index) => [c.id, index + 1]))

  // コメントID → そのコメントへの返信一覧（古い順）
  const repliesById = new Map<string, Comment[]>()
  for (const c of comments) {
    if (!c.reply_to_id) continue
    const list = repliesById.get(c.reply_to_id) ?? []
    list.push(c)
    repliesById.set(c.reply_to_id, list)
  }

  return (
    <div>
      <h2 className="text-base font-bold text-gray-900 mb-4">
        コメント ({comments.length})
      </h2>

      {/* コメント投稿フォーム */}
      <div className="mb-6">
        <CommentForm postId={postId} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />
      </div>

      {/* コメント一覧（時系列。各コメントの返信は「◯件の返信」で展開） */}
      {comments.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">
          まだコメントがありません。最初のコメントをどうぞ！
        </p>
      ) : (
        <div className="divide-y divide-gray-100">
          {comments.map((comment) => (
            <div key={comment.id} className="py-4">
              <CommentItem
                comment={comment}
                numberById={numberById}
                repliesById={repliesById}
                onReply={setReplyTo}
                anchor
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
