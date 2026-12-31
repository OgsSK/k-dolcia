'use client'

import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} data-testid="statement-print-button" className="print-hide">
      <Printer className="h-4 w-4" />
      Télécharger / Imprimer (PDF)
    </Button>
  )
}
