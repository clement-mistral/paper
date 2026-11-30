import { Pill } from 'lucide-react'
import { cn } from '~/lib/cn'
import type { HabitMedication } from '#shared/types/sante'

/** « 12 j », « 1 j », « épuisé ». */
export function daysLeftShort(daysLeft: number): string {
  return daysLeft === 0 ? 'épuisé' : `${daysLeft} j`
}

/**
 * On a habit pill, what its medication has left: a pill and the days.
 * `onHero`: on a hero card (white), else on a surface.
 */
export default function MedicationBadge({
  medication,
  onHero = false,
  done = false,
}: {
  medication: HabitMedication
  onHero?: boolean
  done?: boolean
}) {
  const alert = medication.status !== 'ok'
  return (
    <span
      title={`${medication.name} : ${
        medication.daysLeft === 0
          ? 'plus de stock'
          : `${medication.daysLeft} jour${medication.daysLeft > 1 ? 's' : ''} de stock`
      }`}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums',
        onHero
          ? alert
            ? 'bg-warning-bar text-white'
            : done
              ? 'bg-sante-soft text-sante-ink'
              : 'bg-white/20 text-white'
          : alert
            ? 'bg-warning-soft text-warning'
            : 'bg-sante-soft text-sante-ink'
      )}
    >
      <Pill size={11} strokeWidth={2.2} aria-hidden="true" />
      {daysLeftShort(medication.daysLeft)}
    </span>
  )
}
