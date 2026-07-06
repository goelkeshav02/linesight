import { CATEGORY_BASELINE_MINUTES } from '../config/constants'
import { LOCATION_BY_ID } from '../config/locations'
import { LocationLiveData } from '../sim/types'

export interface VenueMetrics {
  busyness: number
  shortest: { name: string; minutes: number } | null
  longest: { name: string; minutes: number } | null
  personHoursPerHour: number
}

const EMPTY_METRICS: VenueMetrics = { busyness: 0, shortest: null, longest: null, personHoursPerHour: 0 }

export function computeMetrics(locations: Record<string, LocationLiveData>): VenueMetrics {
  const rows = Object.values(locations).filter((r) => !r.is_closed)
  if (rows.length === 0) return EMPTY_METRICS

  let ratioSum = 0
  let personHours = 0
  let shortest = rows[0]
  let longest = rows[0]

  for (const r of rows) {
    ratioSum += r.wait_minutes / CATEGORY_BASELINE_MINUTES[r.category]
    const loc = LOCATION_BY_ID.get(r.location_id)
    const servedPerHour = loc ? 60 / loc.minutesPerPerson : 10
    personHours += (r.wait_minutes / 60) * servedPerHour
    if (r.wait_minutes < shortest.wait_minutes) shortest = r
    if (r.wait_minutes > longest.wait_minutes) longest = r
  }

  // Score of 50 == waits at their category baseline on average; 100 caps at 2x baseline.
  const busyness = Math.round(Math.min(100, (ratioSum / rows.length) * 50))

  return {
    busyness,
    shortest: { name: shortest.location_name, minutes: shortest.wait_minutes },
    longest: { name: longest.location_name, minutes: longest.wait_minutes },
    personHoursPerHour: Math.round(personHours * 10) / 10,
  }
}
