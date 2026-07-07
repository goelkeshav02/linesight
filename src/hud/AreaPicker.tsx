import { useState } from 'react'
import { useAppStore } from '../state/store'
import { GTA_AREAS } from '../config/gtaAreas'
import { detectUserLocation } from '../lib/geolocation'

export function AreaPicker() {
  const searchCenter = useAppStore((s) => s.searchCenter)
  const setSearchCenter = useAppStore((s) => s.setSearchCenter)
  const [open, setOpen] = useState(false)
  const [locating, setLocating] = useState(false)

  async function useMyLocation() {
    setLocating(true)
    const result = await detectUserLocation()
    setLocating(false)
    setOpen(false)
    if (result) setSearchCenter({ ...result, detected: true })
  }

  return (
    <div className="area-picker">
      <button className="area-picker-btn" onClick={() => setOpen((o) => !o)}>
        📍 {searchCenter.detected ? `Near ${searchCenter.label}` : searchCenter.label}
        <span className="area-picker-caret">▾</span>
      </button>

      {open && (
        <>
          <div className="area-picker-backdrop" onClick={() => setOpen(false)} />
          <div className="area-picker-menu">
            <button className="area-picker-item area-picker-locate" onClick={useMyLocation} disabled={locating}>
              {locating ? 'Locating…' : '📍 Use my current location'}
            </button>
            <div className="area-picker-divider" />
            {GTA_AREAS.map((area) => (
              <button
                key={area.id}
                className="area-picker-item"
                onClick={() => {
                  setSearchCenter({ lat: area.lat, lng: area.lng, label: area.label, detected: false })
                  setOpen(false)
                }}
              >
                {area.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
