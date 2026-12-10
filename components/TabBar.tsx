'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

// アイコン（currentColorで色が文字色に追従する）
function CrownIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8l3.5 3L12 5l5.5 6L21 8l-1.5 10h-15L3 8z" />
    </svg>
  )
}
function ClockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}
function ChatIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 17 0z" />
    </svg>
  )
}
function SearchIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  )
}

const SORT_TABS = [
  { sort: 'new', label: '新着順', Icon: ClockIcon },
  { sort: 'popular', label: '人気順', Icon: CrownIcon },
  { sort: 'comments', label: 'コメント数', Icon: ChatIcon },
]

export default function TabBar() {
  const searchParams = useSearchParams()
  const currentSort = searchParams.get('sort') ?? 'new'

  // 並べ替えを切り替えつつ、カテゴリーや検索語は保持する
  function sortHref(sort: string): string {
    const params = new URLSearchParams(searchParams.toString())
    if (sort === 'new') params.delete('sort')
    else params.set('sort', sort)
    const qs = params.toString()
    return qs ? `/?${qs}` : '/'
  }

  // 「さがす」：検索バーの表示/非表示をトグルする
  const isFind = searchParams.has('find')
  function findHref(): string {
    const params = new URLSearchParams(searchParams.toString())
    if (isFind) params.delete('find')
    else params.set('find', '1')
    const qs = params.toString()
    return qs ? `/?${qs}` : '/'
  }

  return (
    <div className="-mx-4 mb-4 bg-white border-y border-gray-200">
      <div className="grid grid-cols-4">
        {SORT_TABS.map(({ sort, label, Icon }) => {
          const isActive = sort === currentSort
          return (
            <Link
              key={sort}
              href={sortHref(sort)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 border-b-2 transition-colors ${
                isActive
                  ? 'border-green-600 text-green-700'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon />
              <span className="text-xs font-semibold">{label}</span>
            </Link>
          )
        })}

        {/* さがす：検索バーの表示/非表示をトグル */}
        <Link
          href={findHref()}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 border-b-2 transition-colors ${
            isFind
              ? 'border-green-600 text-green-700'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <SearchIcon />
          <span className="text-xs font-semibold">さがす</span>
        </Link>
      </div>
    </div>
  )
}
