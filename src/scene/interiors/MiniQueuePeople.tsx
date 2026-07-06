import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LocationConfig, PersonType } from '../../sim/types'
import { createLocationState, LocationSimState, stepLocation } from '../../sim/queueSim'
import { PERSON_CLOTHING_PALETTE } from '../../config/constants'
import { useAppStore } from '../../state/store'
import { buildPersonGeometry } from '../people/personGeometry'
import { MINI_QUEUE_GEOMETRY, miniChairPosition } from './miniGeometry'

const PERSON_TYPES: PersonType[] = ['adult', 'adult_bag', 'kid', 'senior', 'parent_stroller']
const PALETTE_LEN = PERSON_CLOTHING_PALETTE.length
const MINI_CAPACITY = 18

const _dummy = new THREE.Object3D()
const _color = new THREE.Color()
const _paletteColors = PERSON_CLOTHING_PALETTE.map((hex) => new THREE.Color(hex))

interface MiniInstance {
  pos: THREE.Vector3
  rotY: number
  colorIdx: number
}

interface Props {
  loc: LocationConfig
  onCount?: (n: number) => void
}

export function MiniQueuePeople({ loc, onCount }: Props) {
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

  const state = useRef<LocationSimState>(createLocationState(loc, PALETTE_LEN))
  const buckets = useRef<Record<PersonType, MiniInstance[]>>(
    Object.fromEntries(PERSON_TYPES.map((t) => [t, [] as MiniInstance[]])) as Record<PersonType, MiniInstance[]>
  )
  const metricsAcc = useRef(0)

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1)
    const live = useAppStore.getState().locations[loc.id]

    stepLocation(state.current, {
      dt,
      effectiveWaitMinutes: live?.wait_minutes ?? 0,
      isClosed: live?.is_closed ?? false,
      paletteLength: PALETTE_LEN,
      geometry: MINI_QUEUE_GEOMETRY,
    })

    for (const t of PERSON_TYPES) buckets.current[t].length = 0

    for (const m of state.current.members) {
      buckets.current[m.type].push({ pos: m.pos, rotY: Math.PI, colorIdx: m.colorIdx })
    }
    state.current.seats.forEach((seat, i) => {
      if (!seat.occupied) return
      const p = miniChairPosition(loc, i)
      buckets.current.adult.push({ pos: p, rotY: 0, colorIdx: seat.colorIdx })
    })

    for (const t of PERSON_TYPES) {
      const mesh = meshRefs.current[t]
      if (!mesh) continue
      const list = buckets.current[t]
      const n = Math.min(list.length, MINI_CAPACITY)
      for (let i = 0; i < n; i++) {
        const item = list[i]
        _dummy.position.copy(item.pos)
        _dummy.rotation.set(0, item.rotY, 0)
        _dummy.updateMatrix()
        mesh.setMatrixAt(i, _dummy.matrix)
        _color.copy(_paletteColors[item.colorIdx] ?? _paletteColors[0])
        mesh.setColorAt(i, _color)
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    metricsAcc.current += rawDelta
    if (metricsAcc.current >= 0.4) {
      metricsAcc.current = 0
      const total = state.current.members.length + state.current.seats.filter((s) => s.occupied).length
      onCount?.(total)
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
          args={[geometries[t], undefined, MINI_CAPACITY]}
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
