import { type FormEvent, useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { Check, ChevronRight, ShoppingBasket, X } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import Button from '~/components/ui/button'
import Page from '~/components/ui/page'
import Section from '~/components/ui/section'
import { cn } from '~/lib/cn'
import { ICON_STROKE } from '~/lib/icons'
import type { UsualShoppingChoice } from '#shared/types/lists'
import type { InertiaProps } from '~/types'

/**
 * Adds labels to the usual groceries: one per line or separated by
 * commas, to type a whole list at once.
 */
function AddUsual({ placeholder }: { placeholder: string }) {
  const [value, setValue] = useState('')
  const [processing, setProcessing] = useState(false)
  const labels = value
    .split(/[\n,]/)
    .map((label) => label.trim())
    .filter(Boolean)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (labels.length === 0) return
    router.post(
      urlFor('usual_shopping.store'),
      { labels },
      {
        preserveScroll: true,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
        onSuccess: () => setValue(''),
      }
    )
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <label htmlFor="usual-label" className="sr-only">
        Ajouter aux courses habituelles
      </label>
      <input
        id="usual-label"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="h-10 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
      />
      <Button type="submit" variant="secondary" disabled={processing || labels.length === 0}>
        Ajouter
      </Button>
    </form>
  )
}

/**
 * One usual item to pick: filled once picked. Already waiting on the list,
 * it cannot be picked again; still in the cupboards, it says so.
 */
function Choice({
  item,
  picked,
  onToggle,
}: {
  item: UsualShoppingChoice
  picked: boolean
  onToggle: () => void
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={picked}
        disabled={item.onList}
        onClick={onToggle}
        className={cn(
          'flex h-full min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-card px-3 py-2.5 text-left transition-[background-color,box-shadow,transform] duration-200 ease-paper active:scale-[0.97] disabled:cursor-default',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          picked
            ? 'bg-menu-ink text-white shadow-lg shadow-menu/30 dark:text-bg'
            : item.onList
              ? 'bg-callout text-muted'
              : 'bg-surface ring-1 ring-border hover:-translate-y-0.5 hover:shadow-card hover:ring-menu/40'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors',
            picked
              ? 'border-current bg-white/20'
              : item.onList
                ? 'border-transparent bg-border'
                : 'border-menu/60'
          )}
        >
          {(picked || item.onList) && <Check size={12} strokeWidth={3} />}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="line-clamp-2 text-sm leading-snug font-medium">{item.label}</span>
          {item.onList ? (
            <span className="text-xs">déjà sur la liste</span>
          ) : (
            item.inStock && (
              <span className={cn('text-xs', picked ? 'opacity-90' : 'text-muted')}>
                encore en stock
              </span>
            )
          )}
        </span>
      </button>
    </li>
  )
}

/**
 * « Préparer les courses »: the usual groceries, to pick what has run out
 * and put it on the shopping list in one go. Below, the usual list itself.
 */
export default function PrepareShopping({ items }: InertiaProps<{ items: UsualShoppingChoice[] }>) {
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [processing, setProcessing] = useState(false)
  const available = items.filter((item) => !item.onList)
  const count = available.filter((item) => picked.has(item.id)).length

  const toggle = (id: number) =>
    setPicked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = () =>
    router.post(
      urlFor('shopping.prepare.store'),
      { ids: available.filter((item) => picked.has(item.id)).map((item) => item.id) },
      { onStart: () => setProcessing(true), onFinish: () => setProcessing(false) }
    )

  return (
    <Page
      title="Préparer les courses"
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5">
          <Link route="lists" className="hover:underline">
            Listes
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          Courses
        </nav>
      }
      description="Touchez ce qu’il n’y a plus : ce sera ajouté à la liste de courses."
    >
      {items.length === 0 ? (
        <Section title="Vos courses habituelles">
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <span className="grid size-12 place-items-center rounded-card bg-menu-ink text-white shadow-lg shadow-menu/30 dark:text-bg">
              <ShoppingBasket size={22} strokeWidth={ICON_STROKE} aria-hidden="true" />
            </span>
            <p className="text-sm font-medium">Enregistrez ce que vous achetez en général</p>
            <p className="max-w-md text-label text-muted">
              Lait, pain, café, papier toilette… Ajoutez-les ici une fois (séparés par des
              virgules), ou touchez l’étoile d’un article dans la liste de courses.
            </p>
          </div>
          <AddUsual placeholder="lait, pain, café, œufs…" />
        </Section>
      ) : (
        <>
          <section aria-labelledby="pick-title" className="glass flex flex-col gap-4 p-4 sm:p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="pick-title" className="text-base font-semibold">
                Qu’est-ce qui manque ?
              </h2>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPicked(new Set(available.map((item) => item.id)))}
                  disabled={available.length === 0}
                >
                  Tout
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPicked(new Set())}
                  disabled={count === 0}
                >
                  Rien
                </Button>
              </div>
            </header>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {items.map((item) => (
                <Choice
                  key={item.id}
                  item={item}
                  picked={!item.onList && picked.has(item.id)}
                  onToggle={() => toggle(item.id)}
                />
              ))}
            </ul>
          </section>

          <div className="glass sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex items-center justify-between gap-3 p-3 pl-5 md:bottom-4">
            <p className="text-sm" aria-live="polite">
              {count === 0
                ? 'Rien de sélectionné'
                : `${count} article${count > 1 ? 's' : ''} à ajouter`}
            </p>
            <Button onClick={submit} disabled={count === 0 || processing}>
              <ShoppingBasket size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Ajouter aux courses
            </Button>
          </div>

          <Section title="Ma liste habituelle">
            <AddUsual placeholder="Ajouter un article habituel…" />
            <ul className="flex flex-wrap gap-1.5" aria-label="Courses habituelles">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-surface pr-1 pl-3 text-label ring-1 ring-border"
                >
                  {item.label}
                  <button
                    type="button"
                    aria-label={`Retirer ${item.label} des courses habituelles`}
                    onClick={() =>
                      router.delete(urlFor('usual_shopping.destroy', { id: item.id }), {
                        preserveScroll: true,
                      })
                    }
                    className="grid size-6 cursor-pointer place-items-center rounded-full text-muted hover:bg-hover hover:text-ink"
                  >
                    <X size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </Page>
  )
}

PrepareShopping.layout = [AppShell]
