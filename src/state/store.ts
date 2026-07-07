import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AppView, CategoryFilter, DataMode, LocationConfig, LocationLiveData, Scenario, SimSpeed } from '../sim/types'
import { DEFAULT_GTA_AREA } from '../config/gtaAreas'

export interface SearchCenter {
  lat: number
  lng: number
  label: string
  /** True once resolved from navigator.geolocation rather than the default/manual pick. */
  detected: boolean
}

export interface QueuePass {
  locationId: string
  joinedAt: string
}

interface AppState {
  view: AppView
  dataMode: DataMode
  locations: Record<string, LocationLiveData>
  /** Real-world places fetched from OSM at runtime, keyed by id — extends the static LOCATIONS set. */
  dynamicLocations: Record<string, LocationConfig>
  /** Where in the GTA search/distance is centered — defaults to Square One until geolocation resolves or the user picks. */
  searchCenter: SearchCenter
  banner: string | null
  selectedLocationId: string | null
  categoryFilter: CategoryFilter
  simSpeed: SimSpeed
  scenario: Scenario
  night: boolean
  cinematic: boolean
  forceDemo: boolean
  totalQueued: number

  // Persisted user state — unlike `locations`/`dynamicLocations` (ephemeral, re-fetched every
  // 60s), these survive a reload. Full LocationConfig snapshots are stored (not just ids) so a
  // favorited dynamic (OSM) store, which normally lives only in-memory, can be rehydrated.
  favorites: Record<string, LocationConfig>
  errandList: string[]
  activeQueuePasses: Record<string, QueuePass>
  reporterScore: number

  setView: (v: AppView) => void
  setSearchCenter: (c: SearchCenter) => void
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

  toggleFavorite: (loc: LocationConfig) => void
  addErrand: (id: string) => void
  removeErrand: (id: string) => void
  clearErrands: () => void
  joinQueue: (locationId: string) => void
  leaveQueue: (locationId: string) => void
  incrementReporterScore: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: 'search',
      dataMode: 'demo',
      locations: {},
      dynamicLocations: {},
      searchCenter: { lat: DEFAULT_GTA_AREA.lat, lng: DEFAULT_GTA_AREA.lng, label: DEFAULT_GTA_AREA.label, detected: false },
      banner: 'Showing demo data — connect Supabase for live queues',
      selectedLocationId: null,
      categoryFilter: 'all',
      simSpeed: 1,
      scenario: 'normal',
      night: false,
      cinematic: false,
      forceDemo: false,
      totalQueued: 0,

      favorites: {},
      errandList: [],
      activeQueuePasses: {},
      reporterScore: 0,

      setView: (v) => set({ view: v }),
      setSearchCenter: (c) => set({ searchCenter: c }),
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

      toggleFavorite: (loc) =>
        set((s) => {
          const next = { ...s.favorites }
          if (next[loc.id]) delete next[loc.id]
          else next[loc.id] = loc
          return { favorites: next }
        }),
      addErrand: (id) =>
        set((s) => (s.errandList.includes(id) ? s : { errandList: [...s.errandList, id] })),
      removeErrand: (id) => set((s) => ({ errandList: s.errandList.filter((e) => e !== id) })),
      clearErrands: () => set({ errandList: [] }),
      joinQueue: (locationId) =>
        set((s) => ({
          activeQueuePasses: { ...s.activeQueuePasses, [locationId]: { locationId, joinedAt: new Date().toISOString() } },
        })),
      leaveQueue: (locationId) =>
        set((s) => {
          const next = { ...s.activeQueuePasses }
          delete next[locationId]
          return { activeQueuePasses: next }
        }),
      incrementReporterScore: () => set((s) => ({ reporterScore: s.reporterScore + 1 })),
    }),
    {
      name: 'linesight-user-state',
      // Only ever persist user state — live wait data is always re-fetched, never cached.
      partialize: (s) => ({
        favorites: s.favorites,
        errandList: s.errandList,
        activeQueuePasses: s.activeQueuePasses,
        reporterScore: s.reporterScore,
      }),
    }
  )
)
