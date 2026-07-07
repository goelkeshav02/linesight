export interface DetectedLocation {
  lat: number
  lng: number
  label: string
}

const GEOLOCATION_TIMEOUT_MS = 8000
const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse'

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('geolocation unsupported'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: GEOLOCATION_TIMEOUT_MS,
      enableHighAccuracy: false,
    })
  })
}

async function reverseGeocodeLabel(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(`${PHOTON_REVERSE_URL}?lat=${lat}&lon=${lng}&lang=en`)
    if (!res.ok) return 'Your location'
    const data = (await res.json()) as { features?: Array<{ properties?: Record<string, unknown> }> }
    const p = data.features?.[0]?.properties
    const name = (p?.district || p?.city || p?.name || p?.state) as string | undefined
    return name ?? 'Your location'
  } catch {
    return 'Your location'
  }
}

/** Silently resolves to null on denial, timeout, or any failure — callers should keep whatever default they had. */
export async function detectUserLocation(): Promise<DetectedLocation | null> {
  try {
    const pos = await getCurrentPosition()
    const { latitude: lat, longitude: lng } = pos.coords
    const label = await reverseGeocodeLabel(lat, lng)
    return { lat, lng, label }
  } catch {
    return null
  }
}
