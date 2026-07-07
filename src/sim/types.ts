export type Category = 'govt' | 'clinic' | 'retail' | 'food'

export type Source = 'predicted' | 'crowd' | 'official'

export type PersonType = 'adult' | 'adult_bag' | 'kid' | 'senior' | 'parent_stroller'

export interface LocationConfig {
  id: string
  name: string
  category: Category
  /** Overrides the id-based interior archetype — set on dynamically fetched (OSM) places. */
  interiorKind?: string
  /** Set on dynamically fetched places: distance from the venue center, in km. */
  distanceKm?: number
  /** Real-world coordinates — set on dynamically fetched (OSM) places; static Square One stores share the venue's coordinate. Used by the Errand Chain Planner for travel-time estimates. */
  lat?: number
  lng?: number
  /** Marks a claimed/paying business account once that concept exists — unused today. */
  businessId?: string
  hasSeating: boolean
  chairCount: number
  /** Minutes of wait served per person in the queue — derives queue length + drain rate from wait_minutes. */
  minutesPerPerson: number
  maxQueueSlots: number
  position: [number, number, number]
  /** Unit vector (XZ) the storefront faces — the queue recedes from the store along this direction. */
  queueDir: [number, number]
  signColor: string
  storeColor: string
  width: number
  depth: number
}

export interface LocationLiveData {
  location_id: string
  location_name: string
  category: Category
  wait_minutes: number
  predicted_wait: number | null
  crowd_wait: number | null
  official_wait: number | null
  source: Source
  confidence: number
  reports_last_hour: number
  is_closed: boolean
  updated_at: string
}

export type CategoryFilter = 'all' | Category

export type Scenario = 'normal' | 'rush' | 'longweekend'

export type SimSpeed = 1 | 10 | 60

export type DataMode = 'live' | 'demo'

export type AppView = 'search' | '3d'
