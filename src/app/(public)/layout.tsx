import { AppShell } from '@/components/layout/app-shell'
import { PullToRefreshWrapper } from '@/components/pwa/pull-to-refresh-wrapper'

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AppShell>
      <PullToRefreshWrapper>{children}</PullToRefreshWrapper>
    </AppShell>
  )
}