import { type ReactNode } from 'react'
import Logo from '~/components/logo'
import FlashToasts from '~/components/flash_toasts'
import { HeroLights } from '~/components/ui/page'

/**
 * Sign-in pages (and errors): the canvas of the app, a gradient hero
 * behind, and the content on a glass card over it.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-canvas relative isolate flex min-h-screen flex-col px-4">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[42vh]">
        <div className="page-hero hero-mixed h-full rounded-b-hero">
          <HeroLights />
        </div>
      </div>
      <header className="py-3">
        <span className="glass inline-flex pl-1">
          <Logo />
        </span>
      </header>
      <main className="flex flex-1 items-center justify-center pb-24">
        <div className="glass w-full max-w-sm p-6 sm:p-8">{children}</div>
      </main>
      <FlashToasts />
    </div>
  )
}
