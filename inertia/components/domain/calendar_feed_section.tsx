import { useState } from 'react'
import { router } from '@inertiajs/react'
import { CalendarPlus, Check, Copy, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { urlFor } from '~/client'
import Button, { buttonClasses } from '~/components/ui/button'
import Section from '~/components/ui/section'
import { ICON_STROKE } from '~/lib/icons'
import type { CalendarFeedPanel } from '#shared/types/calendar'

const options = { preserveScroll: true }

const relative = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

/** « il y a 2 heures », « hier »… */
function readAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.round((new Date(iso).getTime() - now.getTime()) / 60_000)
  if (minutes > -60) return relative.format(Math.min(-1, minutes), 'minute')
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), 'hour')
  return relative.format(Math.round(minutes / (60 * 24)), 'day')
}

/**
 * The calendar subscription: a secret link that puts the Agenda (bills,
 * debits, maintenances, appointments, incomes, meals) in the phone's
 * calendar. Created, copied, renewed or turned off here.
 */
export default function CalendarFeedSection({ panel }: { panel: CalendarFeedPanel }) {
  const [copied, setCopied] = useState(false)

  const copy = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Copie impossible : sélectionnez le lien et copiez-le.')
    }
  }

  return (
    <Section title="Calendrier du téléphone">
      <p className="max-w-2xl text-sm text-muted">
        Retrouvez les factures, prélèvements, entretiens, rendez-vous, revenus et repas dans
        l’agenda de votre téléphone ou de votre ordinateur. Il se met à jour tout seul (en général
        toutes les heures) et ne fait que lire : les changements se font dans Paper.
      </p>

      {panel.link === null ? (
        <div>
          <Button onClick={() => router.post(urlFor('calendar.store'), {}, options)}>
            <CalendarPlus size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Créer mon lien de calendrier
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="calendar-link" className="text-label text-muted">
              Votre lien (gardez-le pour vous : il donne accès à l’agenda du foyer)
            </label>
            <div className="flex gap-2">
              <input
                id="calendar-link"
                readOnly
                value={panel.link}
                onFocus={(event) => event.target.select()}
                className="h-10 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 font-mono text-label text-ink"
              />
              <Button variant="secondary" onClick={() => copy(panel.link!)}>
                {copied ? (
                  <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                ) : (
                  <Copy size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
                )}
                {copied ? 'Copié' : 'Copier'}
              </Button>
            </div>
            <p className="text-label text-muted" aria-live="polite">
              {panel.lastReadAt
                ? `Lu par votre calendrier ${readAgo(panel.lastReadAt)}.`
                : 'Pas encore lu par un calendrier.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={panel.link.replace(/^https?:/, 'webcal:')}
              className={buttonClasses('primary')}
            >
              <CalendarPlus size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Ajouter à mon calendrier
            </a>
          </div>

          <ul className="flex max-w-2xl list-disc flex-col gap-1 pl-5 text-label text-muted">
            <li>
              <strong className="font-medium text-ink">iPhone, iPad, Mac :</strong> touchez «
              Ajouter à mon calendrier », puis « S’abonner ».
            </li>
            <li>
              <strong className="font-medium text-ink">Google Agenda, Android :</strong> sur
              ordinateur, calendar.google.com → « Autres agendas » → « + » → « À partir de l’URL »,
              collez le lien. Il apparaît ensuite sur le téléphone.
            </li>
            <li>
              <strong className="font-medium text-ink">Outlook, Proton Calendar :</strong> « Ajouter
              un calendrier » → « Depuis Internet » ou « Par lien », collez le lien.
            </li>
          </ul>

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                if (
                  window.confirm(
                    'Changer le lien ? L’ancien cessera de fonctionner : il faudra réabonner vos calendriers.'
                  )
                ) {
                  router.post(urlFor('calendar.store'), {}, options)
                }
              }}
            >
              <RefreshCw size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Changer le lien
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (
                  window.confirm(
                    'Désactiver l’abonnement ? Vos calendriers ne seront plus mis à jour.'
                  )
                ) {
                  router.delete(urlFor('calendar.destroy'), options)
                }
              }}
            >
              Désactiver
            </Button>
          </div>
        </div>
      )}
    </Section>
  )
}
