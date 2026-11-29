import { useState } from 'react'
import { router } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import { ArrowRight, CheckSquare, FileText, NotebookPen, Plus, Users, Wallet } from 'lucide-react'
import { urlFor } from '~/client'
import AppShell from '~/layouts/app_shell'
import Page, { HeroLights } from '~/components/ui/page'
import { cn } from '~/lib/cn'
import { formatAmount } from '~/lib/format'
import { HUE_CLASSES, projectHue, STATUS_TONES, touchedAgo } from '~/lib/projects'
import { ICON_STROKE } from '~/lib/icons'
import { PROJECT_STATUS_LABELS, type ProjectCard, type ProjectStatus } from '#shared/types/projects'
import type { InertiaProps } from '~/types'

/**
 * Tasks done over total, as a ring (white, on a project's gradient).
 */
function Ring({ done, total, size = 56 }: { done: number; total: number; size?: number }) {
  const radius = 22
  const length = 2 * Math.PI * radius
  const ratio = total === 0 ? 0 : done / total
  return (
    <span
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="rgb(255 255 255 / 0.22)"
          strokeWidth="6"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - ratio)}
        />
      </svg>
      <span className="text-xs font-bold tabular-nums">{Math.round(ratio * 100)}%</span>
    </span>
  )
}

/** The small facts of a project: tasks, notes, documents, money. */
function Facts({ project }: { project: ProjectCard }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-muted">
      {project.taskCount > 0 && (
        <span className="inline-flex items-center gap-1">
          <CheckSquare size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {project.taskDoneCount}/{project.taskCount}
          <span className="sr-only"> tâches faites</span>
        </span>
      )}
      {project.noteCount > 0 && (
        <span className="inline-flex items-center gap-1">
          <NotebookPen size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {project.noteCount}
          <span className="sr-only"> notes</span>
        </span>
      )}
      {project.documentCount > 0 && (
        <span className="inline-flex items-center gap-1">
          <FileText size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {project.documentCount}
          <span className="sr-only"> documents</span>
        </span>
      )}
      {(project.budgetCents !== null || project.spentCents > 0) && (
        <span className="inline-flex items-center gap-1">
          <Wallet size={13} strokeWidth={ICON_STROKE} aria-hidden="true" />
          {formatAmount(project.spentCents)}
          {project.budgetCents !== null && ` / ${formatAmount(project.budgetCents)}`}
        </span>
      )}
    </span>
  )
}

/**
 * A project in progress: a card with a cover in its own colours, its
 * progress as a ring, its description and facts.
 */
function FeaturedCard({ project }: { project: ProjectCard }) {
  const over = project.budgetCents !== null && project.spentCents > project.budgetCents
  return (
    <Link
      route="personal_projects.show"
      routeParams={{ id: project.id }}
      className="group flex h-full flex-col overflow-hidden rounded-panel bg-surface/85 shadow-card ring-1 ring-border/70 backdrop-blur-xl transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-1 hover:shadow-xl"
    >
      <span
        className={cn(
          'page-hero hero-flat flex min-h-28 items-end justify-between gap-3 p-4',
          HUE_CLASSES[projectHue(project.id)]
        )}
      >
        <span aria-hidden="true" className="hero-grid" />
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="flex flex-wrap gap-1.5">
            <span className="inline-flex h-6 items-center rounded-full bg-black/20 px-2 text-[11px] font-semibold tracking-wide uppercase backdrop-blur">
              {PROJECT_STATUS_LABELS[project.status]}
            </span>
            {project.shared && (
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-black/20 px-2 text-[11px] font-semibold backdrop-blur">
                <Users size={12} strokeWidth={2} aria-hidden="true" />
                {project.mine ? 'Partagé' : project.ownerName}
              </span>
            )}
          </span>
          <span className="text-lg leading-tight font-bold text-balance">{project.title}</span>
        </span>
        {project.taskCount > 0 && <Ring done={project.taskDoneCount} total={project.taskCount} />}
      </span>
      <span className="flex flex-1 flex-col gap-3 p-4">
        {project.description && (
          <span className="line-clamp-2 text-sm text-ink/80">{project.description}</span>
        )}
        {project.budgetCents !== null && project.budgetCents > 0 && (
          <span
            aria-hidden="true"
            className="h-1.5 overflow-hidden rounded-full bg-callout"
            title="Part du budget dépensée"
          >
            <span
              className={cn('block h-full rounded-full', over ? 'bg-danger' : 'bg-budget')}
              style={{
                width: `${Math.min(100, Math.round((project.spentCents / project.budgetCents) * 100))}%`,
              }}
            />
          </span>
        )}
        <span className="mt-auto flex items-end justify-between gap-2">
          <Facts project={project} />
          <span className="shrink-0 text-label text-muted">{touchedAgo(project.updatedAt)}</span>
        </span>
      </span>
    </Link>
  )
}

/** A project waiting (idea, paused) or done: one compact row. */
function CompactCard({ project }: { project: ProjectCard }) {
  return (
    <Link
      route="personal_projects.show"
      routeParams={{ id: project.id }}
      className={cn(
        'group flex items-center gap-3 rounded-card bg-surface/85 p-2.5 ring-1 ring-border/70 transition-[box-shadow,transform] duration-200 ease-paper hover:-translate-y-0.5 hover:shadow-lift',
        project.status === 'done' && 'opacity-75 hover:opacity-100'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'page-hero hero-flat grid size-10 shrink-0 place-items-center rounded-control text-sm font-bold',
          HUE_CLASSES[projectHue(project.id)]
        )}
      >
        {project.title.trim().charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'truncate text-sm font-medium text-ink',
            project.status === 'done' && 'line-through decoration-muted/60'
          )}
        >
          {project.title}
        </span>
        <Facts project={project} />
      </span>
      {project.shared && (
        <Users
          size={14}
          strokeWidth={ICON_STROKE}
          aria-label={project.mine ? 'Partagé' : `De ${project.ownerName}`}
          className="shrink-0 text-muted"
        />
      )}
      <ArrowRight
        size={15}
        strokeWidth={ICON_STROKE}
        aria-hidden="true"
        className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  )
}

const WAITING: ProjectStatus[] = ['idea', 'paused', 'done']

/**
 * « Projets »: the projects in progress as large cards, then the ideas,
 * the paused and the done ones; the most recently touched first.
 */
export default function Projects({ projects }: InertiaProps<{ projects: ProjectCard[] }>) {
  const [title, setTitle] = useState('')
  const active = projects.filter((project) => project.status === 'active')

  return (
    <Page
      wide
      title="Projets"
      description="Notes, tâches, documents et budget. Visibles par vous seul, sauf si vous les partagez."
      actions={
        <form
          className="flex w-full gap-2 sm:w-96"
          onSubmit={(event) => {
            event.preventDefault()
            if (title.trim() !== '') router.post(urlFor('personal_projects.store'), { title })
          }}
        >
          <label htmlFor="project-title" className="sr-only">
            Nouveau projet
          </label>
          <input
            id="project-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Refaire le jardin, apprendre la guitare…"
            autoComplete="off"
            className="h-10 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 text-sm text-ink backdrop-blur placeholder:text-muted focus:border-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={title.trim() === ''}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-control bg-white px-3.5 text-sm font-semibold text-on-accent shadow-lg transition-transform hover:-translate-y-px active:scale-[0.97] disabled:cursor-default disabled:opacity-60"
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            Créer
          </button>
        </form>
      }
    >
      {projects.length === 0 ? (
        <div className="glass relative flex flex-col items-center gap-3 overflow-hidden px-6 py-14 text-center">
          <span className="page-hero hero-mixed grid size-14 place-items-center rounded-card shadow-lift">
            <HeroLights />
            <Plus size={24} strokeWidth={2} aria-hidden="true" />
          </span>
          <p className="text-base font-semibold">Une idée en tête ?</p>
          <p className="max-w-md text-sm text-muted">
            Donnez-lui un nom en haut de la page : vous y rangerez ensuite vos notes, vos tâches,
            vos documents Proton Drive et ce qu’il coûte.
          </p>
        </div>
      ) : (
        <>
          <section aria-labelledby="active-title" className="flex flex-col gap-3">
            <h2 id="active-title" className="flex items-center gap-2 text-base font-semibold">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2.5 rounded-full ring-4 ring-accent/20',
                  STATUS_TONES.active.dot
                )}
              />
              En cours
              <span className="text-label font-normal text-muted">{active.length}</span>
            </h2>
            {active.length === 0 ? (
              <p className="glass px-4 py-6 text-center text-label text-muted">
                Rien en cours : passez une idée « En cours » depuis sa page.
              </p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {active.map((project) => (
                  <li key={project.id}>
                    <FeaturedCard project={project} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            {WAITING.map((status) => {
              const column = projects.filter((project) => project.status === status)
              return (
                <section
                  key={status}
                  aria-labelledby={`column-${status}`}
                  className="glass flex min-w-0 flex-col gap-3 p-4"
                >
                  <h2
                    id={`column-${status}`}
                    className={cn(
                      'flex items-center gap-2 text-sm font-semibold',
                      STATUS_TONES[status].text
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn('size-2 rounded-full', STATUS_TONES[status].dot)}
                    />
                    {PROJECT_STATUS_LABELS[status]}
                    <span className="text-label font-normal text-muted">{column.length}</span>
                  </h2>
                  {column.length === 0 ? (
                    <p className="rounded-card border border-dashed border-border px-3 py-4 text-center text-label text-muted">
                      Aucun
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {column.map((project) => (
                        <li key={project.id}>
                          <CompactCard project={project} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}
    </Page>
  )
}

Projects.layout = [AppShell]
