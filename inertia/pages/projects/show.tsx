import { type ReactNode, useState } from 'react'
import { router } from '@inertiajs/react'
import { Form, Link } from '@adonisjs/inertia/react'
import {
  CheckSquare,
  ChevronRight,
  FileText,
  NotebookPen,
  Pencil,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import AmountCell from '~/components/domain/amount_cell'
import DocumentsSection from '~/components/domain/documents_section'
import Button from '~/components/ui/button'
import Checkbox from '~/components/ui/checkbox'
import DeleteButton from '~/components/ui/delete_button'
import Input from '~/components/ui/input'
import Page from '~/components/ui/page'
import ProgressBar from '~/components/ui/progress_bar'
import Section from '~/components/ui/section'
import Textarea from '~/components/ui/textarea'
import { cn } from '~/lib/cn'
import { formatAmount, formatDate, formatLongDate } from '~/lib/format'
import { ICON_STROKE } from '~/lib/icons'
import { projectHue, touchedAgo } from '~/lib/projects'
import { PROJECT_STATUSES, PROJECT_STATUS_LABELS, type ProjectDetail } from '#shared/types/projects'
import type { InertiaProps } from '~/types'

const iconButton =
  'grid size-8 shrink-0 place-items-center rounded-control text-muted hover:bg-hover hover:text-danger'

/** Literal classes, for Tailwind to see them. */
const tileTones = {
  accent:
    'from-accent-soft ring-accent/20 [&_.chip]:bg-accent [&_.chip]:text-on-accent [&_.chip]:shadow-accent/40',
  budget:
    'from-budget-soft ring-budget/20 [&_.chip]:bg-budget [&_.chip]:text-white [&_.chip]:shadow-budget/40 dark:[&_.chip]:text-bg',
  danger:
    'from-danger-soft ring-danger/20 [&_.chip]:bg-danger [&_.chip]:text-white [&_.chip]:shadow-danger/40 dark:[&_.chip]:text-bg',
  maison:
    'from-maison-soft ring-maison/20 [&_.chip]:bg-maison [&_.chip]:text-white [&_.chip]:shadow-maison/40 dark:[&_.chip]:text-bg',
  auto: 'from-auto-soft ring-auto/20 [&_.chip]:bg-auto [&_.chip]:text-white [&_.chip]:shadow-auto/40 dark:[&_.chip]:text-bg',
} as const

/**
 * A figure of the project leading to its block below.
 */
function Tile({
  href,
  tone,
  icon,
  value,
  label,
  gauge,
}: {
  href: string
  tone: keyof typeof tileTones
  icon: ReactNode
  value: ReactNode
  label: string
  gauge?: number
}) {
  return (
    <a
      href={href}
      className={cn(
        'flex min-w-0 flex-col gap-0.5 rounded-panel bg-linear-to-br to-surface/70 px-4 py-3.5 shadow-card ring-1 backdrop-blur-xl transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-xl',
        tileTones[tone]
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
          {value}
        </span>
        <span
          aria-hidden="true"
          className="chip grid size-8 shrink-0 place-items-center rounded-control shadow-lg"
        >
          {icon}
        </span>
      </span>
      <span className="truncate text-label text-ink/70">{label}</span>
      {gauge !== undefined && (
        <span aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
          <span
            className="chip block h-full rounded-full"
            style={{ width: `${Math.round(Math.min(1, gauge) * 100)}%` }}
          />
        </span>
      )}
    </a>
  )
}

/**
 * The status of the project, switched in one tap, on its hero.
 */
function StatusSwitch({ project }: { project: ProjectDetail }) {
  return (
    <div
      role="group"
      aria-label="Statut du projet"
      className="flex flex-wrap gap-1 rounded-full bg-black/15 p-1 backdrop-blur"
    >
      {PROJECT_STATUSES.map((status) => {
        const active = project.status === status
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={() =>
              router.put(
                urlFor('personal_projects.update', { id: project.id }),
                {
                  title: project.title,
                  description: project.description,
                  status,
                  budget: project.budgetCents === null ? null : project.budgetCents / 100,
                },
                { preserveScroll: true }
              )
            }
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-label font-semibold transition-[background-color,color] duration-200',
              active ? 'bg-white text-on-accent shadow-md' : 'text-white hover:bg-white/15'
            )}
          >
            {PROJECT_STATUS_LABELS[status]}
          </button>
        )
      })}
    </div>
  )
}

/**
 * One personal project: a hero in its own colours (status, settings),
 * its figures, then tasks and notes beside documents and budget.
 */
export default function ProjectShow({
  project,
  today,
}: InertiaProps<{ project: ProjectDetail; today: string }>) {
  const id = project.id
  const [editing, setEditing] = useState(false)
  const done = project.tasks.filter((task) => task.done).length
  const over = project.budgetCents !== null && project.spentCents > project.budgetCents

  return (
    <Page
      wide
      hero={projectHue(id)}
      title={project.title}
      breadcrumb={
        <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-1.5">
          <Link route="personal_projects.index" className="hover:underline">
            Projets
          </Link>
          <ChevronRight size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span>{PROJECT_STATUS_LABELS[project.status]}</span>
          {project.shared && (
            <span className="inline-flex items-center gap-1">
              · <Users size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {project.mine ? 'partagé avec le foyer' : `projet de ${project.ownerName}`}
            </span>
          )}
        </nav>
      }
      description={
        <span className="flex flex-col gap-4">
          {project.description && (
            <span className="block max-w-2xl text-base whitespace-pre-line">
              {project.description}
            </span>
          )}
          <StatusSwitch project={project} />
        </span>
      }
      actions={
        <>
          <Button
            variant="secondary"
            aria-expanded={editing}
            onClick={() => setEditing((value) => !value)}
          >
            <Pencil size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
            Modifier
          </Button>
          {project.mine && (
            <DeleteButton
              href={urlFor('personal_projects.destroy', { id })}
              label="Supprimer le projet ? Ses notes, tâches et documents aussi ; ses dépenses restent dans Argent."
            />
          )}
        </>
      }
    >
      {editing && <Settings project={project} onDone={() => setEditing(false)} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          href="#taches"
          tone="accent"
          icon={<CheckSquare size={16} strokeWidth={ICON_STROKE} />}
          value={
            project.tasks.length === 0 ? (
              '—'
            ) : (
              <>
                {done}
                <span className="text-base font-medium"> / {project.tasks.length}</span>
              </>
            )
          }
          label={project.tasks.length === 0 ? 'pas encore de tâche' : 'tâches faites'}
          gauge={project.tasks.length === 0 ? undefined : done / project.tasks.length}
        />
        <Tile
          href="#budget"
          tone={over ? 'danger' : 'budget'}
          icon={<Wallet size={16} strokeWidth={ICON_STROKE} />}
          value={formatAmount(project.spentCents)}
          label={
            project.budgetCents === null
              ? 'dépensé'
              : `sur ${formatAmount(project.budgetCents)}${over ? ' : dépassé' : ''}`
          }
          gauge={
            project.budgetCents !== null && project.budgetCents > 0
              ? project.spentCents / project.budgetCents
              : undefined
          }
        />
        <Tile
          href="#documents"
          tone="maison"
          icon={<FileText size={16} strokeWidth={ICON_STROKE} />}
          value={String(project.documents.length)}
          label={project.documents.length > 1 ? 'documents et liens' : 'document ou lien'}
        />
        <Tile
          href="#notes"
          tone="auto"
          icon={<NotebookPen size={16} strokeWidth={ICON_STROKE} />}
          value={String(project.notes.length)}
          label={`note${project.notes.length > 1 ? 's' : ''} · ${touchedAgo(project.updatedAt)}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <Tasks project={project} />
          <Notes project={project} />
        </div>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
          <div id="documents" className="scroll-mt-6">
            <DocumentsSection
              attachableType="personal_project"
              attachableId={id}
              documents={project.documents}
            />
          </div>
          <Budget project={project} today={today} />
        </div>
      </div>
    </Page>
  )
}

function Tasks({ project }: { project: ProjectDetail }) {
  const [title, setTitle] = useState('')
  const done = project.tasks.filter((task) => task.done).length
  return (
    <div id="taches" className="scroll-mt-6">
      <Section
        title={`Tâches${project.tasks.length > 0 ? ` · ${done}/${project.tasks.length}` : ''}`}
      >
        {project.tasks.length > 0 && (
          <ProgressBar value={done / project.tasks.length} label="Tâches faites" />
        )}
        <ul className="flex flex-col">
          {project.tasks.map((task) => (
            <li
              key={task.id}
              className="group -mx-2 flex min-h-11 items-center gap-3 rounded-control px-2 py-1 transition-colors hover:bg-hover/60"
            >
              <input
                id={`project-task-${task.id}`}
                type="checkbox"
                checked={task.done}
                onChange={() =>
                  router.patch(
                    urlFor('personal_projects.tasks.toggle', { id: project.id, itemId: task.id }),
                    {},
                    { preserveScroll: true }
                  )
                }
                className="size-5 shrink-0 cursor-pointer accent-accent"
              />
              <label
                htmlFor={`project-task-${task.id}`}
                className={cn(
                  'min-w-0 flex-1 cursor-pointer text-sm',
                  task.done ? 'text-muted line-through' : 'text-ink'
                )}
              >
                {task.title}
              </label>
              <button
                type="button"
                aria-label={`Supprimer ${task.title}`}
                onClick={() =>
                  router.delete(
                    urlFor('personal_projects.tasks.destroy', { id: project.id, itemId: task.id }),
                    { preserveScroll: true }
                  )
                }
                className={cn(iconButton, 'opacity-0 group-hover:opacity-100 focus:opacity-100')}
              >
                <X size={15} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (title.trim() === '') return
            router.post(
              urlFor('personal_projects.tasks.store', { id: project.id }),
              { title },
              { preserveScroll: true, onSuccess: () => setTitle('') }
            )
          }}
        >
          <label htmlFor="project-task" className="sr-only">
            Nouvelle tâche
          </label>
          <input
            id="project-task"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ajouter une tâche…"
            autoComplete="off"
            className="h-9 min-w-0 flex-1 rounded-control border border-border bg-surface px-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
          <Button type="submit" variant="secondary" disabled={title.trim() === ''}>
            Ajouter
          </Button>
        </form>
      </Section>
    </div>
  )
}

function Notes({ project }: { project: ProjectDetail }) {
  const [editing, setEditing] = useState<number | null>(null)
  return (
    <div id="notes" className="scroll-mt-6">
      <Section title={`Notes${project.notes.length > 0 ? ` · ${project.notes.length}` : ''}`}>
        <Form
          route="personal_projects.notes.store"
          routeParams={{ id: project.id }}
          options={{ preserveScroll: true }}
          resetOnSuccess
        >
          {({ errors, processing }) => (
            <div className="flex flex-col gap-2">
              <Textarea
                label="Nouvelle note"
                hideLabel
                name="body"
                rows={3}
                required
                placeholder="Une idée, un compte rendu, une mesure à retenir…"
                error={errors.body}
              />
              <div>
                <Button type="submit" variant="secondary" disabled={processing}>
                  Ajouter la note
                </Button>
              </div>
            </div>
          )}
        </Form>
        <ul className="flex flex-col gap-3">
          {project.notes.map((note) => (
            <li
              key={note.id}
              className="relative overflow-hidden rounded-card bg-surface/85 py-3 pr-4 pl-5 shadow-card ring-1 ring-border/70 before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-linear-to-b before:from-maison before:to-auto"
            >
              <p className="mb-1.5 flex items-center gap-2 text-label text-muted">
                <span className="flex-1">
                  {formatLongDate(note.createdAt)}
                  {note.author && ` · ${note.author}`}
                </span>
                <button
                  type="button"
                  aria-label="Modifier la note"
                  onClick={() => setEditing(editing === note.id ? null : note.id)}
                  className="grid size-7 place-items-center rounded-control hover:bg-hover hover:text-ink"
                >
                  <Pencil size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Supprimer la note"
                  onClick={() => {
                    if (window.confirm('Supprimer cette note ?')) {
                      router.delete(
                        urlFor('personal_projects.notes.destroy', {
                          id: project.id,
                          itemId: note.id,
                        }),
                        { preserveScroll: true }
                      )
                    }
                  }}
                  className="grid size-7 place-items-center rounded-control hover:bg-hover hover:text-danger"
                >
                  <Trash2 size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
                </button>
              </p>
              {editing === note.id ? (
                <Form
                  route="personal_projects.notes.update"
                  routeParams={{ id: project.id, itemId: note.id }}
                  options={{ preserveScroll: true }}
                  onSuccess={() => setEditing(null)}
                >
                  {({ processing }) => (
                    <div className="flex flex-col gap-2">
                      <Textarea
                        label="Note"
                        hideLabel
                        name="body"
                        rows={4}
                        defaultValue={note.body}
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm" disabled={processing}>
                          Enregistrer
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                          Annuler
                        </Button>
                      </div>
                    </div>
                  )}
                </Form>
              ) : (
                <p className="text-sm whitespace-pre-line text-ink">{note.body}</p>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function Budget({ project, today }: { project: ProjectDetail; today: string }) {
  const over = project.budgetCents !== null && project.spentCents > project.budgetCents
  return (
    <div id="budget" className="scroll-mt-6">
      <Section title="Budget et dépenses">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-2xl font-semibold text-ink tabular-nums">
            {formatAmount(project.spentCents)}
            {project.budgetCents !== null && (
              <span className="text-base font-normal text-muted">
                {' '}
                sur {formatAmount(project.budgetCents)}
              </span>
            )}
          </p>
          <p className="text-label text-muted">
            Les dépenses comptent aussi dans Argent, sur le compte par défaut.
          </p>
        </div>
        {project.budgetCents !== null && project.budgetCents > 0 && (
          <ProgressBar
            value={project.spentCents / project.budgetCents}
            tone={over ? 'danger' : 'budget'}
            label="Part du budget dépensée"
          />
        )}
        {project.expenses.length > 0 && (
          <ul className="flex flex-col">
            {project.expenses.map((expense) => (
              <li
                key={expense.id}
                className="group flex min-h-10 items-center gap-3 border-b border-border py-1"
              >
                <span className="w-24 shrink-0 text-label text-muted tabular-nums">
                  {formatDate(expense.occurredOn)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink">{expense.label}</span>
                <AmountCell cents={expense.amountCents} />
                <button
                  type="button"
                  aria-label={`Supprimer la dépense ${expense.label}`}
                  onClick={() => {
                    if (window.confirm(`Supprimer « ${expense.label} » (aussi dans Argent) ?`)) {
                      router.delete(
                        urlFor('personal_projects.expenses.destroy', {
                          id: project.id,
                          itemId: expense.id,
                        }),
                        { preserveScroll: true }
                      )
                    }
                  }}
                  className={cn(iconButton, 'opacity-0 group-hover:opacity-100 focus:opacity-100')}
                >
                  <Trash2 size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Form
          route="personal_projects.expenses.store"
          routeParams={{ id: project.id }}
          options={{ preserveScroll: true }}
          resetOnSuccess={['amount', 'label']}
        >
          {({ errors, processing }) => (
            <div className="flex flex-wrap items-end gap-3">
              <Input
                className="min-w-40 flex-1"
                label="Dépense"
                name="label"
                required
                placeholder="Graines, outils…"
                error={errors.label}
              />
              <Input
                className="w-32"
                label="Montant (€)"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                error={errors.amount}
              />
              <Input
                className="w-40"
                label="Date"
                name="occurredOn"
                type="date"
                required
                defaultValue={today}
                error={errors.occurredOn}
              />
              <Button type="submit" variant="secondary" disabled={processing}>
                Ajouter
              </Button>
            </div>
          )}
        </Form>
      </Section>
    </div>
  )
}

function Settings({ project, onDone }: { project: ProjectDetail; onDone: () => void }) {
  return (
    <Section title="Modifier le projet">
      <Form
        route="personal_projects.update"
        routeParams={{ id: project.id }}
        options={{ preserveScroll: true }}
        onSuccess={onDone}
      >
        {({ errors, processing }) => (
          <div className="flex max-w-2xl flex-col gap-4">
            <input type="hidden" name="status" value={project.status} />
            <Input
              label="Nom"
              name="title"
              required
              defaultValue={project.title}
              error={errors.title}
            />
            <Textarea
              label="Description"
              name="description"
              rows={3}
              defaultValue={project.description ?? ''}
              error={errors.description}
            />
            <Input
              className="max-w-48"
              label="Budget prévu (€, facultatif)"
              name="budget"
              type="number"
              step="0.01"
              min="0"
              defaultValue={project.budgetCents === null ? '' : project.budgetCents / 100}
              error={errors.budget}
            />
            {project.mine && (
              <>
                <input type="hidden" name="sharing" value="true" />
                <Checkbox
                  strike={false}
                  label="Partager avec le foyer (visible et modifiable par tous)"
                  name="shared"
                  value="true"
                  defaultChecked={project.shared}
                />
              </>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={processing}>
                Enregistrer
              </Button>
              <Button variant="ghost" onClick={onDone}>
                Annuler
              </Button>
            </div>
          </div>
        )}
      </Form>
    </Section>
  )
}

ProjectShow.layout = [AppShell]
