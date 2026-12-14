import { notFound } from 'next/navigation'
import { getAdminEmail } from '@/lib/admin'
import AdminShell from '@/components/admin/AdminShell'

// 管理画面のガード：管理者でなければ 404 を返し、入り口の存在自体を見せない。
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const email = await getAdminEmail()
  if (!email) notFound()

  return <AdminShell email={email}>{children}</AdminShell>
}
