'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { todayJst, addDays, formatJstDateLabel } from '@/lib/date'

// 日付ナビ（前日 / 日付 / 翌日）。
// ?date が付いているときはその日に絞り込み、付いていないときは最新の全投稿を表示する。
export default function DateNav() {
  const searchParams = useSearchParams()
  const today = todayJst()
  const isDateMode = searchParams.has('date')
  const date = searchParams.get('date') ?? today
  const canNext = date < today // 未来の日付には進めない

  // date を差し替えたURLを作る（他の条件 category/search/sort は保持）
  function hrefWithDate(d: string | null): string {
    const params = new URLSearchParams(searchParams.toString())
    if (d === null) params.delete('date')
    else params.set('date', d)
    const qs = params.toString()
    return qs ? `/?${qs}` : '/'
  }

  return (
    <div className="flex items-center justify-center gap-3 sm:gap-5 mb-4 text-sm">
      <Link
        href={hrefWithDate(addDays(date, -1))}
        className="text-green-700 font-semibold hover:underline"
      >
        ‹ 前日
      </Link>

      <span className="font-bold text-gray-700 tabular-nums">
        {formatJstDateLabel(date)}
      </span>

      {canNext ? (
        <Link
          href={hrefWithDate(addDays(date, 1))}
          className="text-green-700 font-semibold hover:underline"
        >
          翌日 ›
        </Link>
      ) : (
        <span className="text-gray-300 font-semibold cursor-default">翌日 ›</span>
      )}

      {isDateMode && (
        <Link
          href={hrefWithDate(null)}
          className="ml-1 text-xs text-gray-400 hover:text-gray-600 underline"
        >
          すべて表示
        </Link>
      )}
    </div>
  )
}
