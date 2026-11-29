import { Link } from '@adonisjs/inertia/react'
import BrandMark from '~/components/brand_mark'

/**
 * The Paper mark followed by the wordmark (sign-in pages).
 */
export default function Logo() {
  return (
    <Link
      route="today"
      className="inline-flex h-10 items-center gap-2.5 rounded-control pr-2.5 text-base font-semibold text-ink"
    >
      <BrandMark className="size-8" />
      Paper
    </Link>
  )
}
