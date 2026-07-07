import { VENUE_LAT, VENUE_LNG } from './constants'

export interface GtaArea {
  id: string
  label: string
  lat: number
  lng: number
}

// Manual fallback list when geolocation is denied/unavailable — coarse city/district centers
// across the GTA. "square-one" reuses the venue's real coordinates so distance-to-venue and
// the "Explore in 3D" gate both work off the same number.
export const GTA_AREAS: GtaArea[] = [
  { id: 'square-one', label: 'Square One, Mississauga', lat: VENUE_LAT, lng: VENUE_LNG },
  { id: 'downtown-toronto', label: 'Downtown Toronto', lat: 43.6532, lng: -79.3832 },
  { id: 'north-york', label: 'North York', lat: 43.7615, lng: -79.4111 },
  { id: 'scarborough', label: 'Scarborough', lat: 43.7731, lng: -79.2578 },
  { id: 'etobicoke', label: 'Etobicoke', lat: 43.6205, lng: -79.5132 },
  { id: 'brampton', label: 'Brampton', lat: 43.7315, lng: -79.7624 },
  { id: 'vaughan', label: 'Vaughan', lat: 43.8361, lng: -79.4985 },
  { id: 'markham', label: 'Markham', lat: 43.8561, lng: -79.337 },
  { id: 'richmond-hill', label: 'Richmond Hill', lat: 43.8828, lng: -79.4403 },
  { id: 'oakville', label: 'Oakville', lat: 43.4675, lng: -79.6877 },
]

export const DEFAULT_GTA_AREA = GTA_AREAS[0]

// Hard search boundary (Photon's `bbox` param — minLon,minLat,maxLon,maxLat) padded a bit past
// the outer GTA_AREAS entries (Oakville/Brampton west, Markham/Richmond Hill north, Scarborough
// east) so real-store search can never return a result from another country or province.
export const GTA_BBOX = '-80.2,43.35,-78.9,44.2'
