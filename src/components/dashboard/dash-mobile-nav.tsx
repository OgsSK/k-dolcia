'use client'

import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'
import { Sidebar, type SidebarItem } from '@/components/ui/sidebar'
import { Logo } from '@/components/layout/logo'

interface DashMobileNavProps {
  items: SidebarItem[]
  section?: string
}

export function DashMobileNav({ items, section }: DashMobileNavProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-900 hover:bg-cream-200 transition-colors"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink-900/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-0 top-0 z-50 h-full w-72 max-w-[85vw] bg-white shadow-xl flex flex-col data-[state=open]:animate-in data-[state=open]:slide-in-from-left">
          <div className="flex items-center justify-between p-4 border-b border-cream-300">
            <Logo size="sm" />
            <Dialog.Close asChild>
              <button
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-cream-200 transition-colors"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto">
            <Sidebar
              items={items}
              section={section}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}