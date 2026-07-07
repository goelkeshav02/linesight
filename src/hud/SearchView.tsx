import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '../state/store'
import { LOCATION_BY_ID } from '../config/locations'
import { CATEGORY_ICONS, CATEGORY_LABELS, ALT_SUGGESTION_THRESHOLD_MINUTES, VENUE_LAT, VENUE_LNG, VENUE_PROXIMITY_KM } from '../config/constants'
import { Category, CategoryFilter, LocationConfig } from '../sim/types'
import { computeMetrics } from './metrics'
import { StoreDetailContent } from './StoreDetailContent'
import { StoreMiniScene } from '../scene/interiors/StoreMiniScene'
import { FetchedPlace, haversineKm, placeToLocationConfig } from '../lib/places'
import { getPredictedLiveFor } from '../lib/demoData'
import { detectUserLocation } from '../lib/geolocation'
import { AreaPicker } from './AreaPicker'
import { useStoreSearch } from '../hooks/useStoreSearch'
import { ErrandPlanner } from './ErrandPlanner'
import { QueuePassBadge } from './QueuePassBadge'

const CATEGORIES: CategoryFilter[] = ['all', 'govt', 'clinic', 'food', 'retail']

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
  const searchCenter = useAppStore((s) => s.searchCenter)
  const setSearchCenter = useAppStore((s) => s.setSearchCenter)
  const favorites = useAppStore((s) => s.favorites)
  const toggleFavorite = useAppStore((s) => s.toggleFavorite)
  const [plannerOpen, setPlannerOpen] = useState(false)
  const geolocationTried = useRef(false)

  // Try to silently resolve a real location once on first load; if denied/unavailable, the
  // Square One default (or whatever the user later picks manually) stands with no error shown.
  useEffect(() => {
    if (geolocationTried.current) return
    geolocationTried.current = true
    let cancelled = false
    detectUserLocation().then((result) => {
      if (result && !cancelled) setSearchCenter({ ...result, detected: true })
    })
    return () => {
      cancelled = true
    }
  }, [setSearchCenter])

  const venueDistanceKm = useMemo(
    () => haversineKm(searchCenter.lat, searchCenter.lng, VENUE_LAT, VENUE_LNG),
    [searchCenter]
  )
  const venueInRange = venueDistanceKm <= VENUE_PROXIMITY_KM

  const { query, setQuery, staticResults, fetchedPlaces, searching, OSM_SEARCH_MIN_CHARS } = useStoreSearch({
    searchCenter,
    categoryFilter,
    venueInRange,
  })

  function openFetchedPlace(place: FetchedPlace) {
    const cfg = placeToLocationConfig(place)
    registerDynamicLocation(cfg, getPredictedLiveFor(cfg, new Date()))
    selectLocation(cfg.id)
  }

  const metrics = computeMetrics(locations)

  const favoriteList = useMemo<LocationConfig[]>(() => {
    return Object.values(favorites).sort((a, b) => {
      const waitA = locations[a.id]
      const waitB = locations[b.id]
      const closedA = waitA?.is_closed ?? false
      const closedB = waitB?.is_closed ?? false
      if (closedA !== closedB) return closedA ? 1 : -1
      return (waitA?.wait_minutes ?? 999) - (waitB?.wait_minutes ?? 999)
    })
  }, [favorites, locations])

  const showFavorites = query.trim().length === 0 && favoriteList.length > 0

  return (
    <div className="search-view">
      <header className="search-header">
        <div>
          <div className="search-title">LineSight</div>
          <div className="search-subtitle">Greater Toronto Area</div>
        </div>
        <div className="search-header-actions">
          <QueuePassBadge />
          <button className="explore-3d-btn" onClick={() => setPlannerOpen(true)}>
            🗺️ Plan errands
          </button>
          {venueInRange && (
            <button className="explore-3d-btn" onClick={() => setView('3d')}>
              🧭 Explore Square One in 3D
            </button>
          )}
        </div>
      </header>

      <AreaPicker />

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
        {showFavorites && (
          <>
            <div className="search-section-label">★ Favorites</div>
            {favoriteList.map((loc) => (
              <StoreCard
                key={loc.id}
                loc={loc}
                live={locations[loc.id]}
                isFavorite
                onToggleFavorite={() => toggleFavorite(loc)}
                onClick={() => selectLocation(loc.id)}
              />
            ))}
          </>
        )}

        {staticResults.length === 0 &&
          fetchedPlaces.length === 0 &&
          !searching &&
          !showFavorites &&
          (query.trim().length >= OSM_SEARCH_MIN_CHARS ? (
            <div className="search-empty">No stores match "{query}" near {searchCenter.label}.</div>
          ) : query.trim().length === 0 && !venueInRange ? (
            <div className="search-empty">
              Search a store near {searchCenter.label} to see wait times — try a restaurant, pharmacy, or bank name.
            </div>
          ) : null)}

        {staticResults.length > 0 && (
          <div className="search-section-label">Square One District, Mississauga · {Math.round(venueDistanceKm)} km away</div>
        )}
        {staticResults.map((loc) => (
          <StoreCard
            key={loc.id}
            loc={loc}
            live={locations[loc.id]}
            isFavorite={!!favorites[loc.id]}
            onToggleFavorite={() => toggleFavorite(loc)}
            onClick={() => selectLocation(loc.id)}
          />
        ))}

        {query.trim().length >= OSM_SEARCH_MIN_CHARS && (
          <>
            <div className="search-section-label">
              {searching
                ? `Searching near ${searchCenter.label}…`
                : fetchedPlaces.length > 0
                  ? `Real places near ${searchCenter.label} · OpenStreetMap`
                  : ''}
            </div>
            {fetchedPlaces.map((place) => {
              const cfg = placeToLocationConfig(place)
              const est = getPredictedLiveFor(cfg, new Date())
              return (
                <StoreCard
                  key={place.id}
                  loc={cfg}
                  live={est}
                  fetched
                  isFavorite={!!favorites[cfg.id]}
                  onToggleFavorite={() => toggleFavorite(cfg)}
                  onClick={() => openFetchedPlace(place)}
                  subtitle={`${CATEGORY_LABELS[place.category]}${place.address ? ` · ${place.address}` : ''} · ${place.distanceKm} km`}
                />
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

      {plannerOpen && <ErrandPlanner onClose={() => setPlannerOpen(false)} />}
    </div>
  )
}

interface StoreCardProps {
  loc: LocationConfig
  live: ReturnType<typeof useAppStore.getState>['locations'][string] | undefined
  isFavorite: boolean
  onToggleFavorite: () => void
  onClick: () => void
  fetched?: boolean
  /** Overrides the default category label, used by fetched places to also show address + distance. */
  subtitle?: string
}

function StoreCard({ loc, live, isFavorite, onToggleFavorite, onClick, fetched, subtitle }: StoreCardProps) {
  const wait = live?.wait_minutes ?? null
  const closed = live?.is_closed ?? false
  const busy = wait != null && wait >= ALT_SUGGESTION_THRESHOLD_MINUTES && !closed
  const severity = wait == null ? 'unknown' : wait < 10 ? 'green' : wait <= 25 ? 'amber' : 'red'
  return (
    <div
      className={`store-card ${fetched ? 'fetched' : ''}`}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <button
        className={`store-card-favorite ${isFavorite ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggleFavorite()
        }}
        aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
      >
        {isFavorite ? '★' : '☆'}
      </button>
      <span className="store-card-icon">{CATEGORY_ICONS[loc.category]}</span>
      <span className="store-card-main">
        <span className="store-card-name">{loc.name}</span>
        <span className="store-card-cat">{subtitle ?? CATEGORY_LABELS[loc.category]}</span>
        {busy && <span className="store-card-busy-tag">Busy — faster options inside</span>}
      </span>
      {closed ? (
        <span className="store-card-wait closed">CLOSED</span>
      ) : (
        <span className={`store-card-wait ${fetched ? 'predicted' : severity}`}>
          {fetched ? (closed ? '—' : `~${wait}`) : wait}
        </span>
      )}
    </div>
  )
}
