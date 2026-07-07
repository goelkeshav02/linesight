import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { LocationLiveData, Source } from '../sim/types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

let client: SupabaseClient | null = null
if (url && anonKey) {
  try {
    client = createClient(url, anonKey)
  } catch {
    client = null
  }
}

export function isSupabaseConfigured(): boolean {
  return client !== null
}

function coerceRow(row: Record<string, unknown>): LocationLiveData | null {
  const location_id = row.location_id
  if (typeof location_id !== 'string') return null
  const source: Source =
    row.source === 'official' || row.source === 'crowd' || row.source === 'predicted'
      ? row.source
      : 'predicted'
  return {
    location_id,
    location_name: typeof row.location_name === 'string' ? row.location_name : location_id,
    category:
      row.category === 'govt' || row.category === 'clinic' || row.category === 'retail' || row.category === 'food'
        ? row.category
        : 'retail',
    wait_minutes: typeof row.wait_minutes === 'number' ? row.wait_minutes : 0,
    predicted_wait: typeof row.predicted_wait === 'number' ? row.predicted_wait : null,
    crowd_wait: typeof row.crowd_wait === 'number' ? row.crowd_wait : null,
    official_wait: typeof row.official_wait === 'number' ? row.official_wait : null,
    source,
    confidence: typeof row.confidence === 'number' ? row.confidence : 0.5,
    reports_last_hour: typeof row.reports_last_hour === 'number' ? row.reports_last_hour : 0,
    is_closed: Boolean(row.is_closed),
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  }
}

/** Fetches the location_waits view. Returns null (never throws) on any failure so callers fall back to demo data. */
export async function fetchLiveLocationWaits(): Promise<LocationLiveData[] | null> {
  if (!client) return null
  try {
    const { data, error } = await client.from('location_waits').select('*')
    if (error || !data || data.length === 0) return null
    const rows = data.map(coerceRow).filter((r): r is LocationLiveData => r !== null)
    return rows.length > 0 ? rows : null
  } catch {
    return null
  }
}

/** STUB — logs the intended crowd report. Wire to a `wait_reports` insert once the reporter PWA ships. */
export async function submitCrowdReport(locationId: string, minutes: number): Promise<void> {
  console.log('[stub] submitCrowdReport', { locationId, minutes, at: new Date().toISOString() })
}

/** STUB — logs the intended notification subscription. Wire to Supabase + push once notifications ship. */
export async function subscribeNotify(locationId: string, thresholdMinutes: number): Promise<void> {
  console.log('[stub] subscribeNotify', { locationId, thresholdMinutes, at: new Date().toISOString() })
}

/** STUB — logs the intended virtual queue join. Wire to a `queue_passes` table + push once a backend exists. */
export async function joinVirtualQueue(locationId: string): Promise<void> {
  console.log('[stub] joinVirtualQueue', { locationId, at: new Date().toISOString() })
}

/** STUB — logs the intended virtual queue departure. */
export async function leaveVirtualQueue(locationId: string): Promise<void> {
  console.log('[stub] leaveVirtualQueue', { locationId, at: new Date().toISOString() })
}
