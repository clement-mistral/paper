import type { ComponentType } from 'react'
import { urlFor } from '~/client'
import type { IconProps } from '~/components/icons/icon'
import AgendaIcon from '~/components/icons/agenda_icon'
import FichesIcon from '~/components/icons/fiches_icon'
import HomeIcon from '~/components/icons/home_icon'
import ListsIcon from '~/components/icons/lists_icon'
import MoneyIcon from '~/components/icons/money_icon'
import ProjectsIcon from '~/components/icons/projects_icon'
import RecipeIcon from '~/components/icons/recipe_icon'
import ReviewIcon from '~/components/icons/review_icon'
import TodayIcon from '~/components/icons/today_icon'
import VehicleIcon from '~/components/icons/vehicle_icon'

/**
 * Colour of an entry: each app its own (Aujourd'hui indigo, Agenda cyan,
 * Listes fuchsia, Bilan rose, Projets lime, the fiches slate), each fiche
 * of a domain that domain's; at rest (`idle`), filled and glowing when
 * active. The page shown takes the same colour for its accent
 * (`appOfUrl`).
 */
export type NavTone =
  | 'today'
  | 'agenda'
  | 'lists'
  | 'review'
  | 'projects'
  | 'neutral'
  | 'budget'
  | 'maison'
  | 'auto'
  | 'menu'

export type NavItem = {
  label: string
  href: string
  icon: ComponentType<IconProps>
  match: (url: string) => boolean
  tone: NavTone
}

/**
 * Literal classes, for Tailwind to see them.
 */
export const navToneClasses: Record<
  NavTone,
  { active: string; hover: string; icon: string; idle: string }
> = {
  today: {
    active: 'bg-today text-white shadow-lg shadow-today/35 dark:text-bg',
    hover: 'hover:text-today-ink',
    icon: 'text-today',
    idle: 'text-today',
  },
  agenda: {
    active: 'bg-agenda text-white shadow-lg shadow-agenda/35 dark:text-bg',
    hover: 'hover:text-agenda-ink',
    icon: 'text-agenda',
    idle: 'text-agenda',
  },
  lists: {
    active: 'bg-lists text-white shadow-lg shadow-lists/35 dark:text-bg',
    hover: 'hover:text-lists-ink',
    icon: 'text-lists',
    idle: 'text-lists',
  },
  review: {
    active: 'bg-review text-white shadow-lg shadow-review/35 dark:text-bg',
    hover: 'hover:text-review-ink',
    icon: 'text-review',
    idle: 'text-review',
  },
  projects: {
    active: 'bg-projects text-white shadow-lg shadow-projects/35 dark:text-bg',
    hover: 'hover:text-projects-ink',
    icon: 'text-projects',
    idle: 'text-projects',
  },
  neutral: {
    active: 'bg-neutral text-white shadow-lg shadow-neutral/35 dark:text-bg',
    hover: 'hover:text-neutral-ink',
    icon: 'text-neutral',
    idle: 'text-neutral',
  },
  budget: {
    active: 'bg-budget text-white shadow-lg shadow-budget/35 dark:text-bg',
    hover: 'hover:text-budget-ink',
    icon: 'text-budget',
    idle: 'text-budget',
  },
  maison: {
    active: 'bg-maison text-white shadow-lg shadow-maison/35 dark:text-bg',
    hover: 'hover:text-maison-ink',
    icon: 'text-maison',
    idle: 'text-maison',
  },
  auto: {
    active: 'bg-auto text-white shadow-lg shadow-auto/35 dark:text-bg',
    hover: 'hover:text-auto-ink',
    icon: 'text-auto',
    idle: 'text-auto',
  },
  menu: {
    active: 'bg-menu text-white shadow-lg shadow-menu/35 dark:text-bg',
    hover: 'hover:text-menu-ink',
    icon: 'text-menu',
    idle: 'text-menu',
  },
}

function pathOf(url: string): string {
  const path = url.split(/[?#]/)[0]
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

/**
 * Active on the href itself and on every URL below it
 * (`/fiches/vehicules/3/modifier` activates « Véhicules »).
 */
function section(href: string): (url: string) => boolean {
  return (url) => {
    const path = pathOf(url)
    return path === href || path.startsWith(`${href}/`)
  }
}

function item(label: string, href: string, icon: ComponentType<IconProps>, tone: NavTone): NavItem {
  return { label, href, icon, match: section(href), tone }
}

const todayHref = urlFor('today')

/**
 * Navigation by dimension, never by domain. Argent takes Budget's colour,
 * the pinned fiches their domain's.
 */
export const primaryNav: NavItem[] = [
  {
    label: 'Aujourd’hui',
    href: todayHref,
    icon: TodayIcon,
    match: (url) => pathOf(url) === todayHref,
    tone: 'today',
  },
  item('Agenda', urlFor('agenda'), AgendaIcon, 'agenda'),
  item('Argent', urlFor('money'), MoneyIcon, 'budget'),
  item('Listes', urlFor('lists'), ListsIcon, 'lists'),
  item('Projets', urlFor('personal_projects.index'), ProjectsIcon, 'projects'),
]

/**
 * The daily review sits in the rail so that the streak stays one click
 * away.
 */
export const reviewNav: NavItem = item(
  'Bilan du jour',
  urlFor('reviews.current'),
  ReviewIcon,
  'review'
)

/**
 * The most used fiches.
 */
const recipes = item('Recettes', urlFor('recipes.index'), RecipeIcon, 'menu')
const inMealWeek = section(urlFor('meals.week'))

const pinnedFiches: NavItem[] = [
  item('Véhicules', urlFor('vehicles.index'), VehicleIcon, 'auto'),
  item('Logement', urlFor('homes.index'), HomeIcon, 'maison'),
  /** « Repas de la semaine » lives with the recipes. */
  { ...recipes, match: (url) => recipes.match(url) || inMealWeek(url) },
]

const fichesHref = urlFor('fiches.index')
const inFiches = section(fichesHref)

/**
 * « Toutes les fiches » covers the index and the fiches without their own
 * icon (comptes, factures…).
 */
export const ficheNav: NavItem[] = [
  ...pinnedFiches,
  {
    label: 'Toutes les fiches',
    href: fichesHref,
    icon: FichesIcon,
    match: (url) => inFiches(url) && !pinnedFiches.some((pinned) => pinned.match(url)),
    tone: 'neutral',
  },
]

/**
 * Targets of the bottom bar on small screens, around the central « + ».
 * « Listes » and « Projets » move into the « Plus » sheet with the rest.
 */
export const mobileNav: { start: NavItem[]; end: NavItem[]; inSheet: NavItem[] } = {
  start: primaryNav.slice(0, 2),
  end: primaryNav.slice(2, 3),
  inSheet: primaryNav.slice(3),
}

const profileHref = urlFor('profile.show')
const reportsHref = urlFor('reports.current')
const newspaperHref = urlFor('newspapers.current')

/**
 * « Plus » is active on every page reached through its sheet.
 */
export function inMoreSheet(url: string): boolean {
  const path = pathOf(url)
  return (
    mobileNav.inSheet.some((entry) => entry.match(url)) ||
    reviewNav.match(url) ||
    ficheNav.some((fiche) => fiche.match(url)) ||
    inFiches(url) ||
    path === profileHref ||
    path.startsWith(reportsHref) ||
    path.startsWith(newspaperHref)
  )
}
