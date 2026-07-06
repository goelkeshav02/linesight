import { Category, LocationConfig } from '../sim/types'
import { VENUE_LAT, VENUE_LNG } from '../config/constants'

// Free OSM geocoding search (photon.komoot.io) — no API key, CORS-enabled.
// Swap this module's internals for Google Places later; the FetchedPlace shape is the contract.
const PHOTON_URL = 'https://photon.komoot.io/api/'
const RESULT_LIMIT = 8

export interface FetchedPlace {
  id: string
  name: string
  category: Category
  interiorKind: string
  address: string
  lat: number
  lng: number
  distanceKm: number
}

interface TagMapping {
  category: Category
  interiorKind: string
}

// osm_key/osm_value → our category + 3D interior archetype.
const OSM_TAG_MAP: Record<string, TagMapping> = {
  'amenity/restaurant': { category: 'food', interiorKind: 'host-stand' },
  'amenity/fast_food': { category: 'food', interiorKind: 'food-counter' },
  'amenity/cafe': { category: 'food', interiorKind: 'food-counter' },
  'amenity/ice_cream': { category: 'food', interiorKind: 'food-counter' },
  'amenity/bar': { category: 'food', interiorKind: 'host-stand' },
  'amenity/pub': { category: 'food', interiorKind: 'host-stand' },
  'amenity/food_court': { category: 'food', interiorKind: 'food-counter' },
  'amenity/pharmacy': { category: 'retail', interiorKind: 'retail-shelving' },
  'amenity/bank': { category: 'retail', interiorKind: 'bank-teller' },
  'amenity/clinic': { category: 'clinic', interiorKind: 'counter-seating' },
  'amenity/doctors': { category: 'clinic', interiorKind: 'counter-seating' },
  'amenity/dentist': { category: 'clinic', interiorKind: 'counter-seating' },
  'amenity/hospital': { category: 'clinic', interiorKind: 'counter-seating' },
  'amenity/post_office': { category: 'govt', interiorKind: 'counter-seating' },
  'amenity/townhall': { category: 'govt', interiorKind: 'counter-seating' },
  'amenity/courthouse': { category: 'govt', interiorKind: 'counter-seating' },
  'office/government': { category: 'govt', interiorKind: 'counter-seating' },
  'shop/alcohol': { category: 'retail', interiorKind: 'retail-shelving' },
  'shop/electronics': { category: 'retail', interiorKind: 'tech-table' },
  'shop/mobile_phone': { category: 'retail', interiorKind: 'tech-table' },
  'shop/computer': { category: 'retail', interiorKind: 'tech-table' },
  'shop/photo': { category: 'retail', interiorKind: 'photo-booth' },
  'healthcare/clinic': { category: 'clinic', interiorKind: 'counter-seating' },
  'healthcare/doctor': { category: 'clinic', interiorKind: 'counter-seating' },
}

const ALLOWED_KEYS = new Set(['amenity', 'shop', 'office', 'healthcare'])

function mapTags(key: string, value: string): TagMapping {
  return (
    OSM_TAG_MAP[`${key}/${value}`] ??
    (key === 'shop'
      ? { category: 'retail', interiorKind: 'retail-shelving' }
      : key === 'healthcare'
        ? { category: 'clinic', interiorKind: 'counter-seating' }
        : { category: 'retail', interiorKind: 'retail-shelving' })
  )
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Searches real-world places near the venue via OSM. Returns [] on any failure — never throws. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<FetchedPlace[]> {
  try {
    const url = `${PHOTON_URL}?q=${encodeURIComponent(query)}&lat=${VENUE_LAT}&lon=${VENUE_LNG}&limit=${RESULT_LIMIT}&lang=en`
    const res = await fetch(url, { signal })
    if (!res.ok) return []
    const data = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] }
        properties?: Record<string, unknown>
      }>
    }
    if (!data.features) return []

    const places: FetchedPlace[] = []
    for (const f of data.features) {
      const p = f.properties
      const coords = f.geometry?.coordinates
      if (!p || !coords) continue
      const name = typeof p.name === 'string' ? p.name : null
      const key = typeof p.osm_key === 'string' ? p.osm_key : ''
      const value = typeof p.osm_value === 'string' ? p.osm_value : ''
      if (!name || !ALLOWED_KEYS.has(key)) continue

      const [lng, lat] = coords
      const { category, interiorKind } = mapTags(key, value)
      const addressParts = [p.housenumber, p.street, p.city].filter((x) => typeof x === 'string')
      places.push({
        id: `osm-${p.osm_type ?? 'X'}-${p.osm_id ?? Math.random().toString(36).slice(2)}`,
        name,
        category,
        interiorKind,
        address: addressParts.join(' ') || (typeof p.state === 'string' ? p.state : ''),
        lat,
        lng,
        distanceKm: Math.round(haversineKm(VENUE_LAT, VENUE_LNG, lat, lng) * 10) / 10,
      })
    }
    return places
  } catch {
    return []
  }
}

const CATEGORY_SIM_DEFAULTS: Record<Category, { minutesPerPerson: number; chairCount: number }> = {
  govt: { minutesPerPerson: 4.2, chairCount: 8 },
  clinic: { minutesPerPerson: 6.5, chairCount: 8 },
  retail: { minutesPerPerson: 3.0, chairCount: 0 },
  food: { minutesPerPerson: 1.6, chairCount: 0 },
}

const CATEGORY_COLORS: Record<Category, { sign: string; store: string }> = {
  govt: { sign: '#4f7bff', store: '#1b2a4a' },
  clinic: { sign: '#3fd6c0', store: '#123331' },
  retail: { sign: '#f2b134', store: '#33280f' },
  food: { sign: '#ff8c42', store: '#331d0f' },
}

/** Builds a simulation-ready LocationConfig for a fetched real-world place (position is unused — mini scene only). */
export function placeToLocationConfig(place: FetchedPlace): LocationConfig {
  const sim = CATEGORY_SIM_DEFAULTS[place.category]
  const colors = CATEGORY_COLORS[place.category]
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    interiorKind: place.interiorKind,
    distanceKm: place.distanceKm,
    hasSeating: sim.chairCount > 0,
    chairCount: sim.chairCount,
    minutesPerPerson: sim.minutesPerPerson,
    maxQueueSlots: 14,
    position: [0, 0, 0],
    queueDir: [0, 1],
    signColor: colors.sign,
    storeColor: colors.store,
    width: 9,
    depth: 7,
  }
}
