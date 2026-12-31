import { SuspensionBanner } from '@/components/vendeur/suspension-banner'

export default function VendeurLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <SuspensionBanner />
      {children}
    </>
  )
}