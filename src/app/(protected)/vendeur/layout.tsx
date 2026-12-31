import { SuspensionBanner } from '@/components/vendeur/suspension-banner'
import { NewOrderAlarm } from '@/components/seller/new-order-alarm'

export default function VendeurLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <SuspensionBanner />
      <NewOrderAlarm />
      {children}
    </>
  )
}