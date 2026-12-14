import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Next.js 16 では「middleware」は「proxy」に改名された（機能は同じ）。
// ここでは軽量処理のみ：
//  1. Supabase Auth のセッションCookieをリフレッシュする
//  2. レイアウトが現在のパスを判別できるよう x-pathname ヘッダーを付ける
// 本当の権限チェック（管理者かどうか）は各ページ・サーバーアクション側で行う。
export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', request.nextUrl.pathname)

  let response = NextResponse.next({ request: { headers: requestHeaders } })

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request: { headers: requestHeaders } })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        )
      },
    },
  })

  // セッションのリフレッシュ（この呼び出しが必要）
  await supabase.auth.getUser()

  return response
}

export const config = {
  // 静的ファイル等は除外し、ページリクエストにのみ適用する
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.[^/]+$).*)'],
}
