'use client'

import { useActionState } from 'react'
import { signIn } from '@/app/control-room/actions'

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(signIn, {})

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-sm bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="text-center mb-6">
          <div className="text-3xl">⚽</div>
          <h1 className="font-bold text-gray-800 mt-1">サカボード管理</h1>
          <p className="text-xs text-gray-400 mt-1">管理者ログイン</p>
        </div>

        {state?.error && (
          <div className="mb-4 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">
            {state.error}
          </div>
        )}

        <form action={formAction} className="space-y-3">
          <input
            name="email"
            type="email"
            required
            placeholder="メールアドレス"
            autoComplete="username"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <input
            name="password"
            type="password"
            required
            placeholder="パスワード"
            autoComplete="current-password"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            type="submit"
            disabled={pending}
            className="w-full py-2.5 rounded-lg font-semibold text-sm text-white transition-colors disabled:opacity-60"
            style={{ background: '#2e7d32' }}
          >
            {pending ? 'ログイン中…' : 'ログイン'}
          </button>
        </form>
      </div>
    </div>
  )
}
