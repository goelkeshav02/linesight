import { LOCATIONS } from '../config/locations'
import { Category, LocationConfig, LocationLiveData } from '../sim/types'
import { blendWait } from './blend'

interface Bump {
  hour: number // center, 24h decimal
  width: number // gaussian width in hours
  height: number // minutes added at peak
}

interface Baseline {
  floor: number
  bumps: Bump[]
  closedBefore?: number
  closedAfter?: number
}

// Time-of-day realistic patterns per location, tuned to the product brief.
const BASELINES: Record<string, Baseline> = {
  'service-ontario': {
    floor: 6,
    bumps: [{ hour: 10, width: 1.6, height: 24 }, { hour: 14.5, width: 1.2, height: 10 }],
    closedBefore: 8.5,
    closedAfter: 16.5,
  },
  'walk-in-clinic': {
    // "clinic waits climbing through the afternoon"
    floor: 8,
    bumps: [{ hour: 17, width: 3.2, height: 34 }],
    closedBefore: 9,
    closedAfter: 20,
  },
  lcbo: {
    // "evening LCBO surge"
    floor: 5,
    bumps: [{ hour: 18, width: 1.8, height: 22 }],
    closedBefore: 10,
    closedAfter: 21,
  },
  'tim-hortons': {
    // "lunch rush at Tim Hortons" + morning coffee run
    floor: 3,
    bumps: [{ hour: 8, width: 1.0, height: 11 }, { hour: 12.2, width: 1.1, height: 16 }],
  },
  'shoppers-pharmacy': {
    floor: 4,
    bumps: [{ hour: 17.5, width: 1.6, height: 12 }],
  },
  'bank-branch': {
    floor: 4,
    bumps: [{ hour: 12, width: 1.2, height: 9 }],
    closedBefore: 9,
    closedAfter: 17,
  },
  'passport-photo-print': {
    floor: 3,
    bumps: [{ hour: 13, width: 1.8, height: 8 }],
  },
  'apple-store': {
    floor: 5,
    bumps: [{ hour: 15, width: 2.2, height: 14 }],
  },
  'bubble-tea': {
    floor: 2,
    bumps: [{ hour: 15.5, width: 1.4, height: 10 }],
  },
  'brunch-restaurant': {
    floor: 4,
    bumps: [{ hour: 11.5, width: 1.3, height: 20 }],
    closedBefore: 9,
    closedAfter: 15,
  },
}

// Generic time-of-day curves per category — the tier-1 "predicted" model for real-world
// places fetched from OSM that have no location-specific baseline of their own.
const CATEGORY_CURVES: Record<Category, Baseline> = {
  govt: {
    floor: 6,
    bumps: [{ hour: 10, width: 1.6, height: 20 }, { hour: 14.5, width: 1.2, height: 8 }],
    closedBefore: 8.5,
    closedAfter: 16.5,
  },
  clinic: {
    floor: 8,
    bumps: [{ hour: 17, width: 3.2, height: 28 }],
    closedBefore: 9,
    closedAfter: 20,
  },
  retail: {
    floor: 4,
    bumps: [{ hour: 17.5, width: 1.8, height: 10 }],
    closedBefore: 9.5,
    closedAfter: 21,
  },
  food: {
    floor: 3,
    bumps: [
      { hour: 8, width: 1.0, height: 8 },
      { hour: 12.2, width: 1.1, height: 14 },
      { hour: 18.5, width: 1.5, height: 10 },
    ],
  },
}

function gaussian(hour: number, bump: Bump): number {
  const d = hour - bump.hour
  return bump.height * Math.exp(-(d * d) / (2 * bump.width * bump.width))
}

function curveMinutes(hour: number, b: Baseline): number {
  let v = b.floor
  for (const bump of b.bumps) v += gaussian(hour, bump)
  return v
}

function baselineMinutes(hour: number, id: string, category?: Category): number {
  const b = BASELINES[id] ?? (category ? CATEGORY_CURVES[category] : undefined)
  if (!b) return 6
  return curveMinutes(hour, b)
}

function isClosed(hour: number, id: string, category?: Category): boolean {
  const b = BASELINES[id] ?? (category ? CATEGORY_CURVES[category] : undefined)
  if (!b) return false
  if (b.closedBefore != null && hour < b.closedBefore) return true
  if (b.closedAfter != null && hour > b.closedAfter) return true
  return false
}

let jitterSeed = Math.random() * 1000

/** Advances the gentle per-tick randomization so repeated calls feel alive without a backend. */
export function tickDemoJitter() {
  jitterSeed += 1
}

export function getDemoLocationWaits(now: Date): LocationLiveData[] {
  const hour = now.getHours() + now.getMinutes() / 60

  return LOCATIONS.map((loc, idx) => {
    const closed = isClosed(hour, loc.id)
    const base = baselineMinutes(hour, loc.id)
    const jitter = Math.sin(jitterSeed * 0.7 + idx * 1.9) * (base * 0.12) + (Math.random() - 0.5) * 1.4
    const predicted = Math.max(1, base + jitter)

    // Vary which tier "wins" per store so the demo shows off all three badges.
    const cycle = (idx + Math.floor(jitterSeed / 3)) % 5
    let crowd: number | null = null
    let official: number | null = null
    let reportsLastHour = 0
    if (cycle === 0 || cycle === 1) {
      crowd = Math.max(1, predicted + (Math.random() - 0.5) * predicted * 0.25)
      reportsLastHour = 1 + Math.floor(Math.random() * 6)
    }
    if ((loc.id === 'apple-store' || loc.id === 'bank-branch') && cycle === 2) {
      official = Math.max(1, predicted + (Math.random() - 0.5) * 2)
    }

    const { wait_minutes, source } = blendWait(predicted, crowd, official)
    const confidence = source === 'official' ? 0.95 : source === 'crowd' ? Math.min(0.9, 0.4 + reportsLastHour * 0.08) : 0.55

    return {
      location_id: loc.id,
      location_name: loc.name,
      category: loc.category,
      wait_minutes: closed ? 0 : Math.round(wait_minutes),
      predicted_wait: Math.round(predicted),
      crowd_wait: crowd != null ? Math.round(crowd) : null,
      official_wait: official != null ? Math.round(official) : null,
      source,
      confidence,
      reports_last_hour: reportsLastHour,
      is_closed: closed,
      updated_at: now.toISOString(),
    }
  })
}

/** Our own baseline model's "typical wait right now" — used as the comparison point in the store panel regardless of live/demo mode. */
export function getTypicalWaitNow(id: string, category?: Category): number {
  const now = new Date()
  const hour = now.getHours() + now.getMinutes() / 60
  return Math.round(baselineMinutes(hour, id, category))
}

/** Demo-only 12h forecast used by the "Best time to go" chart when there's no real history yet. */
export function getDemoForecast(id: string, category?: Category): number[] {
  const hoursFromNow = Array.from({ length: 12 }, (_, i) => i)
  const now = new Date()
  const startHour = now.getHours() + now.getMinutes() / 60
  return hoursFromNow.map((h) => Math.round(baselineMinutes((startHour + h) % 24, id, category)))
}

function hashSeed(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return Math.abs(h % 1000)
}

/**
 * Tier-1 predicted wait for a real-world place fetched from OSM: category time-of-day curve
 * plus a stable per-place jitter. No crowd/official tiers exist for these yet — the report
 * stub is how those start accumulating.
 */
export function getPredictedLiveFor(cfg: LocationConfig, now: Date): LocationLiveData {
  const hour = now.getHours() + now.getMinutes() / 60
  const closed = isClosed(hour, cfg.id, cfg.category)
  const base = baselineMinutes(hour, cfg.id, cfg.category)
  const seed = hashSeed(cfg.id)
  const jitter = Math.sin(jitterSeed * 0.7 + seed * 1.9) * (base * 0.15)
  const predicted = Math.max(1, Math.round(base + jitter))

  return {
    location_id: cfg.id,
    location_name: cfg.name,
    category: cfg.category,
    wait_minutes: closed ? 0 : predicted,
    predicted_wait: predicted,
    crowd_wait: null,
    official_wait: null,
    source: 'predicted',
    confidence: 0.45,
    reports_last_hour: 0,
    is_closed: closed,
    updated_at: now.toISOString(),
  }
}
