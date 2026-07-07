import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LOCATIONS } from '../../config/locations'
import { AMBIENT_WALKER_COUNT, PERSON_BUDGET_TOTAL, PERSON_CLOTHING_PALETTE } from '../../config/constants'
import { PersonType } from '../../sim/types'
import { createLocationState, LocationSimState, stepLocation } from '../../sim/queueSim'
import { createWalkers, stepWalker, Walker } from '../../sim/walkers'
import { scenarioMultiplier } from '../../sim/scenario'
import { chairPosition } from '../../sim/geometry'
import { useAppStore } from '../../state/store'
import { severityColor } from '../../lib/severity'

// Abstract "presence marker" crowd instead of literal humanoid figures — a queue-ticket product
// showing tiny cartoon people reads as a toy no matter how well-lit; a soft capsule colored by
// the same green/amber/red severity language used everywhere else reads as data, not a diorama.
const MARKER_RADIUS = 0.17
const MARKER_LENGTH = 0.95
const AMBIENT_COLOR = '#7fa8a0'
const CLOSED_COLOR = '#8a8f9a'
const BOB_AMPLITUDE = 0.035
const BOB_SPEED = 1.6

const SCALE_BY_TYPE: Record<PersonType, number> = {
  kid: 0.62,
  senior: 0.93,
  adult: 1,
  adult_bag: 1,
  parent_stroller: 1,
}

const PALETTE_LEN = PERSON_CLOTHING_PALETTE.length
const CAPACITY = PERSON_BUDGET_TOTAL + AMBIENT_WALKER_COUNT + 40

const _dummy = new THREE.Object3D()
const _color = new THREE.Color()
const _dimColor = new THREE.Color('#5a5a5a')
const _ambientColor = new THREE.Color(AMBIENT_COLOR)

interface Instance {
  pos: THREE.Vector3
  scale: number
  color: THREE.Color
  dim: boolean
  phase: number
}

function buildMarkerGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CapsuleGeometry(MARKER_RADIUS, MARKER_LENGTH, 4, 10)
  geom.translate(0, MARKER_LENGTH / 2 + MARKER_RADIUS, 0)
  return geom
}

export function PeopleField() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null)
  const geometry = useMemo(buildMarkerGeometry, [])

  const locationStates = useRef<LocationSimState[]>(LOCATIONS.map((loc) => createLocationState(loc, PALETTE_LEN)))
  const walkers = useRef<Walker[]>(createWalkers(AMBIENT_WALKER_COUNT, PALETTE_LEN))
  const instances = useRef<Instance[]>([])
  const metricsAcc = useRef(0)

  useFrame((state, rawDelta) => {
    const store = useAppStore.getState()
    const dt = Math.min(rawDelta, 0.1) * store.simSpeed
    const t = state.clock.elapsedTime

    instances.current.length = 0
    let totalInQueue = 0

    for (const locState of locationStates.current) {
      const live = store.locations[locState.loc.id]
      const waitMinutes = live?.wait_minutes ?? 0
      const isClosed = live?.is_closed ?? false
      const mult = scenarioMultiplier(locState.loc.category, store.scenario)

      stepLocation(locState, {
        dt,
        effectiveWaitMinutes: waitMinutes * mult,
        isClosed,
        paletteLength: PALETTE_LEN,
      })

      const dim = store.categoryFilter !== 'all' && store.categoryFilter !== locState.loc.category
      const color = new THREE.Color(isClosed ? CLOSED_COLOR : severityColor(waitMinutes))

      for (const m of locState.members) {
        instances.current.push({ pos: m.pos, scale: SCALE_BY_TYPE[m.type], color, dim, phase: m.id })
      }
      totalInQueue += locState.members.length

      locState.seats.forEach((seat, i) => {
        if (!seat.occupied) return
        instances.current.push({
          pos: chairPosition(locState.loc, i),
          scale: 1,
          color,
          dim,
          phase: i * 3.1 + locState.loc.id.length,
        })
        totalInQueue += 1
      })
    }

    for (const w of walkers.current) {
      stepWalker(w, dt)
      instances.current.push({ pos: w.pos, scale: SCALE_BY_TYPE[w.type], color: _ambientColor, dim: false, phase: w.id })
    }

    const mesh = meshRef.current
    if (mesh) {
      const n = Math.min(instances.current.length, CAPACITY)
      for (let i = 0; i < n; i++) {
        const item = instances.current[i]
        _dummy.position.copy(item.pos)
        _dummy.position.y += Math.sin(t * BOB_SPEED + item.phase) * BOB_AMPLITUDE
        _dummy.rotation.set(0, 0, 0)
        _dummy.scale.setScalar(item.scale)
        _dummy.updateMatrix()
        mesh.setMatrixAt(i, _dummy.matrix)
        _color.copy(item.dim ? _dimColor : item.color)
        mesh.setColorAt(i, _color)
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    metricsAcc.current += rawDelta
    if (metricsAcc.current >= 0.5) {
      metricsAcc.current = 0
      store.setTotalQueued(totalInQueue)
    }
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, CAPACITY]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial color="#ffffff" roughness={0.5} metalness={0.1} />
    </instancedMesh>
  )
}
