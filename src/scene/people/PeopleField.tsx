import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LOCATIONS } from '../../config/locations'
import {
  AMBIENT_WALKER_COUNT,
  PERSON_BUDGET_TOTAL,
  PERSON_CLOTHING_PALETTE,
  PERSON_TYPE_WEIGHTS,
} from '../../config/constants'
import { PersonType } from '../../sim/types'
import { createLocationState, LocationSimState, stepLocation } from '../../sim/queueSim'
import { createWalkers, stepWalker, Walker } from '../../sim/walkers'
import { scenarioMultiplier } from '../../sim/scenario'
import { chairPosition } from '../../sim/geometry'
import { useAppStore } from '../../state/store'
import { buildPersonGeometry } from './personGeometry'

const PERSON_TYPES: PersonType[] = ['adult', 'adult_bag', 'kid', 'senior', 'parent_stroller']
const PALETTE_LEN = PERSON_CLOTHING_PALETTE.length

const _dummy = new THREE.Object3D()
const _color = new THREE.Color()
const _paletteColors = PERSON_CLOTHING_PALETTE.map((hex) => new THREE.Color(hex))

interface Instance {
  pos: THREE.Vector3
  rotY: number
  colorIdx: number
  dim: boolean
}

function capacityFor(type: PersonType): number {
  return Math.max(24, Math.ceil((PERSON_BUDGET_TOTAL + AMBIENT_WALKER_COUNT) * PERSON_TYPE_WEIGHTS[type] * 1.8))
}

export function PeopleField() {
  const meshRefs = useRef<Record<PersonType, THREE.InstancedMesh | null>>({
    adult: null,
    adult_bag: null,
    kid: null,
    senior: null,
    parent_stroller: null,
  })

  const geometries = useMemo(() => {
    const map = {} as Record<PersonType, THREE.BufferGeometry>
    for (const t of PERSON_TYPES) map[t] = buildPersonGeometry(t)
    return map
  }, [])

  const locationStates = useRef<LocationSimState[]>(LOCATIONS.map((loc) => createLocationState(loc, PALETTE_LEN)))
  const walkers = useRef<Walker[]>(createWalkers(AMBIENT_WALKER_COUNT, PALETTE_LEN))
  const buckets = useRef<Record<PersonType, Instance[]>>(
    Object.fromEntries(PERSON_TYPES.map((t) => [t, [] as Instance[]])) as Record<PersonType, Instance[]>
  )
  const metricsAcc = useRef(0)

  useFrame((_, rawDelta) => {
    const store = useAppStore.getState()
    const dt = Math.min(rawDelta, 0.1) * store.simSpeed

    for (const t of PERSON_TYPES) buckets.current[t].length = 0

    let totalInQueue = 0

    for (const state of locationStates.current) {
      const live = store.locations[state.loc.id]
      const waitMinutes = live?.wait_minutes ?? 0
      const isClosed = live?.is_closed ?? false
      const mult = scenarioMultiplier(state.loc.category, store.scenario)

      stepLocation(state, {
        dt,
        effectiveWaitMinutes: waitMinutes * mult,
        isClosed,
        paletteLength: PALETTE_LEN,
      })

      const dim = store.categoryFilter !== 'all' && store.categoryFilter !== state.loc.category
      const faceDx = -state.loc.queueDir[0]
      const faceDz = -state.loc.queueDir[1]
      const rotY = Math.atan2(faceDx, faceDz)

      for (const m of state.members) {
        buckets.current[m.type].push({ pos: m.pos, rotY, colorIdx: m.colorIdx, dim })
      }
      totalInQueue += state.members.length

      state.seats.forEach((seat, i) => {
        if (!seat.occupied) return
        buckets.current.adult.push({ pos: chairPosition(state.loc, i), rotY, colorIdx: seat.colorIdx, dim })
        totalInQueue += 1
      })
    }

    for (const w of walkers.current) {
      const rotY = stepWalker(w, dt)
      buckets.current[w.type].push({ pos: w.pos, rotY, colorIdx: w.colorIdx, dim: false })
    }

    for (const t of PERSON_TYPES) {
      const mesh = meshRefs.current[t]
      if (!mesh) continue
      const list = buckets.current[t]
      const n = Math.min(list.length, capacityFor(t))
      for (let i = 0; i < n; i++) {
        const item = list[i]
        _dummy.position.copy(item.pos)
        _dummy.rotation.set(0, item.rotY, 0)
        _dummy.updateMatrix()
        mesh.setMatrixAt(i, _dummy.matrix)
        _color.copy(_paletteColors[item.colorIdx] ?? _paletteColors[0])
        if (item.dim) _color.multiplyScalar(0.35)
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
    <>
      {PERSON_TYPES.map((t) => (
        <instancedMesh
          key={t}
          ref={(el) => {
            meshRefs.current[t] = el
          }}
          args={[geometries[t], undefined, capacityFor(t)]}
          castShadow
          receiveShadow
          frustumCulled={false}
        >
          <meshStandardMaterial roughness={0.75} metalness={0.05} />
        </instancedMesh>
      ))}
    </>
  )
}
