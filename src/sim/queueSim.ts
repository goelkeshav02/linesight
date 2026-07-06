import { Vector3 } from 'three'
import { LocationConfig, PersonType } from './types'
import { chairPosition, queueSlotPosition, spawnPoint } from './geometry'
import { PERSON_TYPE_WEIGHTS, SECONDS_PER_SIM_MINUTE } from '../config/constants'

let nextPersonId = 1

export type Phase = 'arriving' | 'idle' | 'shuffling' | 'leaving'

export interface QueuePerson {
  id: number
  type: PersonType
  colorIdx: number
  phase: Phase
  pos: Vector3
  from: Vector3
  to: Vector3
  t: number
  duration: number
}

export interface SeatState {
  occupied: boolean
  colorIdx: number
}

export interface LocationSimState {
  loc: LocationConfig
  members: QueuePerson[]
  seats: SeatState[]
  serviceAcc: number
  arrivalAcc: number
  seatAcc: number
  displayWaitMinutes: number
  seeded: boolean
}

const PERSON_TYPES = Object.keys(PERSON_TYPE_WEIGHTS) as PersonType[]
const PERSON_WEIGHT_TOTAL = PERSON_TYPES.reduce((sum, t) => sum + PERSON_TYPE_WEIGHTS[t], 0)

export function randomPersonType(): PersonType {
  let r = Math.random() * PERSON_WEIGHT_TOTAL
  for (const t of PERSON_TYPES) {
    r -= PERSON_TYPE_WEIGHTS[t]
    if (r <= 0) return t
  }
  return 'adult'
}

export function randomColorIdx(paletteLength: number): number {
  return Math.floor(Math.random() * paletteLength)
}

export function createLocationState(loc: LocationConfig, paletteLength: number): LocationSimState {
  return {
    loc,
    members: [],
    seats: Array.from({ length: loc.chairCount }, () => ({
      occupied: false,
      colorIdx: randomColorIdx(paletteLength),
    })),
    serviceAcc: 0,
    arrivalAcc: 0,
    seatAcc: 0,
    displayWaitMinutes: 0,
    seeded: false,
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function easeInCubic(t: number): number {
  return t * t * t
}

function moveTo(p: QueuePerson, target: Vector3, duration: number, phase: Phase) {
  p.from.copy(p.pos)
  p.to.copy(target)
  p.t = 0
  p.duration = duration
  p.phase = phase
}

/** Advances one person's lerp. Returns true when a 'leaving' person has finished and should be removed. */
function advance(p: QueuePerson, dt: number): boolean {
  if (p.phase === 'idle') return false
  p.t = Math.min(1, p.t + dt / p.duration)
  const eased = p.phase === 'leaving' ? easeInCubic(p.t) : easeOutCubic(p.t)
  p.pos.lerpVectors(p.from, p.to, eased)
  if (p.t >= 1) {
    if (p.phase === 'leaving') return true
    p.phase = 'idle'
  }
  return false
}

export interface QueueGeometry {
  queueSlotPosition: (loc: LocationConfig, slotIndex: number) => Vector3
  chairPosition: (loc: LocationConfig, chairIndex: number) => Vector3
  spawnPoint: (loc: LocationConfig) => Vector3
}

const DEFAULT_GEOMETRY: QueueGeometry = { queueSlotPosition, chairPosition, spawnPoint }

export interface StepParams {
  /** Frame delta already scaled by the sim-speed multiplier. */
  dt: number
  /** Wait time (minutes) driving queue pressure, already scaled by the active scenario multiplier. */
  effectiveWaitMinutes: number
  isClosed: boolean
  paletteLength: number
  /** Position functions — defaults to the full concourse layout; the single-store mini scene passes its own compact layout. */
  geometry?: QueueGeometry
}

/** Steps one location's queue: arrivals join the back, the front is served on a timer, everyone reslots after a serve. */
export function stepLocation(state: LocationSimState, params: StepParams) {
  const { loc } = state
  const { dt, effectiveWaitMinutes, isClosed, paletteLength } = params
  const geo = params.geometry ?? DEFAULT_GEOMETRY
  const { queueSlotPosition, spawnPoint } = geo

  state.displayWaitMinutes += (effectiveWaitMinutes - state.displayWaitMinutes) * Math.min(1, dt * 0.8)

  const targetLen = isClosed
    ? 0
    : clamp(Math.round(effectiveWaitMinutes / loc.minutesPerPerson), 0, loc.maxQueueSlots)

  // On the very first tick once real wait data has arrived, seed the line straight to its
  // steady-state length instead of trickling in one arrival per service interval — otherwise
  // the demo looks empty for up to a minute on load even though the HUD already shows a wait.
  if (!state.seeded && effectiveWaitMinutes > 0) {
    state.seeded = true
    for (let i = 0; i < targetLen; i++) {
      state.members.push({
        id: nextPersonId++,
        type: randomPersonType(),
        colorIdx: randomColorIdx(paletteLength),
        phase: 'idle',
        pos: queueSlotPosition(loc, i),
        from: queueSlotPosition(loc, i),
        to: queueSlotPosition(loc, i),
        t: 1,
        duration: 1,
      })
    }
    if (loc.chairCount > 0) {
      const seededSeats = clamp(Math.round((targetLen / loc.maxQueueSlots) * loc.chairCount), 0, loc.chairCount)
      for (let i = 0; i < seededSeats; i++) {
        state.seats[i].occupied = true
      }
    }
  }

  // Little's law: wait = queueLength * serviceTimePerPerson, so this interval doubles as both
  // the store's serve cadence and the arrival cadence needed to hold the queue at targetLen.
  const intervalSec = Math.max(0.35, loc.minutesPerPerson * SECONDS_PER_SIM_MINUTE)

  state.serviceAcc += dt
  state.arrivalAcc += dt

  const settledCount = state.members.filter((m) => m.phase !== 'leaving').length

  let served = false
  if (state.serviceAcc >= intervalSec && settledCount > 0) {
    state.serviceAcc -= intervalSec
    const front = state.members.find((m) => m.phase !== 'leaving')
    if (front) {
      moveTo(front, spawnPoint(loc), 1.1, 'leaving')
      served = true
    }
  }

  if (state.arrivalAcc >= intervalSec && !isClosed && settledCount < targetLen) {
    state.arrivalAcc -= intervalSec
    const slotIndex = settledCount
    const spawn = spawnPoint(loc)
    state.members.push({
      id: nextPersonId++,
      type: randomPersonType(),
      colorIdx: randomColorIdx(paletteLength),
      phase: 'arriving',
      pos: spawn.clone(),
      from: spawn.clone(),
      to: queueSlotPosition(loc, slotIndex),
      t: 0,
      duration: 0.9,
    })
  }

  const remaining: QueuePerson[] = []
  for (const m of state.members) {
    const doneLeaving = advance(m, dt)
    if (!doneLeaving) remaining.push(m)
  }
  state.members = remaining

  if (served) {
    let idx = 0
    for (const m of state.members) {
      if (m.phase === 'leaving') continue
      moveTo(m, queueSlotPosition(loc, idx), 0.6, 'shuffling')
      idx++
    }
  }

  if (loc.chairCount > 0) {
    const occupiedTarget = isClosed
      ? 0
      : clamp(Math.round((targetLen / loc.maxQueueSlots) * loc.chairCount), 0, loc.chairCount)
    const occupiedNow = state.seats.filter((s) => s.occupied).length
    state.seatAcc += dt
    if (state.seatAcc >= 1.4 && occupiedNow !== occupiedTarget) {
      state.seatAcc = 0
      if (occupiedNow < occupiedTarget) {
        const seat = state.seats.find((s) => !s.occupied)
        if (seat) {
          seat.occupied = true
          seat.colorIdx = randomColorIdx(paletteLength)
        }
      } else {
        const seat = [...state.seats].reverse().find((s) => s.occupied)
        if (seat) seat.occupied = false
      }
    }
  }
}
