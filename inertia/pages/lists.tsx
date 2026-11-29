import { type FormEvent, useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { CloudOff, ListChecks, ShoppingBasket, Star, X } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import TaskList from '~/components/domain/task_list'
import Button, { buttonClasses } from '~/components/ui/button'
import DomainTag from '~/components/ui/domain_tag'
import EmptyState from '~/components/ui/empty_state'
import Page from '~/components/ui/page'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { formatDecimal } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import { useMembers } from '~/lib/members'
import { cancelAdd, isOffline, queueAction, useOfflineQueue } from '~/lib/offline'
import { checkedOverrides, pendingAdds } from '#shared/offline_queue'
import type { ShoppingItemRow, TaskRow, UsualShoppingItemRow } from '#shared/types/lists'
import type { PantryRow } from '#shared/types/menu'
import PantrySection from '~/components/domain/pantry_section'
import type { InertiaProps } from '~/types'

function quantity(item: ShoppingItemRow): string | null {
  if (item.quantity === null) return null
  const unit = item.unit && item.unit !== 'piece' ? ` ${item.unit}` : ''
  return `${formatDecimal(item.quantity)}${unit}`
}

/**
 * Saves an item of the list as usual (★), or takes it out of the usual
 * groceries. Always visible once saved; on hover otherwise.
 */
function UsualStar({ label, usual }: { label: string; usual?: UsualShoppingItemRow }) {
  return (
    <button
      type="button"
      aria-pressed={!!usual}
      aria-label={
        usual
          ? `Retirer ${label} des courses habituelles`
          : `Ajouter ${label} aux courses habituelles`
      }
      title={usual ? 'Dans les courses habituelles' : 'Ajouter aux courses habituelles'}
      onClick={() =>
        usual
          ? router.delete(urlFor('usual_shopping.destroy', { id: usual.id }), {
              preserveScroll: true,
            })
          : router.post(
              urlFor('usual_shopping.store'),
              { labels: [label] },
              { preserveScroll: true }
            )
      }
      className={cn(
        'grid size-8 shrink-0 cursor-pointer place-items-center rounded-control transition-[opacity,color] hover:bg-hover focus:opacity-100',
        usual
          ? 'text-accent'
          : 'text-muted hover:text-accent-ink sm:opacity-0 sm:group-hover:opacity-100'
      )}
    >
      <Star
        size={15}
        strokeWidth={ICON_STROKE}
        fill={usual ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
    </button>
  )
}

/**
 * The shopping list also works offline (in the shop): checks and new
 * items are kept on the device and sent when the network is back.
 */
function ShoppingList({
  items,
  usual,
}: {
  items: ShoppingItemRow[]
  usual: UsualShoppingItemRow[]
}) {
  const usualByLabel = new Map(usual.map((row) => [row.label.trim().toLowerCase(), row]))
  const { by } = useMembers()
  const [label, setLabel] = useState('')
  const [processing, setProcessing] = useState(false)
  const queue = useOfflineQueue()
  const overrides = checkedOverrides(queue)
  const waiting = pendingAdds(queue)
  const shown = items.map((item) => ({
    ...item,
    checked: overrides.get(item.id) ?? item.checked,
    queued: overrides.has(item.id),
  }))
  const hasChecked = shown.some((item) => item.checked)

  const add = (event: FormEvent) => {
    event.preventDefault()
    const value = label.trim()
    if (value === '') return
    if (isOffline()) {
      queueAction({ kind: 'shopping.add', key: `${Date.now()}-${value}`, label: value })
      setLabel('')
      return
    }
    router.post(
      urlFor('shopping.store'),
      { label: value },
      {
        preserveScroll: true,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
        onSuccess: () => setLabel(''),
      }
    )
  }

  const check = (item: ShoppingItemRow, checked: boolean) => {
    if (isOffline()) {
      queueAction({ kind: 'shopping.check', itemId: item.id, checked })
      return
    }
    router.patch(urlFor('shopping.toggle', { id: item.id }), { checked }, { preserveScroll: true })
  }

  return (
    <Section title="Courses" action={{ label: 'Repas de la semaine', href: urlFor('meals.week') }}>
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="shopping-label" className="sr-only">
          Ajouter un article
        </label>
        <input
          id="shopping-label"
          name="label"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Ajouter un article…"
          autoComplete="off"
          className="h-9 min-w-0 flex-1 rounded-control border border-border bg-bg px-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        <Button type="submit" variant="secondary" disabled={processing || label.trim() === ''}>
          Ajouter
        </Button>
      </form>

      <Link route="shopping.prepare" className={cn(buttonClasses('primary'), 'w-full sm:w-fit')}>
        <ListChecks size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
        Préparer les courses
        {usual.length > 0 && (
          <span className="rounded-full bg-on-accent/20 px-1.5 text-label tabular-nums">
            {usual.length}
          </span>
        )}
      </Link>

      {waiting.length > 0 && (
        <ul className="flex flex-col" aria-label="Articles en attente d’envoi">
          {waiting.map((pending) => (
            <li
              key={pending.key}
              className="flex min-h-10 items-center gap-3 border-b border-border py-1"
            >
              <CloudOff
                size={15}
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
                className="shrink-0 text-warning-bar"
              />
              <span className="flex-1 text-sm text-ink">{pending.label}</span>
              <span className="text-xs text-muted">en attente</span>
              <button
                type="button"
                aria-label={`Ne pas ajouter ${pending.label}`}
                onClick={() => cancelAdd(pending.key)}
                className="grid size-8 place-items-center rounded-control text-muted hover:bg-hover hover:text-ink"
              >
                <X size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {shown.length === 0 && waiting.length === 0 ? (
        <EmptyState
          icon={<ShoppingBasket size={20} strokeWidth={ICON_STROKE} />}
          title="Liste vide"
        >
          Les ingrédients des repas planifiés s’ajoutent automatiquement. Avec Ctrl K : « ajoute du
          lait aux courses ».
        </EmptyState>
      ) : (
        <ul className="flex flex-col">
          {shown.map((item) => (
            <li
              key={item.id}
              className="group flex min-h-10 items-center gap-3 border-b border-border py-1"
            >
              <input
                id={`shopping-${item.id}`}
                type="checkbox"
                checked={item.checked}
                onChange={(event) => check(item, event.target.checked)}
                className="size-4 shrink-0 cursor-pointer accent-accent"
              />
              <label
                htmlFor={`shopping-${item.id}`}
                className={cn(
                  'flex min-w-0 flex-1 cursor-pointer flex-wrap items-baseline gap-x-2',
                  item.checked && 'text-muted line-through'
                )}
              >
                <span className="text-sm">{item.label}</span>
                {quantity(item) && <span className="text-label text-muted">{quantity(item)}</span>}
                {item.reason && <span className="text-xs text-muted">{item.reason}</span>}
                {item.checked && by(item.checkedById) && (
                  <span className="text-xs text-muted">coché par {by(item.checkedById)}</span>
                )}
                {item.queued && <span className="text-xs text-warning">en attente</span>}
              </label>
              {item.reasonDomain && <DomainTag domain={item.reasonDomain} />}
              <UsualStar
                label={item.label}
                usual={usualByLabel.get(item.label.trim().toLowerCase())}
              />
              <button
                type="button"
                aria-label={`Retirer ${item.label}`}
                onClick={() =>
                  router.delete(urlFor('shopping.destroy', { id: item.id }), {
                    preserveScroll: true,
                  })
                }
                className="grid size-8 place-items-center rounded-control text-muted opacity-0 group-hover:opacity-100 hover:bg-hover hover:text-ink focus:opacity-100"
              >
                <X size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {hasChecked && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.delete(urlFor('shopping.clear'), { preserveScroll: true })}
          >
            Retirer les articles cochés
          </Button>
        </div>
      )}
    </Section>
  )
}

export default function Lists({
  shopping,
  tasks,
  pantry,
  usual,
}: InertiaProps<{
  shopping: ShoppingItemRow[]
  tasks: TaskRow[]
  pantry: PantryRow[]
  usual: UsualShoppingItemRow[]
}>) {
  return (
    <Page title="Listes" description="Remplies automatiquement par les autres domaines.">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <TaskList tasks={tasks} />
        <ShoppingList items={shopping} usual={usual} />
      </div>
      <PantrySection rows={pantry} />
    </Page>
  )
}

Lists.layout = [AppShell]
