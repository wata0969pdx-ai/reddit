'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { CATEGORIES } from '@/types'

export default function CategoryFilter() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get('category') ?? 'all'

  // カテゴリーを切り替えつつ、板・並べ替えなど他の条件は保持する
  function handleCategoryChange(category: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (category === 'all') params.delete('category')
    else params.set('category', category)
    const qs = params.toString()
    router.push(qs ? `/?${qs}` : '/')
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
      {CATEGORIES.map((cat) => {
        const isActive = cat.value === currentCategory
        return (
          <button
            key={cat.value}
            onClick={() => handleCategoryChange(cat.value)}
            className="whitespace-nowrap text-sm font-medium px-4 py-2 rounded-full transition-colors cursor-pointer border"
            style={
              isActive
                ? { background: '#2e7d32', color: 'white', borderColor: '#2e7d32' }
                : { background: 'white', color: '#374151', borderColor: '#d1d5db' }
            }
          >
            {cat.label}
          </button>
        )
      })}
    </div>
  )
}
