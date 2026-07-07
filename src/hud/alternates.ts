import { ALT_SUGGESTION_THRESHOLD_MINUTES } from '../config/constants'
import { LOCATION_BY_ID } from '../config/locations'
import { LocationConfig, LocationLiveData } from '../sim/types'

export interface Alternate {
  loc: LocationConfig
  wait: number
  /** Reserved for a future paid placement tier — always undefined today, no sponsored ranking logic exists yet. */
  sponsored?: boolean
}

/**
 * When a location's wait crosses ALT_SUGGESTION_THRESHOLD_MINUTES, surface a few faster options
 * elsewhere — same category first (a genuine substitute), then anything else open and quicker.
 */
export function getAlternates(
  locations: Record<string, LocationLiveData>,
  currentId: string,
  dynamicLocations: Record<string, LocationConfig> = {},
  max = 3
): Alternate[] {
  const current = locations[currentId]
  if (!current || current.is_closed || current.wait_minutes < ALT_SUGGESTION_THRESHOLD_MINUTES) return []

  const candidates = Object.values(locations).filter(
    (r) => r.location_id !== currentId && !r.is_closed && r.wait_minutes < current.wait_minutes
  )

  candidates.sort((a, b) => {
    const aSame = a.category === current.category ? 0 : 1
    const bSame = b.category === current.category ? 0 : 1
    if (aSame !== bSame) return aSame - bSame
    return a.wait_minutes - b.wait_minutes
  })

  const result: Alternate[] = []
  for (const c of candidates.slice(0, max)) {
    const loc = LOCATION_BY_ID.get(c.location_id) ?? dynamicLocations[c.location_id]
    if (loc) result.push({ loc, wait: c.wait_minutes })
  }
  return result
}
