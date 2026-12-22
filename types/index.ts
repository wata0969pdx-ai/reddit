export type Post = {
  id: string
  title: string
  body: string
  category: string
  likes: number
  image_url: string | null
  created_at: string
  comment_count?: number
  // 一覧サムネ用：投稿画像、なければコメントの画像を使う（lib/posts.tsで解決）
  thumbnail_url?: string | null
  // −（低評価）の数。likes が＋の数（マイグレーション008以降）
  dislikes?: number
  // 板（クラブ別など）の slug。null は「総合」
  board?: string | null
}

export type Comment = {
  id: string
  post_id: string
  body: string
  likes: number
  dislikes?: number
  reply_to_id: string | null
  image_url: string | null
  created_at: string
}

export type Category = 'all' | 'japan' | 'jleague' | 'world' | 'transfer' | 'live' | 'chat'

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'japan', label: '日本代表' },
  { value: 'jleague', label: 'Jリーグ' },
  { value: 'world', label: '海外サッカー' },
  { value: 'transfer', label: '移籍情報' },
  { value: 'live', label: '試合実況' },
  { value: 'chat', label: '雑談' },
]

export const CATEGORY_LABELS: Record<string, string> = {
  japan: '日本代表',
  jleague: 'Jリーグ',
  world: '海外サッカー',
  transfer: '移籍情報',
  live: '試合実況',
  chat: '雑談',
}

export const CATEGORY_COLORS: Record<string, string> = {
  japan: 'bg-blue-100 text-blue-800',
  jleague: 'bg-red-100 text-red-800',
  world: 'bg-green-100 text-green-800',
  transfer: 'bg-yellow-100 text-yellow-800',
  live: 'bg-orange-100 text-orange-800',
  chat: 'bg-gray-100 text-gray-700',
}

// 画像がない投稿のサムネ（カテゴリー別の絵文字＋背景色）
export const CATEGORY_THUMB: Record<string, { emoji: string; bg: string }> = {
  japan: { emoji: '🇯🇵', bg: '#e8f0fe' },
  jleague: { emoji: '🏟️', bg: '#fdeaea' },
  world: { emoji: '🌍', bg: '#e7f6ec' },
  transfer: { emoji: '💰', bg: '#fdf3e0' },
  live: { emoji: '📣', bg: '#feeede' },
  chat: { emoji: '💬', bg: '#eef0f2' },
}

export const DEFAULT_THUMB = { emoji: '⚽', bg: '#f0f4f8' }

