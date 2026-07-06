import { LONG_WEEKEND_MULTIPLIERS, RUSH_HOUR_MULTIPLIER } from '../config/constants'
import { Category, Scenario } from './types'

/** How much a scenario inflates a location's effective arrival pressure, by category. */
export function scenarioMultiplier(category: Category, scenario: Scenario): number {
  if (scenario === 'rush') return RUSH_HOUR_MULTIPLIER
  if (scenario === 'longweekend') return LONG_WEEKEND_MULTIPLIERS[category]
  return 1
}
