import { type ReactNode, useCallback, useEffect, useState } from 'react'
import FlashToasts from '~/components/flash_toasts'
import OfflineBanner from '~/components/offline_banner'
import CommandPalette from '~/components/ui/command_palette'
import NavRail, { MobileNavBar } from '~/components/ui/nav_rail'
import { usePage } from '@inertiajs/react'
import { appOfUrl } from '~/lib/page_domain'

/**
 * Persistent layout of every authenticated page: icon rail on the left
 * (bottom bar on small screens) and the universal capture palette, opened
 * with Ctrl K (or the « + » of the phone's bottom bar).
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const { url } = usePage()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div data-app={appOfUrl(url)} className="app-canvas relative isolate flex min-h-dvh">
      <NavRail />

      <main className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">
        <OfflineBanner />
        {children}
      </main>

      <MobileNavBar onAdd={openPalette} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <FlashToasts />
    </div>
  )
}
