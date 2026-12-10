// 日付まわりのユーティリティ（すべて日本時間JST基準で扱う）
// サーバー（UTC）でもブラウザでも同じ結果になるように、タイムゾーンを明示して計算する。

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

// 今日の日付（JST）を 'YYYY-MM-DD' で返す
export function todayJst(): string {
  const now = new Date()
  // UTCに+9時間してからISOの日付部分を取ると、JSTのカレンダー日付になる
  const jst = new Date(now.getTime() + 9 * 3600 * 1000)
  return jst.toISOString().slice(0, 10)
}

// 'YYYY-MM-DD'(JST) の1日を、UTCの開始・終了時刻に変換する
export function jstDayRangeUtc(date: string): { startUtc: string; endUtc: string } {
  const start = new Date(`${date}T00:00:00+09:00`)
  const end = new Date(start.getTime() + 24 * 3600 * 1000)
  return { startUtc: start.toISOString(), endUtc: end.toISOString() }
}

// 'YYYY-MM-DD' に n 日足した日付を返す（タイムゾーンに依存しない計算）
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const t = Date.UTC(y, m - 1, d) + n * 24 * 3600 * 1000
  return new Date(t).toISOString().slice(0, 10)
}

// '2026/12/10(火)' の形式に整形する
export function formatJstDateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}(${WEEKDAYS[wd]})`
}
