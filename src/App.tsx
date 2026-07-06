import { Scene } from './scene/Scene'
import { HUD } from './hud/HUD'
import { Banner } from './hud/Banner'
import { StorePanel } from './hud/StorePanel'
import { SearchView } from './hud/SearchView'
import { useDataFetcher } from './hooks/useDataFetcher'
import { useAppStore } from './state/store'

export default function App() {
  useDataFetcher()
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)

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
