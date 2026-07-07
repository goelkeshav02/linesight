import { LocationConfig } from './types'
import { haversineKm } from '../lib/places'
import { AVG_TRAVEL_SPEED_KMH, VENUE_LAT, VENUE_LNG } from '../config/constants'

export interface ErrandStop {
  loc: LocationConfig
  /** Current live wait in minutes at this stop. */
  wait: number
}

export interface PlannedStop extends ErrandStop {
  travelMinutes: number
  /** Minutes from now, including travel + wait, by the time this stop is done. */
  cumulativeMinutes: number
}

const BRUTE_FORCE_LIMIT = 7

function coordOf(loc: LocationConfig): { lat: number; lng: number } {
  // Static Square One stores don't carry individual real coordinates — they're all one venue.
  return loc.lat != null && loc.lng != null ? { lat: loc.lat, lng: loc.lng } : { lat: VENUE_LAT, lng: VENUE_LNG }
}

function travelMinutes(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  return (haversineKm(a.lat, a.lng, b.lat, b.lng) / AVG_TRAVEL_SPEED_KMH) * 60
}

function totalTravelTime(order: ErrandStop[], start: { lat: number; lng: number }): number {
  let time = 0
  let from = start
  for (const stop of order) {
    const to = coordOf(stop.loc)
    time += travelMinutes(from, to)
    from = to
  }
  return time
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items]
  const result: T[][] = []
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)]
    for (const perm of permutations(rest)) result.push([items[i], ...perm])
  }
  return result
}

/** Greedy nearest-neighbor ordering — used above BRUTE_FORCE_LIMIT stops where permuting all orders isn't instant. */
function nearestNeighborOrder(stops: ErrandStop[], start: { lat: number; lng: number }): ErrandStop[] {
  const remaining = [...stops]
  const order: ErrandStop[] = []
  let from = start
  while (remaining.length > 0) {
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < remaining.length; i++) {
      const d = travelMinutes(from, coordOf(remaining[i].loc))
      if (d < bestDist) {
        bestDist = d
        bestIdx = i
      }
    }
    const [next] = remaining.splice(bestIdx, 1)
    order.push(next)
    from = coordOf(next.loc)
  }
  return order
}

/**
 * Orders errand stops to minimize total travel time from `start` through all of them (wait time
 * at each stop is incurred regardless of order, so only the travel sequence is optimized).
 * Brute-forces every permutation for small lists; falls back to nearest-neighbor above 7 stops.
 */
export function planRoute(stops: ErrandStop[], start: { lat: number; lng: number }): PlannedStop[] {
  if (stops.length === 0) return []

  const bestOrder =
    stops.length <= BRUTE_FORCE_LIMIT
      ? permutations(stops).reduce((best, candidate) =>
          totalTravelTime(candidate, start) < totalTravelTime(best, start) ? candidate : best
        )
      : nearestNeighborOrder(stops, start)

  let cumulative = 0
  let from = start
  return bestOrder.map((stop) => {
    const to = coordOf(stop.loc)
    const travel = travelMinutes(from, to)
    cumulative += travel + stop.wait
    from = to
    return { ...stop, travelMinutes: Math.round(travel), cumulativeMinutes: Math.round(cumulative) }
  })
}
