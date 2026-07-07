# LineSight — Square One District Digital Twin

A 3D digital-twin visualization of real-time queues across 10 storefronts in the Square One
district (Mississauga, Ontario). Built with Vite + React + Three.js
(`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`).

This is the flagship demo surface for **LineSight**, a consumer app for real-time wait times at
high-pain venues (government services, clinics, LCBO, food). It shares a single Supabase backend
with a future mobile-first PWA reporter app, and models three tiers of wait data
(predicted / crowd / official) so notifications and a paid business dashboard can be layered on
later without a data-model rewrite.

## Run it

```bash
npm install
npm run dev
```

Open the printed local URL (defaults to `http://localhost:5173`) — it opens automatically.

To build for production: `npm run build` (type-checks then builds to `dist/`). `npm run preview`
serves that build locally.

No Supabase project is required to run this — with no `.env`, the app runs entirely in **DEMO
mode** with baked, time-of-day-realistic wait data (see [Fallback behavior](#fallback-behavior)).

### Connecting live data (optional)

1. Copy `.env.example` to `.env`.
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project.
3. Run the SQL in [Supabase schema](#supabase-schema) below against that project.
4. Restart `npm run dev`. The app polls `location_waits` every 60s; the HUD's LIVE/DEMO chip
   reflects which mode is actually active.

## Controls

- **Orbit / zoom** — drag / scroll on the 3D view (damped `OrbitControls`).
- **Click a storefront** — flies the camera to frame that store and opens its detail panel.
- **HUD (bottom-left)** — venue metrics + category filter chips (dim non-selected categories in
  the scene) + mode toggles:
  - ☀️/🌙 **Day/Night**
  - 🎬 **Cinematic** — slow auto-dolly down the concourse
  - **Scenario** — Normal / Rush Hour (3x arrivals) / Long Weekend (LCBO + ServiceOntario 4x,
    food 2x)
  - **Sim speed** — 1x / 10x / 60x fast-forward for queue formation/draining
  - **LIVE/DEMO** — manually force demo data even if Supabase is configured
- **Store panel (top-right, on click)** — live wait vs. typical-for-this-hour, confidence,
  reports in the last hour, source badge, a 12h "best time to go" forecast, and two stubs:
  "Notify me when under __ min" and "I'm in this line — report wait" (both log to the console;
  see [Stubs](#stubs-not-dead-ends)).

## How the queues work

Each location's `wait_minutes` (scaled by the active scenario multiplier) drives a target queue
length via Little's law (`targetLen = wait_minutes / minutesPerPerson`). A serve timer pops the
front of the line on an interval derived from `minutesPerPerson`; an arrival timer adds people to
the back on the same cadence whenever the line is short of its target — so queues visibly grow
when wait rises and drain when it falls, rather than snapping to a number. Seated waiting areas
(ServiceOntario, the clinic) track the same pressure via an occupied-chair target. Ambient
walkers wander fixed lanes down the concourse center, independent of any queue, for scene life.

People are rendered as five `InstancedMesh` groups (one low-poly "meeple" geometry per person
type — adult, adult-with-bag, kid, senior, parent-with-stroller), targeting 300–800 concurrent
instances at 60fps. All simulation constants (arrival/serve pacing, queue spacing, walker count,
bloom/fog/sun tuning) live in `src/config/constants.ts`.

## Coverage: Greater Toronto Area

LineSight covers the whole GTA, not just one venue. On load it silently tries browser
geolocation; if denied or unavailable it falls back to Square One with no error shown. The
📍 picker (top of the search view) lets you switch to any of 10 GTA areas or re-request your
location at any time — search results, distances, and the Square One-specific 10-store list +
"Explore in 3D" button (that button only ever represents Square One's actual concourse) all key
off wherever that resolves to.

## Real-store search (OpenStreetMap)

Typing 3+ characters in the search box also queries real-world places near your search center via
the free Photon (OpenStreetMap) geocoder — no API key required. Results show under "Real places
near {area}" with name, address, and distance. Opening one gives the full experience: a 3D interior
matched to the place's OSM category (restaurant → host stand, pharmacy → shelving, bank →
tellers, ...), a **predicted** wait from that category's time-of-day curve (clearly badged 📊 —
no public API provides live wait times, so tier 1 is all a brand-new place can have), the
report-wait stub that would seed its crowd tier, and faster-alternate suggestions.

The provider lives in `src/lib/places.ts` behind a small `FetchedPlace` interface — swap its
internals for Google Places (New) later without touching the UI. A search failure returns an
empty list and never breaks the page.

## 3D assets

People, furniture, and food props in both 3D views are real models from Kenney's "Mini
Characters," "Furniture Kit," and "Food Kit" packs (kenney.nl, CC0 — free for any use, no
attribution required). They live in `public/models/`.

## Live data — layered model

`.env` provides `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. Every 60s the app queries a
`location_waits` view shaped like:

```
{ location_id, location_name, category,     // govt | clinic | retail | food
  wait_minutes,                             // the BLENDED value the scene renders
  predicted_wait,                           // tier 1: model / historical baseline
  crowd_wait,                               // tier 2: crowdsourced, time-decayed (nullable)
  official_wait,                            // tier 3: business-supplied (nullable)
  source,                                   // "predicted" | "crowd" | "official"
  confidence,                               // 0-1, from report count + recency decay
  reports_last_hour, is_closed, updated_at }
```

**Blending rule** (mirrored in `src/lib/blend.ts` and in the SQL view below): **official
overrides crowd overrides predicted** — `wait_minutes` always carries the winning tier's value,
and `source` labels which tier won. Every field is parsed by name with null-guards
(`src/lib/supabase.ts`); a missing or malformed field never throws.

Per-store labels show the wait, a confidence dot, and a source badge — 📊 predicted / 👥 crowd /
✓ official (official gets a "verified" glow — the seed of the future paid business tier). A
closed location dims its storefront and drops its queue to zero.

## Fallback behavior

If `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` are empty, or a fetch fails or times out for any
reason, the app **silently** switches to DEMO mode — a small banner says so, nothing else about
the UI changes, and the scene never breaks. Demo data is baked with time-of-day-realistic curves
(morning ServiceOntario spike, lunch rush at Tim Hortons, evening LCBO surge, clinic waits
climbing through the afternoon) and gently re-randomizes every 60s so the scene still feels alive
without a backend. A manual LIVE/DEMO toggle in the HUD lets you force demo mode even with a
working Supabase connection.

All fetched data is ephemeral — fetched, rendered, and discarded each cycle. Nothing beyond the
current in-memory snapshot (and the always-in-memory demo state) persists client-side.

## Stubs, not dead ends

Two flows are stubbed for this build and log their payload to the console instead of writing to
Supabase — both wired for a one-line swap once their backing tables/push service exist:

- `subscribeNotify(locationId, thresholdMinutes)` in `src/lib/supabase.ts` — "Notify me when
  under __ min".
- `submitCrowdReport(locationId, minutes)` in `src/lib/supabase.ts` — "I'm in this line — report
  wait". This is the same call the mobile PWA reporter app will make.

## Supabase schema

Run this against a fresh Supabase project to back LIVE mode for real.

```sql
-- Static location metadata (mirrors src/config/locations.ts by id).
create table locations (
  id text primary key,
  name text not null,
  category text not null check (category in ('govt', 'clinic', 'retail', 'food')),
  lat double precision,
  lng double precision
);

-- Raw crowdsourced reports — the only table the anon key (and the future reporter PWA) may insert into.
create table wait_reports (
  id bigint generated always as identity primary key,
  location_id text not null references locations(id),
  minutes numeric not null check (minutes >= 0),
  reported_at timestamptz not null default now()
);

-- Business-supplied official waits — written by a future authenticated business-dashboard role, not the anon key.
create table official_waits (
  location_id text primary key references locations(id),
  minutes numeric not null check (minutes >= 0),
  is_closed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Blending view: official overrides crowd overrides predicted.
-- predicted_wait here is a placeholder constant per category; swap in a real historical model later.
create view location_waits as
with crowd as (
  select
    location_id,
    -- Exponential time-decay: a report from `age` hours ago counts for exp(-age/2) of a fresh one.
    sum(minutes * exp(-extract(epoch from (now() - reported_at)) / 3600.0 / 2.0))
      / nullif(sum(exp(-extract(epoch from (now() - reported_at)) / 3600.0 / 2.0)), 0) as crowd_wait,
    count(*) filter (where reported_at > now() - interval '1 hour') as reports_last_hour
  from wait_reports
  where reported_at > now() - interval '6 hours'
  group by location_id
)
select
  l.id as location_id,
  l.name as location_name,
  l.category,
  coalesce(o.minutes, c.crowd_wait, 12) as wait_minutes,
  12 as predicted_wait,
  c.crowd_wait,
  o.minutes as official_wait,
  case
    when o.minutes is not null then 'official'
    when c.crowd_wait is not null then 'crowd'
    else 'predicted'
  end as source,
  case
    when o.minutes is not null then 0.95
    when c.crowd_wait is not null then least(0.9, 0.4 + coalesce(c.reports_last_hour, 0) * 0.08)
    else 0.55
  end as confidence,
  coalesce(c.reports_last_hour, 0) as reports_last_hour,
  coalesce(o.is_closed, false) as is_closed,
  now() as updated_at
from locations l
left join crowd c on c.location_id = l.id
left join official_waits o on o.location_id = l.id;
```

### Row Level Security notes

- `locations`, `official_waits`: RLS enabled, **no** insert/update policy for the anon key —
  read-only for everyone via `location_waits`.
- `location_waits` is a plain view over the above — grant `select` on it to `anon`.
- `wait_reports`: RLS enabled with an **insert-only** policy for `anon`
  (`with check (true)`, no `select`/`update`/`delete` policy) — the app and the future reporter
  PWA can submit a report but never read raw reports back directly, only the aggregated,
  decayed view.
- `official_waits` writes are expected to come from a separate authenticated business-dashboard
  role once that ships — not the anon key used here.

A separate mobile-first PWA reporter app is planned to write into `wait_reports` using the same
anon key and the same insert-only policy — this schema is shared, not twin-specific.
