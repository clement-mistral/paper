import { Link } from '@adonisjs/inertia/react'
import { Pencil } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import ColumnChart from '~/components/charts/column_chart'
import EnvelopeProgress from '~/components/domain/envelope_progress'
import FicheBreadcrumb from '~/components/domain/fiche_breadcrumb'
import TransactionTable from '~/components/domain/transaction_table'
import { buttonClasses } from '~/components/ui/button'
import DeleteButton from '~/components/ui/delete_button'
import DomainTag from '~/components/ui/domain_tag'
import Page from '~/components/ui/page'
import PropertyList from '~/components/ui/property_list'
import Section from '~/components/ui/section'
import { formatAmount, formatAxisAmount, formatMonthLong, formatMonthShort } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import type { EnvelopeDetail, MonthlyAmount, TransactionRow } from '#shared/types/budget'
import type { InertiaProps } from '~/types'
import DocumentsSection from '~/components/domain/documents_section'
import type { DocumentRow } from '#shared/types/documents'
import type { BudgetOptions } from '#shared/types/maison'

export default function EnvelopeShow({
  envelope,
  transactions,
  monthlySpending,
  documents,
  options,
}: InertiaProps<{
  envelope: EnvelopeDetail
  transactions: TransactionRow[]
  monthlySpending: MonthlyAmount[]
  documents: DocumentRow[]
  options: BudgetOptions
}>) {
  return (
    <Page
      title={envelope.name}
      breadcrumb={<FicheBreadcrumb type="enveloppes" />}
      actions={
        <>
          <Link
            route="envelopes.edit"
            routeParams={{ id: envelope.id }}
            className={buttonClasses('secondary')}
          >
            <Pencil size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Modifier
          </Link>
          <DeleteButton
            href={urlFor('envelopes.destroy', { id: envelope.id })}
            label="Les transactions seront conservées, sans enveloppe."
          />
        </>
      }
    >
      <PropertyList
        properties={[
          { label: 'Domaine', value: <DomainTag domain="budget" /> },
          {
            label: 'Budget',
            value:
              envelope.monthlyBudgetCents > 0
                ? envelope.budgetMonths === 1
                  ? `${formatAmount(envelope.monthlyBudgetCents)} par mois`
                  : `${formatAmount(envelope.monthlyBudgetCents)} par mois, lissé sur ${envelope.budgetMonths} mois`
                : '—',
          },
          {
            label: envelope.budgetMonths === 1 ? 'Ce mois-ci' : `Sur ${envelope.budgetMonths} mois`,
            value: (
              <div className="max-w-xs">
                <EnvelopeProgress envelope={envelope} />
              </div>
            ),
          },
          {
            label: 'Mots-clés',
            value: (
              <span className="flex flex-wrap gap-1">
                {[envelope.name.toLowerCase(), ...envelope.keywords].map((keyword) => (
                  <span key={keyword} className="rounded-tag bg-callout px-1.5 py-0.5 text-xs">
                    {keyword}
                  </span>
                ))}
              </span>
            ),
          },
          ...(envelope.notes ? [{ label: 'Notes', value: envelope.notes }] : []),
        ]}
      />

      <Section title="Dépenses par mois">
        <ColumnChart
          title={`Dépenses « ${envelope.name} » des 12 derniers mois`}
          domain="budget"
          data={monthlySpending.map(({ month, cents }) => ({
            key: month,
            label: formatMonthShort(month),
            detail: formatMonthLong(month),
            value: cents,
          }))}
          format={formatAmount}
          formatAxis={formatAxisAmount}
          reference={
            envelope.monthlyBudgetCents > 0
              ? {
                  value: envelope.monthlyBudgetCents,
                  label: `Budget mensuel : ${formatAmount(envelope.monthlyBudgetCents)}`,
                }
              : undefined
          }
        />
      </Section>

      <Section title="Mentionnée dans">
        <TransactionTable transactions={transactions} hide={['envelope']} options={options} />
      </Section>
      <DocumentsSection
        attachableType="envelope"
        attachableId={envelope.id}
        documents={documents}
      />
    </Page>
  )
}

EnvelopeShow.layout = [AppShell]
