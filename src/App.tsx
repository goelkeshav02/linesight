import { useEffect } from 'react'
import { Scene } from './scene/Scene'
import { HUD } from './hud/HUD'
import { Banner } from './hud/Banner'
import { StorePanel } from './hud/StorePanel'
import { SearchView } from './hud/SearchView'
import { useDataFetcher } from './hooks/useDataFetcher'
import { useAppStore } from './state/store'
import { LOCATION_BY_ID } from './config/locations'
import { getPredictedLiveFor } from './lib/demoData'

export default function App() {
  useDataFetcher()
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)

  // Dynamic (OSM) favorites aren't part of the normal fetch loop — re-register them into
  // dynamicLocations on load so a favorited real-world store still shows a wait estimate.
  useEffect(() => {
    const { favorites, registerDynamicLocation } = useAppStore.getState()
    const now = new Date()
    for (const cfg of Object.values(favorites)) {
      if (!LOCATION_BY_ID.has(cfg.id)) {
        registerDynamicLocation(cfg, getPredictedLiveFor(cfg, now))
      }
    }
  }, [])

  if (view === 'search') {
    return <SearchView />
  }

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Scene />
      <Banner />
      <button className="back-to-search-btn" onClick={() => setView('search')}>
        ← Back to search
      </button>
      <HUD />
      <StorePanel />
    </div>
  )
}
