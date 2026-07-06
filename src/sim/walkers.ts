import { Vector3 } from 'three'
import { PersonType } from './types'
import { CONCOURSE_LENGTH, PERSON_WALK_SPEED } from '../config/constants'
import { randomColorIdx, randomPersonType } from './queueSim'

export interface Walker {
  id: number
  type: PersonType
  colorIdx: number
  pos: Vector3
  a: Vector3
  b: Vector3
  t: number
  dir: 1 | -1
  speed: number
}

let nextWalkerId = 1

// Fixed lateral lanes down the concourse centerline, kept clear of the queue zones that
// recede from each row of storefronts (rows sit at z = +/-8, see config/locations.ts).
const LANES_Z = [-3.4, -2.1, -0.7, 0.7, 2.1, 3.4]

export function createWalkers(count: number, paletteLength: number): Walker[] {
  return Array.from({ length: count }, () => {
    const z = LANES_Z[Math.floor(Math.random() * LANES_Z.length)]
    const span = CONCOURSE_LENGTH * (0.35 + Math.random() * 0.55)
    const centerX = (Math.random() - 0.5) * (CONCOURSE_LENGTH - span)
    const a = new Vector3(centerX - span / 2, 0, z)
    const b = new Vector3(centerX + span / 2, 0, z)
    const t = Math.random()
    return {
      id: nextWalkerId++,
      type: randomPersonType(),
      colorIdx: randomColorIdx(paletteLength),
      pos: a.clone().lerp(b, t),
      a,
      b,
      t,
      dir: Math.random() > 0.5 ? 1 : -1,
      speed: PERSON_WALK_SPEED * (0.55 + Math.random() * 0.5),
    }
  })
}

/** Advances a walker along its fixed segment, ping-ponging at each end, and returns its facing angle (radians). */
export function stepWalker(w: Walker, dt: number): number {
  const segLen = Math.max(0.001, w.a.distanceTo(w.b))
  w.t += (w.speed * dt * w.dir) / segLen
  if (w.t >= 1) {
    w.t = 1
    w.dir = -1
  } else if (w.t <= 0) {
    w.t = 0
    w.dir = 1
  }
  w.pos.lerpVectors(w.a, w.b, w.t)

  const dx = (w.b.x - w.a.x) * w.dir
  const dz = (w.b.z - w.a.z) * w.dir
  return Math.atan2(dx, dz)
}
