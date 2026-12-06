// Supabaseから返ってきたエラーを、画面に出すメッセージに変換する

// 連続投稿の制限に引っかかったときのエラーコード
// （supabase/migrations/008_rate_limit.sql で決めたもの）
const RATE_LIMIT_CODE = 'SB429'

export function toUserMessage(err: unknown, fallback: string): string {
  const code = readString(err, 'code')
  const message = readString(err, 'message')

  if (code === RATE_LIMIT_CODE && message) {
    return message
  }

  // 原因を調べられるように、エラーの種類と内容を添えて表示する
  const detail = [code, message].filter(Boolean).join(': ')
  return detail ? `${fallback}（${detail}）` : fallback
}

function readString(err: unknown, key: string): string | null {
  if (typeof err === 'object' && err !== null && key in err) {
    const value = (err as Record<string, unknown>)[key]
    if (typeof value === 'string' && value) return value
  }
  return null
}
