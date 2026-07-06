import { useEffect } from 'react'
import { fetchLiveLocationWaits, isSupabaseConfigured } from '../lib/supabase'
import { getDemoLocationWaits, getPredictedLiveFor, tickDemoJitter } from '../lib/demoData'
import { LIVE_FETCH_INTERVAL_MS } from '../config/constants'
import { useAppStore } from '../state/store'

/** Fetches live wait data every 60s; any missing config or failed fetch silently falls back to demo mode. */
export function useDataFetcher() {
  const setLocations = useAppStore((s) => s.setLocations)
  const forceDemo = useAppStore((s) => s.forceDemo)

  useEffect(() => {
    let cancelled = false

    function refreshDynamic() {
      const { dynamicLocations, mergeLocationData } = useAppStore.getState()
      const cfgs = Object.values(dynamicLocations)
      if (cfgs.length > 0) {
        const now = new Date()
        mergeLocationData(cfgs.map((c) => getPredictedLiveFor(c, now)))
      }
    }

    async function tick() {
      if (!forceDemo && isSupabaseConfigured()) {
        const live = await fetchLiveLocationWaits()
        if (live && !cancelled) {
          setLocations(live, 'live')
          refreshDynamic()
          return
        }
      }
      tickDemoJitter()
      if (!cancelled) {
        setLocations(getDemoLocationWaits(new Date()), 'demo')
        refreshDynamic()
      }
    }

    tick()
    const id = setInterval(tick, LIVE_FETCH_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [setLocations, forceDemo])
}
