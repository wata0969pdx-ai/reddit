import 'server-only'
import { headers } from 'next/headers'

// リクエスト元のIPアドレスを取得する（Vercel等のプロキシ経由を考慮）。
export async function getClientIp(): Promise<string> {
  const h = await headers()
  const xff = h.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return h.get('x-real-ip') ?? 'unknown'
}
