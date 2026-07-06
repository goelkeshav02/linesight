import { useAppStore } from '../state/store'
import { computeMetrics } from './metrics'
import { CATEGORY_ICONS, CATEGORY_LABELS, SIM_SPEEDS } from '../config/constants'
import { Category, CategoryFilter, Scenario } from '../sim/types'

const CATEGORIES: CategoryFilter[] = ['all', 'govt', 'clinic', 'food', 'retail']

export function HUD() {
  const locations = useAppStore((s) => s.locations)
  const totalQueued = useAppStore((s) => s.totalQueued)
  const categoryFilter = useAppStore((s) => s.categoryFilter)
  const setCategoryFilter = useAppStore((s) => s.setCategoryFilter)
  const night = useAppStore((s) => s.night)
  const toggleNight = useAppStore((s) => s.toggleNight)
  const cinematic = useAppStore((s) => s.cinematic)
  const toggleCinematic = useAppStore((s) => s.toggleCinematic)
  const scenario = useAppStore((s) => s.scenario)
  const setScenario = useAppStore((s) => s.setScenario)
  const simSpeed = useAppStore((s) => s.simSpeed)
  const setSimSpeed = useAppStore((s) => s.setSimSpeed)
  const forceDemo = useAppStore((s) => s.forceDemo)
  const toggleForceDemo = useAppStore((s) => s.toggleForceDemo)
  const dataMode = useAppStore((s) => s.dataMode)

  const metrics = computeMetrics(locations)

  return (
    <div className="hud-root">
      <div className="hud-panel">
        <div className="hud-title">LINESIGHT // SQUARE ONE DISTRICT</div>

        <div className="hud-row">
          <span>BUSYNESS</span>
          <b>{metrics.busyness}</b>
        </div>
        <div className="hud-row">
          <span>IN QUEUE NOW</span>
          <b>{totalQueued}</b>
        </div>
        <div className="hud-row">
          <span>SHORTEST</span>
          <b>{metrics.shortest ? `${metrics.shortest.name} · ${metrics.shortest.minutes}m` : '--'}</b>
        </div>
        <div className="hud-row">
          <span>LONGEST</span>
          <b>{metrics.longest ? `${metrics.longest.name} · ${metrics.longest.minutes}m` : '--'}</b>
        </div>
        <div className="hud-row">
          <span>PERSON-HRS/HR</span>
          <b>
            {metrics.personHoursPerHour} <i>modelled estimate</i>
          </b>
        </div>

        <div className="hud-chips">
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

        <div className="hud-modes">
          <button className={night ? 'mode-active' : ''} onClick={toggleNight}>
            {night ? '🌙 Night' : '☀️ Day'}
          </button>
          <button className={cinematic ? 'mode-active' : ''} onClick={toggleCinematic}>
            🎬 Cinematic
          </button>
          <select value={scenario} onChange={(e) => setScenario(e.target.value as Scenario)}>
            <option value="normal">Normal</option>
            <option value="rush">Rush Hour (3x)</option>
            <option value="longweekend">Long Weekend</option>
          </select>
          <div className="sim-speed">
            {SIM_SPEEDS.map(({ label, value }) => (
              <button key={value} className={simSpeed === value ? 'mode-active' : ''} onClick={() => setSimSpeed(value)}>
                {label}
              </button>
            ))}
          </div>
          <button className={forceDemo ? 'mode-active' : ''} onClick={toggleForceDemo}>
            {dataMode === 'live' ? '🟢 LIVE' : '⚪ DEMO'}
          </button>
        </div>
      </div>
    </div>
  )
}
