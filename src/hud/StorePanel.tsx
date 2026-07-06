import { useAppStore } from '../state/store'
import { StoreDetailContent } from './StoreDetailContent'

export function StorePanel() {
  const selectedId = useAppStore((s) => s.selectedLocationId)
  const selectLocation = useAppStore((s) => s.selectLocation)

  if (!selectedId) return null

  return (
    <div className="store-panel">
      <button className="store-panel-close" onClick={() => selectLocation(null)} aria-label="Close">
        ×
      </button>
      <StoreDetailContent locationId={selectedId} onSelectAlternate={selectLocation} />
    </div>
  )
}
