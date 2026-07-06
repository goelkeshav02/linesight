import { Vector3 } from 'three'
import { QueueGeometry } from '../../sim/queueSim'

// Compact, fixed local layout for the single-store mini scene — independent of the concourse's
// world-scale positions so a 30-slot queue doesn't need a 10-meter room to look right.
const MINI_STANDOFF = 0.9
const MINI_SPACING = 0.42
const MINI_CHAIR_ROW_LENGTH = 3
const MINI_CHAIR_SPACING = 0.5
const MINI_CHAIR_ROW_DEPTH = 0.55

export function miniQueueSlotPosition(_loc: unknown, slotIndex: number): Vector3 {
  return new Vector3(0, 0, MINI_STANDOFF + slotIndex * MINI_SPACING)
}

export function miniChairPosition(_loc: unknown, chairIndex: number): Vector3 {
  const row = Math.floor(chairIndex / MINI_CHAIR_ROW_LENGTH)
  const col = chairIndex % MINI_CHAIR_ROW_LENGTH
  const rowWidth = (MINI_CHAIR_ROW_LENGTH - 1) * MINI_CHAIR_SPACING
  return new Vector3(-1.7 - rowWidth / 2 + col * MINI_CHAIR_SPACING, 0, 0.6 + row * MINI_CHAIR_ROW_DEPTH)
}

export function miniSpawnPoint(): Vector3 {
  return new Vector3((Math.random() - 0.5) * 2.2, 0, 3.3)
}

export const MINI_QUEUE_GEOMETRY: QueueGeometry = {
  queueSlotPosition: miniQueueSlotPosition as QueueGeometry['queueSlotPosition'],
  chairPosition: miniChairPosition as QueueGeometry['chairPosition'],
  spawnPoint: miniSpawnPoint,
}
