import { create } from 'zustand'
import { AppView, CategoryFilter, DataMode, LocationConfig, LocationLiveData, Scenario, SimSpeed } from '../sim/types'

interface AppState {
  view: AppView
  dataMode: DataMode
  locations: Record<string, LocationLiveData>
  /** Real-world places fetched from OSM at runtime, keyed by id — extends the static LOCATIONS set. */
  dynamicLocations: Record<string, LocationConfig>
  banner: string | null
  selectedLocationId: string | null
  categoryFilter: CategoryFilter
  simSpeed: SimSpeed
  scenario: Scenario
  night: boolean
  cinematic: boolean
  forceDemo: boolean
  totalQueued: number

  setView: (v: AppView) => void
  setLocations: (rows: LocationLiveData[], mode: DataMode) => void
  /** Merges rows into the live-data map without touching entries not present (used for dynamic places). */
  mergeLocationData: (rows: LocationLiveData[]) => void
  registerDynamicLocation: (cfg: LocationConfig, live: LocationLiveData) => void
  setBanner: (msg: string | null) => void
  selectLocation: (id: string | null) => void
  setCategoryFilter: (f: CategoryFilter) => void
  setSimSpeed: (s: SimSpeed) => void
  setScenario: (s: Scenario) => void
  toggleNight: () => void
  toggleCinematic: () => void
  toggleForceDemo: () => void
  setTotalQueued: (n: number) => void
}

export const useAppStore = create<AppState>((set) => ({
  view: 'search',
  dataMode: 'demo',
  locations: {},
  dynamicLocations: {},
  banner: 'Showing demo data — connect Supabase for live queues',
  selectedLocationId: null,
  categoryFilter: 'all',
  simSpeed: 1,
  scenario: 'normal',
  night: false,
  cinematic: false,
  forceDemo: false,
  totalQueued: 0,

  setView: (v) => set({ view: v }),
  setLocations: (rows, mode) =>
    set((s) => ({
      dataMode: mode,
      // Merge rather than replace so dynamically fetched places aren't wiped by the 60s refresh.
      locations: { ...s.locations, ...Object.fromEntries(rows.map((r) => [r.location_id, r])) },
      banner: mode === 'demo' ? 'Showing demo data — connect Supabase for live queues' : null,
    })),
  mergeLocationData: (rows) =>
    set((s) => ({
      locations: { ...s.locations, ...Object.fromEntries(rows.map((r) => [r.location_id, r])) },
    })),
  registerDynamicLocation: (cfg, live) =>
    set((s) => ({
      dynamicLocations: { ...s.dynamicLocations, [cfg.id]: cfg },
      locations: { ...s.locations, [cfg.id]: live },
    })),
  setBanner: (msg) => set({ banner: msg }),
  selectLocation: (id) => set({ selectedLocationId: id }),
  setCategoryFilter: (f) => set({ categoryFilter: f }),
  setSimSpeed: (s) => set({ simSpeed: s }),
  setScenario: (s) => set({ scenario: s }),
  toggleNight: () => set((s) => ({ night: !s.night })),
  toggleCinematic: () => set((s) => ({ cinematic: !s.cinematic })),
  toggleForceDemo: () => set((s) => ({ forceDemo: !s.forceDemo })),
  setTotalQueued: (n) => set({ totalQueued: n }),
}))
