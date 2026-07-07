import { useEffect, useMemo, useRef, useState } from 'react'
import { LOCATIONS } from '../config/locations'
import { LocationConfig, CategoryFilter } from '../sim/types'
import { FetchedPlace, searchPlaces } from '../lib/places'
import { SearchCenter, useAppStore } from '../state/store'

const OSM_SEARCH_MIN_CHARS = 3
const OSM_SEARCH_DEBOUNCE_MS = 450

export interface UseStoreSearchOptions {
  searchCenter: SearchCenter
  categoryFilter: CategoryFilter
  /** Only surface the static Square One list when the search center is actually near that venue. */
  venueInRange: boolean
}

/**
 * Shared search logic behind both the main search view and the Errand Planner's "add a stop"
 * flow: filters the static Square One list by name/category, and debounces a live OSM query for
 * real-world places near `searchCenter`.
 */
export function useStoreSearch({ searchCenter, categoryFilter, venueInRange }: UseStoreSearchOptions) {
  const locations = useAppStore((s) => s.locations)
  const [query, setQuery] = useState('')
  const [fetchedPlaces, setFetchedPlaces] = useState<FetchedPlace[]>([])
  const [searching, setSearching] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const q = query.trim()
    abortRef.current?.abort()
    if (q.length < OSM_SEARCH_MIN_CHARS) {
      setFetchedPlaces([])
      setSearching(false)
      return
    }
    setSearching(true)
    const controller = new AbortController()
    abortRef.current = controller
    const timer = setTimeout(async () => {
      const places = await searchPlaces(q, searchCenter, controller.signal)
      if (!controller.signal.aborted) {
        setFetchedPlaces(places)
        setSearching(false)
      }
    }, OSM_SEARCH_DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, searchCenter])

  // Square One's 10 stores are one physical venue — only surface them as a "featured" set
  // when the search center is actually near that venue, not for every GTA search.
  const staticResults = useMemo<LocationConfig[]>(() => {
    if (!venueInRange) return []
    const q = query.trim().toLowerCase()
    return LOCATIONS.filter((loc) => {
      if (categoryFilter !== 'all' && loc.category !== categoryFilter) return false
      if (q && !loc.name.toLowerCase().includes(q)) return false
      return true
    }).sort((a, b) => {
      const waitA = locations[a.id]
      const waitB = locations[b.id]
      const closedA = waitA?.is_closed ?? false
      const closedB = waitB?.is_closed ?? false
      if (closedA !== closedB) return closedA ? 1 : -1
      return (waitA?.wait_minutes ?? 999) - (waitB?.wait_minutes ?? 999)
    })
  }, [query, categoryFilter, locations, venueInRange])

  return { query, setQuery, staticResults, fetchedPlaces, searching, OSM_SEARCH_MIN_CHARS }
}
