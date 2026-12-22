'use client'

import { useState } from 'react'
import { Comment } from '@/types'
import CommentForm from '@/components/CommentForm'
import VoteBar from '@/components/VoteBar'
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
function scrollToComment(number: number) {
  const target = document.getElementById(`comment-${number}`)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  target.classList.add('comment-highlight')
  setTimeout(() => target.classList.remove('comment-highlight'), 1500)
}

const BubbleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 17 0z" />
  </svg>
)

type ItemProps = {
  comment: Comment
  number: number
  parentNumber?: number
  onReply: (target: { id: string; number: number }) => void
  onJump: (number: number) => void
  footerLeft?: React.ReactNode
}

// コメント1件の表示（親コメント・ぶら下がる返信の共通部品）
function CommentItem({ comment, number, parentNumber, onReply, onJump, footerLeft }: ItemProps) {
  return (
    <div id={`comment-${number}`} className="rounded-lg transition-colors duration-300">
      {/* ヘッダー：番号・日時・返信ボタン */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-xs text-gray-400 tabular-nums">
          <span className="font-semibold text-gray-500">{number}.</span> 匿名 {formatDate(comment.created_at)}
        </p>
        <button
          onClick={() => onReply({ id: comment.id, number })}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-green-700 transition-colors flex-shrink-0"
        >
          <BubbleIcon />
          返信
        </button>
      </div>

      {/* 返信先（>>番号） */}
      {parentNumber && (
        <button
          onClick={() => onJump(parentNumber)}
          className="inline-block mb-1.5 px-2 py-0.5 rounded bg-green-50 text-green-700 text-sm font-bold hover:bg-green-100"
        >
          &gt;&gt;{parentNumber}
        </button>
      )}

      <CommentBody text={comment.body} onAnchor={onJump} />

      {/* 添付画像 */}
      {comment.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={comment.image_url}
          alt=""
          className="mt-2 max-h-60 max-w-full w-auto rounded-lg border border-gray-200 object-contain bg-white"
        />
      )}

      {/* フッター */}
      <div className="flex items-center justify-between gap-3 mt-3">
        {footerLeft ?? <span />}
        <VoteBar
          targetType="comment"
          targetId={comment.id}
          initialLikes={comment.likes ?? 0}
          initialDislikes={comment.dislikes ?? 0}
          size="sm"
        />
      </div>
    </div>
  )
}

type ThreadReply = { target: NonNullable<ReplyTarget>; tick: number }

export default function CommentSection({ postId, comments }: Props) {
  // 返信を開いている親コメントのID
  const [openRoots, setOpenRoots] = useState<Set<string>>(new Set())
  // スレッドごとの返信フォームの状態（返信先と、フォーカス用のカウンタ）
  const [threadReply, setThreadReply] = useState<Record<string, ThreadReply>>({})

  // コメントID → 番号（何番目のコメントか。返信も含めた通し番号）
  const numberById = new Map(comments.map((c, index) => [c.id, index + 1]))
  const byId = new Map(comments.map((c) => [c.id, c]))

  // 返信をたどって、いちばん上の親コメント（ぶら下がり先）を求める。
  // 返信先が削除されている場合は、そのコメント自身を親として扱う。
  function rootOf(c: Comment): Comment {
    let cur = c
    for (let i = 0; i < 1000 && cur.reply_to_id; i++) {
      const parent = byId.get(cur.reply_to_id)
      if (!parent) break
      cur = parent
    }
    return cur
  }

  // 親コメント（一覧に出すもの）と、親ごとのぶら下がり返信（時系列）
  const roots: Comment[] = []
  const threadByRoot = new Map<string, Comment[]>()
  const rootIdOf = new Map<string, string>()
  for (const c of comments) {
    const root = rootOf(c)
    rootIdOf.set(c.id, root.id)
    if (root.id === c.id) {
      roots.push(c)
    } else {
      const list = threadByRoot.get(root.id) ?? []
      list.push(c)
      threadByRoot.set(root.id, list)
    }
  }

  function toggleRoot(id: string) {
    setOpenRoots((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // 「返信」ボタン：そのコメントのスレッドを開き、スレッド内のフォームの返信先にしてフォーカスする
  function startReply(target: { id: string; number: number }) {
    const rootId = rootIdOf.get(target.id) ?? target.id
    setOpenRoots((prev) => new Set(prev).add(rootId))
    setThreadReply((prev) => ({
      ...prev,
      [rootId]: { target, tick: (prev[rootId]?.tick ?? 0) + 1 },
    }))
  }

  // スレッドの返信先を親コメントに戻す（送信後・✕）
  function resetThreadTarget(rootId: string) {
    setThreadReply((prev) => {
      const cur = prev[rootId]
      if (!cur) return prev
      const rest = { ...prev }
      delete rest[rootId]
      return rest
    })
  }

  // >>番号 へジャンプ。隠れている返信なら、親の返信一覧を開いてからスクロールする。
  function jumpTo(number: number) {
    const target = comments[number - 1]
    if (!target) return
    const rootId = rootIdOf.get(target.id)
    if (rootId && rootId !== target.id && !openRoots.has(rootId)) {
      setOpenRoots((prev) => new Set(prev).add(rootId))
      setTimeout(() => scrollToComment(number), 50)
    } else {
      scrollToComment(number)
    }
  }

  return (
    <div>
      <h2 className="text-base font-bold text-gray-900 mb-4">
        コメント ({comments.length})
      </h2>

      {/* 新しいコメントの投稿フォーム（返信はスレッドを開いた先のフォームから） */}
      <div className="mb-6">
        <CommentForm postId={postId} />
      </div>

      {/* コメント一覧：親コメントだけ表示。返信は「◯件の返信」で開くとぶら下がって表示 */}
      {comments.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">
          まだコメントがありません。最初のコメントをどうぞ！
        </p>
      ) : (
        <div className="divide-y divide-gray-100">
          {roots.map((root) => {
            const thread = threadByRoot.get(root.id) ?? []
            const open = openRoots.has(root.id)
            const rootNumber = numberById.get(root.id) ?? 0
            const tr = threadReply[root.id]
            // スレッド内フォームの返信先：「返信」で選んだコメント。未選択なら親コメント
            const target = tr?.target ?? { id: root.id, number: rootNumber }
            const isRootTarget = target.id === root.id
            return (
              <div key={root.id} className="py-4">
                <CommentItem
                  comment={root}
                  number={rootNumber}
                  onReply={startReply}
                  onJump={jumpTo}
                  footerLeft={
                    thread.length > 0 ? (
                      <button
                        onClick={() => toggleRoot(root.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-semibold transition-colors ${
                          open ? 'bg-green-600 text-white' : 'bg-green-50 text-green-700 hover:bg-green-100'
                        }`}
                        aria-expanded={open}
                      >
                        <BubbleIcon />
                        {thread.length}件の返信
                        <span className="text-xs">{open ? '▲' : '▼'}</span>
                      </button>
                    ) : undefined
                  }
                />

                {/* ぶら下がる返信（返信の返信も含めて、すべて時系列で1列に並べる）＋返信フォーム */}
                {open && (
                  <div className="mt-3 ml-2 sm:ml-4 pl-3 sm:pl-4 border-l-2 border-green-200 space-y-3">
                    {thread.map((r) => (
                      <div key={r.id} className="bg-green-50/50 rounded-lg p-3">
                        <CommentItem
                          comment={r}
                          number={numberById.get(r.id) ?? 0}
                          parentNumber={r.reply_to_id ? numberById.get(r.reply_to_id) : undefined}
                          onReply={startReply}
                          onJump={jumpTo}
                        />
                      </div>
                    ))}

                    {/* この流れのまま返信できるフォーム */}
                    <div className="bg-white border border-green-200 rounded-lg p-3">
                      <CommentForm
                        postId={postId}
                        replyTo={target}
                        onCancelReply={isRootTarget ? undefined : () => resetThreadTarget(root.id)}
                        compact
                        focusSignal={tr?.tick ?? 0}
                      />
                    </div>

                    <button
                      onClick={() => toggleRoot(root.id)}
                      className="text-xs font-semibold text-gray-400 hover:text-green-700"
                    >
                      ▲ 閉じる
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
