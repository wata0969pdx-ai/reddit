// クラブ別などの「固定の板」の一覧。
// ここを書き換えるだけで、板の追加・名前変更・並び替えができる。
// （slug は URL と DB に保存される識別子なので、一度使い始めたら変えないこと）

export type BoardGroup = 'national' | 'jclub' | 'overseas'

export type Board = {
  slug: string
  name: string
  group: BoardGroup
  color: string // 一覧で表示するチームカラーの丸
}

export const BOARD_GROUPS: { key: BoardGroup; label: string }[] = [
  { key: 'national', label: '代表' },
  { key: 'jclub', label: 'Jクラブ' },
  { key: 'overseas', label: '海外クラブ' },
]

export const BOARDS: Board[] = [
  // 代表
  { slug: 'samurai-blue', name: '日本代表', group: 'national', color: '#1f3a93' },
  { slug: 'nadeshiko', name: 'なでしこジャパン', group: 'national', color: '#e85a9a' },

  // Jクラブ
  { slug: 'kashima', name: '鹿島アントラーズ', group: 'jclub', color: '#b5132b' },
  { slug: 'urawa', name: '浦和レッズ', group: 'jclub', color: '#e60012' },
  { slug: 'kashiwa', name: '柏レイソル', group: 'jclub', color: '#f5c400' },
  { slug: 'fc-tokyo', name: 'FC東京', group: 'jclub', color: '#003da5' },
  { slug: 'kawasaki', name: '川崎フロンターレ', group: 'jclub', color: '#2fa9e0' },
  { slug: 'yokohama-fm', name: '横浜F・マリノス', group: 'jclub', color: '#003c8f' },
  { slug: 'shimizu', name: '清水エスパルス', group: 'jclub', color: '#f08300' },
  { slug: 'nagoya', name: '名古屋グランパス', group: 'jclub', color: '#d7000f' },
  { slug: 'gamba', name: 'ガンバ大阪', group: 'jclub', color: '#0b318f' },
  { slug: 'cerezo', name: 'セレッソ大阪', group: 'jclub', color: '#e5007f' },
  { slug: 'kobe', name: 'ヴィッセル神戸', group: 'jclub', color: '#a50034' },
  { slug: 'hiroshima', name: 'サンフレッチェ広島', group: 'jclub', color: '#5b2c86' },

  // 海外クラブ
  { slug: 'real-madrid', name: 'レアル・マドリード', group: 'overseas', color: '#febe10' },
  { slug: 'barcelona', name: 'バルセロナ', group: 'overseas', color: '#a50044' },
  { slug: 'man-city', name: 'マンチェスター・シティ', group: 'overseas', color: '#6cabdd' },
  { slug: 'man-utd', name: 'マンチェスター・ユナイテッド', group: 'overseas', color: '#da291c' },
  { slug: 'liverpool', name: 'リヴァプール', group: 'overseas', color: '#c8102e' },
  { slug: 'arsenal', name: 'アーセナル', group: 'overseas', color: '#ef0107' },
  { slug: 'chelsea', name: 'チェルシー', group: 'overseas', color: '#034694' },
  { slug: 'bayern', name: 'バイエルン・ミュンヘン', group: 'overseas', color: '#dc052d' },
  { slug: 'psg', name: 'パリ・サンジェルマン', group: 'overseas', color: '#004170' },
  { slug: 'inter', name: 'インテル', group: 'overseas', color: '#0068a8' },
  { slug: 'juventus', name: 'ユヴェントス', group: 'overseas', color: '#111111' },
]

const BOARD_BY_SLUG = new Map(BOARDS.map((b) => [b.slug, b]))

export function getBoard(slug: string | null | undefined): Board | undefined {
  return slug ? BOARD_BY_SLUG.get(slug) : undefined
}
