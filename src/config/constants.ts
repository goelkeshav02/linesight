import { Category } from '../sim/types'

// ─── All tunable simulation / visual constants live here for easy demo tuning ───

// Venue — Square One is the one physical location with a hand-built concourse + static store list.
// Everything else in the GTA is served by live search (src/lib/places.ts), not a hardcoded venue.
export const VENUE_NAME = 'Square One District'
export const VENUE_CITY = 'Mississauga, Ontario'
export const VENUE_LAT = 43.593
export const VENUE_LNG = -79.6441

// Within this distance of Square One, the app offers "Explore in 3D" for the full concourse twin.
export const VENUE_PROXIMITY_KM = 20

// Assumed average urban travel speed (driving, with intersections/traffic) for the Errand Chain
// Planner's between-stop time estimate — deliberately conservative rather than highway speed.
export const AVG_TRAVEL_SPEED_KMH = 28

// Concourse geometry
export const CONCOURSE_LENGTH = 100 // x extent, storefronts placed within +-45
export const CONCOURSE_WIDTH = 24 // z extent of the walkway between rows
export const WALKWAY_HALF_WIDTH = 6

// Camera
export const CAMERA_DEFAULT_POS: [number, number, number] = [-48, 6.2, 0.5]
export const CAMERA_DEFAULT_TARGET: [number, number, number] = [-10, 2, 0]
export const CINEMATIC_DOLLY_SPEED = 0.55 // units/sec along X
export const CAMERA_FLYTO_DURATION = 1.4 // seconds

// Lighting / look
export const SUN_AZIMUTH = 0.35 // radians, tunable sun angle
export const SUN_ELEVATION = 0.95
export const SUN_INTENSITY_DAY = 2.4
export const SUN_INTENSITY_NIGHT = 0.05
export const FOG_DENSITY_DAY = 0.018
export const FOG_DENSITY_NIGHT = 0.026
export const BLOOM_STRENGTH = 0.55
export const BLOOM_RADIUS = 0.55
export const BLOOM_THRESHOLD = 0.72

// Queue wait severity thresholds (minutes)
export const WAIT_GREEN_MAX = 10
export const WAIT_AMBER_MAX = 25

// Above this, the app actively suggests a faster alternate nearby.
export const ALT_SUGGESTION_THRESHOLD_MINUTES = 15
export const COLOR_GREEN = '#37d67a'
export const COLOR_AMBER = '#f5a623'
export const COLOR_RED = '#ef4444'

// People simulation
export const PERSON_BUDGET_TOTAL = 620 // ~300-800 target, instanced for 60fps
export const AMBIENT_WALKER_COUNT = 220
export const MAX_QUEUE_SLOTS_DEFAULT = 14
export const QUEUE_SLOT_SPACING = 0.55
export const QUEUE_LANE_JITTER = 0.18
export const PERSON_WALK_SPEED = 1.35 // units/sec
export const PERSON_SHUFFLE_SPEED = 0.9
export const SIM_TICK_SECONDS = 2.2 // how often queue counts are re-evaluated toward target

export const PERSON_TYPE_WEIGHTS: Record<string, number> = {
  adult: 0.42,
  adult_bag: 0.22,
  kid: 0.1,
  senior: 0.14,
  parent_stroller: 0.12,
}

export const PERSON_CLOTHING_PALETTE = [
  '#3b6ea5', '#8a5a44', '#5a7d5a', '#a05252', '#7a5c9e',
  '#4a8f8f', '#c98a3b', '#5c6b7a', '#9e6b8a', '#3b3b5c',
]

// Data refresh
export const LIVE_FETCH_INTERVAL_MS = 60_000
export const DEMO_JITTER_INTERVAL_MS = 60_000

// Scenario multipliers
export const RUSH_HOUR_MULTIPLIER = 3
export const LONG_WEEKEND_MULTIPLIERS: Record<Category, number> = {
  govt: 4,
  clinic: 1,
  retail: 4, // LCBO lives here; other retail gets a smaller real-world bump but we keep the model simple
  food: 2,
}

export const SIM_SPEEDS: Array<{ label: string; value: 1 | 10 | 60 }> = [
  { label: '1x', value: 1 },
  { label: '10x', value: 10 },
  { label: '60x', value: 60 },
]

// How many real seconds represent one simulated minute at 1x sim speed.
// Drives arrival/service pacing so queues visibly grow/drain instead of teleporting.
export const SECONDS_PER_SIM_MINUTE = 2.6

export const CATEGORY_LABELS: Record<Category, string> = {
  govt: 'Government',
  clinic: 'Clinics',
  retail: 'Retail',
  food: 'Food',
}

export const CATEGORY_ICONS: Record<Category, string> = {
  govt: '🏛️',
  clinic: '🩺',
  retail: '🛍️',
  food: '🍔',
}

// Baseline "typical" wait per category used for the venue Busyness Score (0-100).
export const CATEGORY_BASELINE_MINUTES: Record<Category, number> = {
  govt: 14,
  clinic: 18,
  retail: 6,
  food: 6,
}
