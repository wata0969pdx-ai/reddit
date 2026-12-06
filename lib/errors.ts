// Supabaseから返ってきたエラーを、画面に出すメッセージに変換する

// 連続投稿の制限に引っかかったときのエラーコード
// （supabase/migrations/008_rate_limit.sql で決めたもの）
const RATE_LIMIT_CODE = 'SB429'

export function toUserMessage(err: unknown, fallback: string): string {
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    err.code === RATE_LIMIT_CODE &&
    'message' in err &&
    typeof err.message === 'string'
  ) {
    return err.message
  }
  return fallback
}
