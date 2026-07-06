import { Vector3 } from 'three'
import { LocationConfig } from './types'
import { QUEUE_SLOT_SPACING } from '../config/constants'

const STANDOFF = 2.4 // distance from storefront face to first queue slot

/** Position of the storefront-facing normal as a Vector3 (y=0). */
export function facingVector(loc: LocationConfig): Vector3 {
  return new Vector3(loc.queueDir[0], 0, loc.queueDir[1])
}

/** World position of the Nth person waiting in the standing queue (0 = front of line). */
export function queueSlotPosition(loc: LocationConfig, slotIndex: number, laneOffset = 0): Vector3 {
  const dir = facingVector(loc)
  const side = new Vector3(-dir.z, 0, dir.x) // perpendicular, for lane jitter
  const dist = STANDOFF + slotIndex * QUEUE_SLOT_SPACING
  return new Vector3(loc.position[0], 0, loc.position[2])
    .addScaledVector(dir, dist)
    .addScaledVector(side, laneOffset)
}

const SEATING_SIDE_SHIFT = 3.2

/** World position of a seated chair, offset to one side of the store so it never overlaps the standing line. */
export function chairPosition(loc: LocationConfig, chairIndex: number): Vector3 {
  const dir = facingVector(loc)
  const side = new Vector3(-dir.z, 0, dir.x)
  const perRow = 4
  const row = Math.floor(chairIndex / perRow)
  const col = chairIndex % perRow
  const rowDist = STANDOFF + 0.8 + row * 1.3
  const lateral = SEATING_SIDE_SHIFT + col * 1.1
  return new Vector3(loc.position[0], 0, loc.position[2])
    .addScaledVector(dir, rowDist)
    .addScaledVector(side, lateral)
}

/** A point just inside the concourse where new arrivals spawn before walking to the back of the line. */
export function spawnPoint(loc: LocationConfig): Vector3 {
  const dir = facingVector(loc)
  const side = new Vector3(-dir.z, 0, dir.x)
  const jitter = (Math.random() - 0.5) * loc.width * 0.8
  return new Vector3(loc.position[0], 0, loc.position[2]).addScaledVector(dir, 9).addScaledVector(side, jitter)
}

/** Camera position + look-at target that frames a storefront and its queue for the click-to-fly-to. */
export function frameStorefront(loc: LocationConfig): { camPos: Vector3; target: Vector3 } {
  const dir = facingVector(loc)
  const base = new Vector3(loc.position[0], 0, loc.position[2])
  const target = base.clone().addScaledVector(dir, 5)
  target.y = 2.3
  const camPos = base.clone().addScaledVector(dir, 16)
  camPos.y = 5.8
  return { camPos, target }
}
