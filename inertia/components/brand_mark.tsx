import { cn } from '~/lib/cn'

/**
 * The « P » of Paper, drawn in a 512 grid centred on 256 (the same path as
 * the app icons, `public/icons/icon.svg`).
 */
export const BRAND_P_PATH =
  'M145 128h132a90 90 0 0 1 0 180h-72v76h-60zM205 184v68h70a34 34 0 0 0 0-68z'

/**
 * The Paper mark: a white « P » on a tile of the four domain colours
 * (`.brand-tile`), as on the app icon.
 */
export default function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('brand-tile grid place-items-center rounded-card shadow-card', className)}
    >
      <svg viewBox="0 0 512 512" className="size-[62%] drop-shadow-[0_1px_1px_rgb(0_0_0/0.18)]">
        <path d={BRAND_P_PATH} fill="#ffffff" fillRule="evenodd" />
      </svg>
    </span>
  )
}
