import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '../state/store'
import { LOCATIONS, LOCATION_BY_ID } from '../config/locations'
import { CATEGORY_ICONS, CATEGORY_LABELS, ALT_SUGGESTION_THRESHOLD_MINUTES } from '../config/constants'
import { Category, CategoryFilter } from '../sim/types'
import { computeMetrics } from './metrics'
import { StoreDetailContent } from './StoreDetailContent'
import { StoreMiniScene } from '../scene/interiors/StoreMiniScene'
import { FetchedPlace, placeToLocationConfig, searchPlaces } from '../lib/places'
import { getPredictedLiveFor } from '../lib/demoData'

const CATEGORIES: CategoryFilter[] = ['all', 'govt', 'clinic', 'food', 'retail']
const OSM_SEARCH_MIN_CHARS = 3
const OSM_SEARCH_DEBOUNCE_MS = 450

export function SearchView() {
  const locations = useAppStore((s) => s.locations)
  const dynamicLocations = useAppStore((s) => s.dynamicLocations)
  const registerDynamicLocation = useAppStore((s) => s.registerDynamicLocation)
  const categoryFilter = useAppStore((s) => s.categoryFilter)
  const setCategoryFilter = useAppStore((s) => s.setCategoryFilter)
  const selectedId = useAppStore((s) => s.selectedLocationId)
  const selectLocation = useAppStore((s) => s.selectLocation)
  const setView = useAppStore((s) => s.setView)
  const dataMode = useAppStore((s) => s.dataMode)
  const [query, setQuery] = useState('')
  const [fetchedPlaces, setFetchedPlaces] = useState<FetchedPlace[]>([])
  const [searching, setSearching] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const q = query.trim()
    abortRef.current?.abort()
    if (q.length < OSM_SEARCH_MIN_CHARS) {
      setFetchedPlaces([])
      setSearching(false)
      return
    }
    setSearching(true)
    const controller = new AbortController()
    abortRef.current = controller
    const timer = setTimeout(async () => {
      const places = await searchPlaces(q, controller.signal)
      if (!controller.signal.aborted) {
        setFetchedPlaces(places)
        setSearching(false)
      }
    }, OSM_SEARCH_DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  function openFetchedPlace(place: FetchedPlace) {
    const cfg = placeToLocationConfig(place)
    registerDynamicLocation(cfg, getPredictedLiveFor(cfg, new Date()))
    selectLocation(cfg.id)
  }

  const metrics = computeMetrics(locations)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return LOCATIONS.filter((loc) => {
      if (categoryFilter !== 'all' && loc.category !== categoryFilter) return false
      if (q && !loc.name.toLowerCase().includes(q)) return false
      return true
    }).sort((a, b) => {
      const waitA = locations[a.id]
      const waitB = locations[b.id]
      const closedA = waitA?.is_closed ?? false
      const closedB = waitB?.is_closed ?? false
      if (closedA !== closedB) return closedA ? 1 : -1
      return (waitA?.wait_minutes ?? 999) - (waitB?.wait_minutes ?? 999)
    })
  }, [query, categoryFilter, locations])

  return (
    <div className="search-view">
      <header className="search-header">
        <div>
          <div className="search-title">LineSight</div>
          <div className="search-subtitle">Square One District · Mississauga</div>
        </div>
        <button className="explore-3d-btn" onClick={() => setView('3d')}>
          🧭 Explore in 3D
        </button>
      </header>

      <div className="search-metrics">
        <span>
          Fastest now <b>{metrics.shortest ? `${metrics.shortest.name} · ${metrics.shortest.minutes} min` : '--'}</b>
        </span>
        <span>
          Busyness <b>{metrics.busyness}/100</b>
        </span>
        <span className={`data-mode-tag ${dataMode}`}>{dataMode === 'live' ? 'LIVE' : 'DEMO'}</span>
      </div>

      <input
        className="search-input"
        placeholder="Search a store — e.g. ServiceOntario, LCBO, clinic..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="search-chips">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={`chip ${categoryFilter === c ? 'chip-active' : ''}`}
            onClick={() => setCategoryFilter(c)}
          >
            {c === 'all' ? 'All' : `${CATEGORY_ICONS[c as Category]} ${CATEGORY_LABELS[c as Category]}`}
          </button>
        ))}
      </div>

      <div className="search-results">
        {results.length === 0 && fetchedPlaces.length === 0 && !searching && (
          <div className="search-empty">No stores match "{query}".</div>
        )}
        {results.map((loc) => {
          const live = locations[loc.id]
          const wait = live?.wait_minutes ?? null
          const closed = live?.is_closed ?? false
          const busy = wait != null && wait >= ALT_SUGGESTION_THRESHOLD_MINUTES && !closed
          const severity = wait == null ? 'unknown' : wait < 10 ? 'green' : wait <= 25 ? 'amber' : 'red'
          return (
            <button key={loc.id} className="store-card" onClick={() => selectLocation(loc.id)}>
              <span className="store-card-icon">{CATEGORY_ICONS[loc.category]}</span>
              <span className="store-card-main">
                <span className="store-card-name">{loc.name}</span>
                <span className="store-card-cat">{CATEGORY_LABELS[loc.category]}</span>
                {busy && <span className="store-card-busy-tag">Busy — faster options inside</span>}
              </span>
              {closed ? (
                <span className="store-card-wait closed">CLOSED</span>
              ) : (
                <span className={`store-card-wait ${severity}`}>{wait}</span>
              )}
            </button>
          )
        })}

        {query.trim().length >= OSM_SEARCH_MIN_CHARS && (
          <>
            <div className="search-section-label">
              {searching ? 'Searching real places nearby…' : fetchedPlaces.length > 0 ? 'Real places nearby · OpenStreetMap' : ''}
            </div>
            {fetchedPlaces.map((place) => {
              const est = getPredictedLiveFor(placeToLocationConfig(place), new Date())
              return (
                <button key={place.id} className="store-card fetched" onClick={() => openFetchedPlace(place)}>
                  <span className="store-card-icon">{CATEGORY_ICONS[place.category]}</span>
                  <span className="store-card-main">
                    <span className="store-card-name">{place.name}</span>
                    <span className="store-card-cat">
                      {CATEGORY_LABELS[place.category]}
                      {place.address ? ` · ${place.address}` : ''} · {place.distanceKm} km
                    </span>
                  </span>
                  <span className="store-card-wait predicted">{est.is_closed ? '—' : `~${est.wait_minutes}`}</span>
                </button>
              )
            })}
          </>
        )}
      </div>

      {selectedId && (
        <div className="detail-modal-backdrop" onClick={() => selectLocation(null)}>
          <div className="detail-modal store-panel" onClick={(e) => e.stopPropagation()}>
            <button className="store-panel-close" onClick={() => selectLocation(null)} aria-label="Close">
              ×
            </button>
            {(() => {
              const selectedLoc = LOCATION_BY_ID.get(selectedId) ?? dynamicLocations[selectedId]
              return selectedLoc ? <StoreMiniScene loc={selectedLoc} /> : null
            })()}
            <StoreDetailContent locationId={selectedId} onSelectAlternate={selectLocation} />
          </div>
        </div>
      )}
    </div>
  )
}
