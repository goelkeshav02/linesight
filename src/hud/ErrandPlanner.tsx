import { useMemo } from 'react'
import { useAppStore } from '../state/store'
import { LOCATION_BY_ID } from '../config/locations'
import { CATEGORY_ICONS, VENUE_LAT, VENUE_LNG, VENUE_PROXIMITY_KM } from '../config/constants'
import { useStoreSearch } from '../hooks/useStoreSearch'
import { FetchedPlace, haversineKm, placeToLocationConfig } from '../lib/places'
import { getPredictedLiveFor } from '../lib/demoData'
import { planRoute, ErrandStop } from '../sim/routePlanner'

interface Props {
  onClose: () => void
}

/** Modal: build a short errand list and get it back ordered to minimize total travel + wait time. */
export function ErrandPlanner({ onClose }: Props) {
  const searchCenter = useAppStore((s) => s.searchCenter)
  const categoryFilter = useAppStore((s) => s.categoryFilter)
  const errandList = useAppStore((s) => s.errandList)
  const addErrand = useAppStore((s) => s.addErrand)
  const removeErrand = useAppStore((s) => s.removeErrand)
  const clearErrands = useAppStore((s) => s.clearErrands)
  const locations = useAppStore((s) => s.locations)
  const dynamicLocations = useAppStore((s) => s.dynamicLocations)
  const registerDynamicLocation = useAppStore((s) => s.registerDynamicLocation)

  const venueInRange = useMemo(
    () => haversineKm(searchCenter.lat, searchCenter.lng, VENUE_LAT, VENUE_LNG) <= VENUE_PROXIMITY_KM,
    [searchCenter]
  )
  const { query, setQuery, staticResults, fetchedPlaces, OSM_SEARCH_MIN_CHARS } = useStoreSearch({
    searchCenter,
    categoryFilter,
    venueInRange,
  })

  function addStatic(id: string) {
    addErrand(id)
    setQuery('')
  }

  function addFetched(place: FetchedPlace) {
    const cfg = placeToLocationConfig(place)
    if (!dynamicLocations[cfg.id]) registerDynamicLocation(cfg, getPredictedLiveFor(cfg, new Date()))
    addErrand(cfg.id)
    setQuery('')
  }

  const stops: ErrandStop[] = errandList
    .map((id) => {
      const loc = LOCATION_BY_ID.get(id) ?? dynamicLocations[id]
      const live = locations[id]
      if (!loc || !live || live.is_closed) return null
      return { loc, wait: live.wait_minutes }
    })
    .filter((s): s is ErrandStop => s !== null)

  const planned = useMemo(() => planRoute(stops, searchCenter), [stops, searchCenter])

  return (
    <div className="detail-modal-backdrop" onClick={onClose}>
      <div className="detail-modal store-panel errand-planner" onClick={(e) => e.stopPropagation()}>
        <button className="store-panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="store-panel-title">🗺️ Plan your errands</div>
        <div className="store-panel-sub">Add a few stops — we'll order them to minimize total time.</div>

        <input
          className="search-input errand-search-input"
          placeholder="Add a stop — search a store..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {query.trim().length >= OSM_SEARCH_MIN_CHARS && (staticResults.length > 0 || fetchedPlaces.length > 0) && (
          <div className="errand-add-results">
            {staticResults.map((loc) => (
              <button key={loc.id} className="errand-add-item" onClick={() => addStatic(loc.id)}>
                {CATEGORY_ICONS[loc.category]} {loc.name}
              </button>
            ))}
            {fetchedPlaces.map((place) => (
              <button key={place.id} className="errand-add-item" onClick={() => addFetched(place)}>
                {CATEGORY_ICONS[place.category]} {place.name}
              </button>
            ))}
          </div>
        )}

        {errandList.length > 0 && (
          <>
            <div className="store-panel-section-title">
              Your stops
              <button className="errand-clear" onClick={clearErrands}>
                Clear all
              </button>
            </div>
            <div className="errand-chip-list">
              {errandList.map((id) => {
                const loc = LOCATION_BY_ID.get(id) ?? dynamicLocations[id]
                return (
                  <span key={id} className="errand-chip">
                    {loc?.name ?? id}
                    <button onClick={() => removeErrand(id)} aria-label="Remove">
                      ×
                    </button>
                  </span>
                )
              })}
            </div>
          </>
        )}

        {planned.length > 0 && (
          <>
            <div className="store-panel-section-title">Optimal order</div>
            <div className="errand-route">
              {planned.map((stop, i) => (
                <div key={stop.loc.id} className="errand-route-stop">
                  <span className="errand-route-num">{i + 1}</span>
                  <span className="errand-route-main">
                    <span className="errand-route-name">
                      {CATEGORY_ICONS[stop.loc.category]} {stop.loc.name}
                    </span>
                    <span className="errand-route-detail">
                      {stop.travelMinutes} min travel · {stop.wait} min wait
                    </span>
                  </span>
                  <span className="errand-route-cumulative">~{stop.cumulativeMinutes} min in</span>
                </div>
              ))}
            </div>
          </>
        )}

        {errandList.length > 0 && planned.length === 0 && (
          <div className="search-empty">Waiting on wait-time data for your stops — try again in a moment.</div>
        )}
      </div>
    </div>
  )
}
