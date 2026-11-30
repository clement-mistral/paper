import { Download, FileJson, FileSpreadsheet } from 'lucide-react'
import { urlFor } from '~/client'
import Section from '~/components/ui/section'
import { buttonClasses } from '~/components/ui/button'
import { ICON_STROKE } from '~/lib/icons'

/**
 * « Vos données »: everything to keep a copy of, and the transactions
 * for a spreadsheet. Plain links: the browser downloads them.
 */
export default function ExportSection() {
  return (
    <Section title="Vos données">
      <p className="max-w-2xl text-sm text-muted">
        Gardez une copie de tout ce que le foyer a saisi, ou ouvrez vos transactions dans un
        tableur. Les mots de passe, les liens secrets et ce qui est privé aux autres membres (leurs
        projets, leurs bilans) n’y sont pas.
      </p>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        <li className="flex flex-col gap-3 rounded-card bg-surface/85 p-4 ring-1 ring-border/70">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FileJson
              size={18}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
              className="text-accent"
            />
            Tout, en JSON
          </span>
          <span className="text-label text-muted">
            Comptes, transactions, fiches, recettes, listes, dates, objectifs, vos projets et vos
            bilans. Un fichier lisible, à archiver.
          </span>
          <a href={urlFor('export.json')} download className={buttonClasses('secondary', 'sm')}>
            <Download size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Télécharger
          </a>
        </li>
        <li className="flex flex-col gap-3 rounded-card bg-surface/85 p-4 ring-1 ring-border/70">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <FileSpreadsheet
              size={18}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
              className="text-budget"
            />
            Transactions, en CSV
          </span>
          <span className="text-label text-muted">
            Date, libellé, montant, type, enveloppe, compte : s’ouvre dans Excel, LibreOffice ou
            Numbers.
          </span>
          <a
            href={urlFor('export.transactions')}
            download
            className={buttonClasses('secondary', 'sm')}
          >
            <Download size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Télécharger
          </a>
        </li>
      </ul>
    </Section>
  )
}
