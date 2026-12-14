'use client'

// 削除など取り消せない操作の前に確認ダイアログを出す送信ボタン
export default function ConfirmSubmit({
  message,
  children,
  className,
}: {
  message: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault()
      }}
    >
      {children}
    </button>
  )
}
