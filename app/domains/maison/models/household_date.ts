import { HouseholdDateSchema } from '#database/schema'
import { column } from '@adonisjs/lucid/orm'
import type { HouseholdDateKind } from '#shared/types/maison'

export default class HouseholdDate extends HouseholdDateSchema {
  @column()
  declare kind: HouseholdDateKind
}
