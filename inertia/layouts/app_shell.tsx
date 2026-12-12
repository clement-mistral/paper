import { type ReactNode, useCallback, useEffect, useState } from 'react'
import type { Domain } from '#shared/types/domain'
import FlashToasts from '~/components/flash_toasts'
import OfflineBanner from '~/components/offline_banner'
import CommandPalette from '~/components/ui/command_palette'
import NavRail, { MobileNavBar } from '~/components/ui/nav_rail'
import { usePage } from '@inertiajs/react'
import { type App, appOfUrl } from '~/lib/page_domain'
import { OpenCaptureContext } from '~/lib/capture'

/**
 * The browser bar (and the status bar of the installed app) in the colour
 * of the app shown, light theme only (the dark theme keeps a dark bar).
 */
const BAR_COLOURS: Record<App | Domain, string> = {
  today: '#4f46e5',
  agenda: '#0e7490',
  lists: '#a21caf',
  review: '#be123c',
  neutral: '#475569',
  budget: '#04704f',
  maison: '#5638c0',
  auto: '#1b5aac',
  menu: '#ad3a27',
  sante: '#0f766e',
}

/**
 * Persistent layout of every authenticated page: icon rail on the left
 * (bottom bar on small screens) and the universal capture palette, opened
 * with Ctrl K (or the « + » of the phone's bottom bar).
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const { url } = usePage()
  const app = appOfUrl(url)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [placeholder, setPlaceholder] = useState<string | undefined>()

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')
      ?.setAttribute('content', BAR_COLOURS[app])
  }, [app])
  const openPalette = useCallback((hint?: string) => {
    setPlaceholder(hint)
    setPaletteOpen(true)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPlaceholder(undefined)
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div data-app={app} className="app-canvas relative isolate flex min-h-dvh">
      <NavRail />

      <main className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">
        <OfflineBanner />
        <OpenCaptureContext.Provider value={openPalette}>{children}</OpenCaptureContext.Provider>
      </main>

      <MobileNavBar onAdd={() => openPalette()} />
      <CommandPalette
        open={paletteOpen}
        placeholder={placeholder}
        onClose={() => setPaletteOpen(false)}
      />
      <FlashToasts />
    </div>
  )
}
