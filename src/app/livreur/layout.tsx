import { DriverBottomNav } from '@/components/drivers/driver-bottom-nav'

export default function LivreurLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="pb-20 md:pb-0">{children}</div>
      <DriverBottomNav />
    </>
  )
}
