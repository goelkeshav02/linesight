import { useState } from 'react'
import { useAppStore } from '../state/store'
import { LOCATION_BY_ID } from '../config/locations'
import { getDemoForecast, getTypicalWaitNow } from '../lib/demoData'
import { submitCrowdReport, subscribeNotify, joinVirtualQueue, leaveVirtualQueue } from '../lib/supabase'
import { CATEGORY_ICONS, CATEGORY_LABELS } from '../config/constants'
import { ForecastChart } from './ForecastChart'
import { getAlternates } from './alternates'
import { Source } from '../sim/types'

const SOURCE_BADGE: Record<Source, string> = {
  predicted: '📊 predicted',
  crowd: '👥 crowd',
  official: '✓ official',
}

interface Props {
  locationId: string
  /** Called when the user taps a suggested alternate — lets the parent view navigate to it. */
  onSelectAlternate?: (locationId: string) => void
}

/** The guts of a store's detail view — reused by the floating 3D panel and the search view's inline panel. */
export function StoreDetailContent({ locationId, onSelectAlternate }: Props) {
  const live = useAppStore((s) => s.locations[locationId])
  const locations = useAppStore((s) => s.locations)
  const dynamicLocations = useAppStore((s) => s.dynamicLocations)
  const favorites = useAppStore((s) => s.favorites)
  const toggleFavorite = useAppStore((s) => s.toggleFavorite)
  const activeQueuePasses = useAppStore((s) => s.activeQueuePasses)
  const joinQueue = useAppStore((s) => s.joinQueue)
  const leaveQueue = useAppStore((s) => s.leaveQueue)
  const reporterScore = useAppStore((s) => s.reporterScore)
  const incrementReporterScore = useAppStore((s) => s.incrementReporterScore)
  const [notifyMin, setNotifyMin] = useState(10)
  const [reportMin, setReportMin] = useState(10)

  const loc = LOCATION_BY_ID.get(locationId) ?? dynamicLocations[locationId]
  if (!loc || !live) return null

  const typical = getTypicalWaitNow(locationId, loc.category)
  const forecast = getDemoForecast(locationId, loc.category)
  const delta = live.wait_minutes - typical
  const alternates = getAlternates(locations, locationId, dynamicLocations)
  const isFavorite = !!favorites[locationId]
  const inQueue = !!activeQueuePasses[locationId]

  function handleSubmitReport() {
    submitCrowdReport(locationId, reportMin)
    incrementReporterScore()
  }

  return (
    <>
      <div className="store-panel-title">
        <button
          className={`store-panel-favorite ${isFavorite ? 'active' : ''}`}
          onClick={() => toggleFavorite(loc)}
          aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
        >
          {isFavorite ? '★' : '☆'}
        </button>
        {CATEGORY_ICONS[loc.category]} {loc.name}
      </div>
      <div className="store-panel-sub">{CATEGORY_LABELS[loc.category]}</div>

      {live.is_closed ? (
        <div className="store-panel-closed">CLOSED</div>
      ) : (
        <>
          <div className={`store-panel-wait ${live.source === 'official' ? 'verified' : ''}`}>
            {live.wait_minutes} min
            <span className="store-panel-badge">{SOURCE_BADGE[live.source]}</span>
          </div>
          <div className="store-panel-row">
            Typical for now: {typical} min ({delta >= 0 ? '+' : ''}
            {delta} min vs typical)
          </div>
          <div className="store-panel-row">
            Confidence: {Math.round(live.confidence * 100)}% · Reports last hour: {live.reports_last_hour}
          </div>
          {loc.distanceKm != null && (
            <div className="store-panel-row">📍 {loc.distanceKm} km from Square One</div>
          )}

          {alternates.length > 0 && (
            <>
              <div className="store-panel-section-title alt-title">⚡ Faster options nearby</div>
              <div className="alt-list">
                {alternates.map((a) => (
                  <button
                    key={a.loc.id}
                    className="alt-card"
                    onClick={() => onSelectAlternate?.(a.loc.id)}
                    disabled={!onSelectAlternate}
                  >
                    <span className="alt-card-icon">{CATEGORY_ICONS[a.loc.category]}</span>
                    <span className="alt-card-name">{a.loc.name}</span>
                    <span className="alt-card-wait">{a.wait} min</span>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="store-panel-section-title">Best time to go</div>
          <ForecastChart data={forecast} liveValue={live.wait_minutes} />

          <div className="store-panel-section-title">Skip the physical line</div>
          <button
            className={`store-panel-queue-btn ${inQueue ? 'active' : ''}`}
            onClick={() => {
              if (inQueue) {
                leaveVirtualQueue(locationId)
                leaveQueue(locationId)
              } else {
                joinVirtualQueue(locationId)
                joinQueue(locationId)
              }
            }}
          >
            {inQueue ? '🎫 You\'re in line — Leave' : '🎫 Join this line remotely'}
          </button>

          <div className="store-panel-section-title">Notify me when under</div>
          <div className="store-panel-stepper">
            <button onClick={() => setNotifyMin((m) => Math.max(1, m - 1))}>-</button>
            <span>{notifyMin} min</span>
            <button onClick={() => setNotifyMin((m) => m + 1)}>+</button>
            <button className="store-panel-submit" onClick={() => subscribeNotify(locationId, notifyMin)}>
              Notify me
            </button>
          </div>

          <div className="store-panel-section-title">
            I'm in this line — report wait {reporterScore > 0 && <span className="reporter-score">🏅 {reporterScore} reports</span>}
          </div>
          <div className="store-panel-stepper">
            <button onClick={() => setReportMin((m) => Math.max(0, m - 1))}>-</button>
            <span>{reportMin} min</span>
            <button onClick={() => setReportMin((m) => m + 1)}>+</button>
            <button className="store-panel-submit" onClick={handleSubmitReport}>
              Submit
            </button>
          </div>
        </>
      )}
    </>
  )
}
