'use client'

import { useState, useSyncExternalStore } from 'react'
import { vote } from '@/app/actions'

type Vote = -1 | 0 | 1

type Props = {
  targetType: 'post' | 'comment'
  targetId: string
  initialLikes: number
  initialDislikes: number
  size?: 'lg' | 'sm'
}

// 自分がどちらに投票したかは、表示用にブラウザ（localStorage）にも覚えておく。
// 1人1票の判定はサーバー側で行い、送信後はサーバーの結果で上書きする。
const CHANGE_EVENT = 'sakaboard-vote-change'

function readVote(key: string): Vote {
  try {
    const v = window.localStorage.getItem(key)
    return v === '1' ? 1 : v === '-1' ? -1 : 0
  } catch {
    return 0
  }
}

function writeVote(key: string, value: Vote) {
  try {
    if (value === 0) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, String(value))
    window.dispatchEvent(new Event(CHANGE_EVENT))
  } catch {
    // 保存できない環境（プライベートモード等）でも投票自体はできる
  }
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(CHANGE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(CHANGE_EVENT, callback)
  }
}

// 投票を from → to に変えたときの件数
function applyChange(c: { likes: number; dislikes: number }, from: Vote, to: Vote) {
  return {
    likes: c.likes + (to === 1 ? 1 : 0) - (from === 1 ? 1 : 0),
    dislikes: c.dislikes + (to === -1 ? 1 : 0) - (from === -1 ? 1 : 0),
  }
}

export default function VoteBar({ targetType, targetId, initialLikes, initialDislikes, size = 'lg' }: Props) {
  const key = `vote:${targetType}:${targetId}`
  const myVote = useSyncExternalStore(subscribe, () => readVote(key), () => 0 as Vote)
  const [counts, setCounts] = useState({ likes: initialLikes ?? 0, dislikes: initialDislikes ?? 0 })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleVote(pressed: 1 | -1) {
    if (pending) return
    // 同じボタンをもう一度押したら取り消し
    const next: Vote = myVote === pressed ? 0 : pressed
    const prevCounts = counts
    const prevVote = myVote

    // 先に画面へ反映（押した手応えを出す）
    setCounts(applyChange(counts, prevVote, next))
    writeVote(key, next)
    setPending(true)
    setError('')

    try {
      const res = await vote({ targetType, targetId, value: next })
      if ('error' in res) {
        setCounts(prevCounts)
        writeVote(key, prevVote)
        setError(res.error)
      } else {
        setCounts({ likes: res.likes, dislikes: res.dislikes })
        writeVote(key, res.myVote)
      }
    } catch {
      setCounts(prevCounts)
      writeVote(key, prevVote)
      setError('投票できませんでした')
    } finally {
      setPending(false)
    }
  }

  const total = counts.likes + counts.dislikes
  const ratio = total > 0 ? counts.likes / total : 0
  const lg = size === 'lg'

  const btn = lg ? 'w-11 h-11 text-2xl rounded-lg' : 'w-8 h-8 text-lg rounded-md'
  const bar = lg ? 'w-32 sm:w-44 h-3' : 'w-20 sm:w-28 h-2'
  const num = lg ? 'text-base' : 'text-xs'

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-end gap-2">
        {/* ＋ */}
        <div className="flex flex-col items-center gap-0.5">
          <span className={`${num} font-bold text-green-700 tabular-nums`}>+{counts.likes}</span>
          <button
            type="button"
            onClick={() => handleVote(1)}
            disabled={pending}
            aria-label="プラス評価"
            aria-pressed={myVote === 1}
            className={`${btn} flex items-center justify-center font-bold leading-none text-white transition-all disabled:opacity-70 ${
              myVote === 1
                ? 'bg-green-700 ring-2 ring-green-300 shadow-inner'
                : 'bg-green-500 hover:bg-green-600 shadow-[0_3px_0_#15803d] active:translate-y-0.5 active:shadow-none'
            }`}
          >
            ＋
          </button>
        </div>

        {/* 割合バー */}
        <div className={`${bar} ${lg ? 'mb-4' : 'mb-3'} rounded-full bg-gray-200 overflow-hidden`} aria-hidden>
          <div className="h-full bg-green-500 transition-all" style={{ width: `${ratio * 100}%` }} />
        </div>

        {/* − */}
        <div className="flex flex-col items-center gap-0.5">
          <span className={`${num} font-bold text-gray-400 tabular-nums`}>-{counts.dislikes}</span>
          <button
            type="button"
            onClick={() => handleVote(-1)}
            disabled={pending}
            aria-label="マイナス評価"
            aria-pressed={myVote === -1}
            className={`${btn} flex items-center justify-center font-bold leading-none text-white transition-all disabled:opacity-70 ${
              myVote === -1
                ? 'bg-gray-600 ring-2 ring-gray-300 shadow-inner'
                : 'bg-gray-400 hover:bg-gray-500 shadow-[0_3px_0_#6b7280] active:translate-y-0.5 active:shadow-none'
            }`}
          >
            −
          </button>
        </div>
      </div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}
