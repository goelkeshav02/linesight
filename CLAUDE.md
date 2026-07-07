# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server on port 5173 (auto-opens browser)
- `npm run build` — type-check (`tsc -b`) then production build; run this to verify changes compile
- `npm run preview` — serve the production build

There is no test suite or linter. Verification is done by driving the app in a browser (Playwright works well; wait for `load`, not `networkidle` — the 3D canvas keeps connections alive).

## What this is

LineSight: a queue-wait-time app covering the Greater Toronto Area. Two views live in one page, switched by `view` in the zustand store (`src/state/store.ts`, rendered in `App.tsx`):

1. **Search view** (default) — searchable store list with wait times and faster-alternate suggestions; opening a store shows a per-store 3D mini scene in a modal.
2. **3D concourse view** — full digital-twin of one physical venue (Square One, Mississauga): instanced crowds, storefronts, cinematic camera, day/night, rush-hour/long-weekend scenarios, sim speed.

### Search center and the Square One venue gate

`searchCenter` in the store (lat/lng/label) drives both OSM search bias and distance display — resolved from browser geolocation on `SearchView` mount, falling back silently to the Square One default, always overridable via `AreaPicker`/`config/gtaAreas.ts`. The 10 hardcoded Square One stores and the "Explore in 3D" button only appear when `searchCenter` is within `VENUE_PROXIMITY_KM` (constants.ts) of the real venue coordinates — they're one physical location's data, not GTA-wide, so they're gated rather than always shown.

## Architecture

### Data flow and the three-tier model

`useDataFetcher` polls every 60s: Supabase `location_waits` view if `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` are set (`.env`, optional), otherwise a demo generator (`lib/demoData.ts`) with time-of-day gaussian curves per location. **Any fetch failure silently falls back to demo mode — a network error must never break the scene.** Wait data has three tiers blended as official > crowd > predicted (`lib/blend.ts`; the SQL view in README.md mirrors this rule). `submitCrowdReport`/`subscribeNotify` in `lib/supabase.ts` are intentional stubs that log to console.

### Static vs dynamic locations — check both maps

Ten hardcoded stores live in `config/locations.ts` (`LOCATION_BY_ID`). Real-world places fetched at runtime from OpenStreetMap/Photon (`lib/places.ts`) are registered into `dynamicLocations` in the store. **Any location lookup must check both**: `LOCATION_BY_ID.get(id) ?? dynamicLocations[id]`. Related invariant: `setLocations` merges rather than replaces the live-data map so the 60s refresh doesn't wipe dynamic places; their predicted waits are re-generated each tick in `useDataFetcher`.

### Persisted user state — the one exception to "ephemeral"

`locations`/`dynamicLocations` are intentionally never persisted (re-fetched every 60s — see below). `favorites`, `errandList`, `activeQueuePasses`, and `reporterScore` are the deliberate exception: they're *user* state, not fetched venue data, and are persisted to `localStorage` via `zustand/middleware`'s `persist` wrapper around the store, `partialize`d to exactly those four fields. `favorites` stores full `LocationConfig` snapshots (not just ids) because a favorited dynamic (OSM) store lives only in `dynamicLocations`, which is empty on reload — `App.tsx` re-registers any persisted dynamic favorites on mount via the existing `registerDynamicLocation` action. If you add new persisted fields, add them to the `partialize` list explicitly — anything not listed there resets on reload by design.

### Errand Chain Planner

`sim/routePlanner.ts`'s `planRoute` orders a short list of stops (brute-force ≤7 stops, greedy nearest-neighbor above) to minimize travel time between them via `haversineKm` (`lib/places.ts`) and `AVG_TRAVEL_SPEED_KMH` (constants.ts) — wait time at each stop is order-invariant so it only affects the displayed cumulative time, not which order is chosen. Static Square One stores have no individual `lat`/`lng` (they're one venue) — `coordOf()` falls back to `VENUE_LAT`/`VENUE_LNG` for any `LocationConfig` missing coordinates, so mixing Square One stores and real GTA search results in one errand list needs no special-casing.

### Reporter score is a contribution counter, not a trust score

`reporterScore` increments locally on every crowd report submit — it's honest about being a simple counter, not weighted by accuracy. A real trust/accuracy score needs the `wait_reports` table (schemed in README.md) to exist and a job comparing each report against the eventual consensus/official wait over time — that's backend work, not yet built. Don't imply more sophistication than exists if you touch this.

### AR wait-overlay — feasibility notes, not implemented

Not built. Before starting: `navigator.xr`/WebXR support is inconsistent on iOS Safari — true plane-tracking AR may need a native wrapper or `<model-viewer>`'s AR Quick Look instead of WebXR, which today only reliably works on Android Chrome. A pragmatic v1 that sidesteps this entirely: a "lite AR" mode using plain camera video + CSS-positioned severity labels computed from GPS + compass bearing/distance math (no plane detection, no WebXR) — reuses `severityColor()` and the marker visual language from `PeopleField.tsx`, works on far more devices. Prototype that first.

### Queue simulation

`sim/queueSim.ts`: each location's `wait_minutes` (× scenario multiplier from `sim/scenario.ts`) sets a target queue length via Little's law (`wait / minutesPerPerson`); serve and arrival timers on the same cadence make queues visibly grow/drain rather than snap. Queues seed straight to steady-state on the first tick with data so the scene isn't empty on load. Sim speed multiplies frame delta. All tunables (spacing, walker counts, thresholds, bloom, etc.) live in `config/constants.ts`.

### Two 3D renderers

- `scene/` — the concourse. People are six `InstancedMesh` groups, one per real character model variant (see below); per-frame sim + matrix writes happen in `PeopleField`'s `useFrame`, reading store state via `useAppStore.getState()` (not hooks) to avoid re-renders.
- `scene/interiors/` — the per-store mini scene in the detail modal. Interior archetype (food counter, bank tellers, NOW SERVING board, etc.) is chosen by `loc.interiorKind` (set for OSM places from tag mapping) falling back to an id-based map in `StoreInterior.tsx`.

### 3D assets: real CC0 models, not primitives

People and furniture are real GLB models (Kenney "Mini Characters" / "Furniture Kit" / "Food Kit", CC0, no attribution required) under `public/models/`, not hand-built `BoxGeometry`/`CapsuleGeometry` — a from-scratch procedural crowd reads as "kiddish" no matter how much lighting polish you add; real assets were a deliberate product decision (see memory: `linesight-3d-realism-upgrade`). Two things about them are easy to get wrong:

- **Scale**: Kenney characters are authored ~0.67 units tall; `CHARACTER_BASE_SCALE` (constants.ts, currently 2.0) corrects this back to the ~1.3–1.4 unit height the concourse architecture assumes. Furniture pieces each need their own per-model scale constant (`CHAIR_SCALE`, `TABLE_SCALE`, etc. in `StoreInterior.tsx`) — check bbox with `npx @gltf-transform/cli inspect <file>.glb` before guessing.
- **Pivot**: Kenney furniture/food models pivot from a bbox corner (grid-snapping convention), not the center. `loadCharacterGeometry.ts`'s `extractCharacterGeometry` (used by both people and `GltfProp`) recenters X/Z automatically — don't reintroduce raw ungeometry-corrected loads.
- Some GLB files reference an **external texture** (`Textures/colormap.png` alongside the model) despite being single-file GLB — if you add a new Kenney model and see `THREE.GLTFLoader: Couldn't load texture`, copy that pack's `Textures/` folder alongside it in `public/models/`.
- `PeopleField`/`MiniQueuePeople` map behavioral `PersonType` (kid/senior/adult/...) to a render-time mesh variant + scale via `colorIdx % 6` and `SCALE_BY_TYPE` — the simulation layer (`sim/queueSim.ts`, `sim/walkers.ts`) is untouched by any of this, it still only knows about `PersonType`.
- Both people renderers and `GltfProp.tsx` (single furniture/food props) wrap GLTF loading in React `Suspense` — `useGLTF` suspends while fetching.

When merging three.js primitive/GLTF geometries, normalize to non-indexed first (`geometry.toNonIndexed()`) — `mergeGeometries` fails on mixed indexed/non-indexed inputs.

### UI system

`src/hud/hud.css` holds the whole "take-a-number" design system as CSS custom properties on `:root` (porcelain background, paper cards, teal accent, mono numbers). Store cards are styled as queue tickets. Severity: green < 10 min, amber ≤ 25, red above (`lib/severity.ts`). Both the search modal and the 3D view's floating panel share `StoreDetailContent`; alternates (suggested when wait ≥ 15 min, `hud/alternates.ts`) prefer same-category options.
