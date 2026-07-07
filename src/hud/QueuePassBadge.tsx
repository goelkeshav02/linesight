import { useState } from 'react'
import { useAppStore } from '../state/store'
import { LOCATION_BY_ID } from '../config/locations'
import { leaveVirtualQueue } from '../lib/supabase'

/** Small persistent header badge listing the user's active virtual queue passes, if any. */
export function QueuePassBadge() {
  const activeQueuePasses = useAppStore((s) => s.activeQueuePasses)
  const dynamicLocations = useAppStore((s) => s.dynamicLocations)
  const locations = useAppStore((s) => s.locations)
  const leaveQueue = useAppStore((s) => s.leaveQueue)
  const selectLocation = useAppStore((s) => s.selectLocation)
  const [open, setOpen] = useState(false)

  const passes = Object.values(activeQueuePasses)
  if (passes.length === 0) return null

  return (
    <div className="queue-pass-badge">
      <button className="queue-pass-btn" onClick={() => setOpen((o) => !o)}>
        🎫 {passes.length}
      </button>
      {open && (
        <>
          <div className="area-picker-backdrop" onClick={() => setOpen(false)} />
          <div className="queue-pass-menu">
            {passes.map((pass) => {
              const loc = LOCATION_BY_ID.get(pass.locationId) ?? dynamicLocations[pass.locationId]
              const live = locations[pass.locationId]
              return (
                <div key={pass.locationId} className="queue-pass-item">
                  <button
                    className="queue-pass-item-name"
                    onClick={() => {
                      selectLocation(pass.locationId)
                      setOpen(false)
                    }}
                  >
                    {loc?.name ?? pass.locationId}
                    <span className="queue-pass-item-wait">{live ? `${live.wait_minutes} min` : '—'}</span>
                  </button>
                  <button
                    className="queue-pass-item-leave"
                    onClick={() => {
                      leaveVirtualQueue(pass.locationId)
                      leaveQueue(pass.locationId)
                    }}
                  >
                    Leave
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
