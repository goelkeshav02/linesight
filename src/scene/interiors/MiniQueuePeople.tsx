import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LocationConfig, PersonType } from '../../sim/types'
import { createLocationState, LocationSimState, stepLocation } from '../../sim/queueSim'
import { PERSON_CLOTHING_PALETTE } from '../../config/constants'
import { useAppStore } from '../../state/store'
import { severityColor } from '../../lib/severity'
import { MINI_QUEUE_GEOMETRY, miniChairPosition } from './miniGeometry'

const MARKER_RADIUS = 0.15
const MARKER_LENGTH = 0.75
const CLOSED_COLOR = '#8a8f9a'
const BOB_AMPLITUDE = 0.03
const BOB_SPEED = 1.6

const PALETTE_LEN = PERSON_CLOTHING_PALETTE.length
const MINI_CAPACITY = 18

const SCALE_BY_TYPE: Record<PersonType, number> = {
  kid: 0.62,
  senior: 0.93,
  adult: 1,
  adult_bag: 1,
  parent_stroller: 1,
}

const _dummy = new THREE.Object3D()
const _color = new THREE.Color()

interface MiniInstance {
  pos: THREE.Vector3
  scale: number
  phase: number
}

interface Props {
  loc: LocationConfig
  onCount?: (n: number) => void
}

function buildMarkerGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CapsuleGeometry(MARKER_RADIUS, MARKER_LENGTH, 4, 10)
  geom.translate(0, MARKER_LENGTH / 2 + MARKER_RADIUS, 0)
  return geom
}

export function MiniQueuePeople({ loc, onCount }: Props) {
  const geometry = useMemo(buildMarkerGeometry, [])
  const meshRef = useRef<THREE.InstancedMesh | null>(null)
  const state = useRef<LocationSimState>(createLocationState(loc, PALETTE_LEN))
  const instances = useRef<MiniInstance[]>([])
  const metricsAcc = useRef(0)

  useFrame((frame, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1)
    const live = useAppStore.getState().locations[loc.id]
    const t = frame.clock.elapsedTime

    stepLocation(state.current, {
      dt,
      effectiveWaitMinutes: live?.wait_minutes ?? 0,
      isClosed: live?.is_closed ?? false,
      paletteLength: PALETTE_LEN,
      geometry: MINI_QUEUE_GEOMETRY,
    })

    instances.current.length = 0
    const markerColor = new THREE.Color(live?.is_closed ? CLOSED_COLOR : severityColor(live?.wait_minutes ?? 0))

    for (const m of state.current.members) {
      instances.current.push({ pos: m.pos, scale: SCALE_BY_TYPE[m.type], phase: m.id })
    }
    state.current.seats.forEach((seat, i) => {
      if (!seat.occupied) return
      instances.current.push({ pos: miniChairPosition(loc, i), scale: 1, phase: i * 3.1 })
    })

    const mesh = meshRef.current
    if (mesh) {
      const n = Math.min(instances.current.length, MINI_CAPACITY)
      for (let i = 0; i < n; i++) {
        const item = instances.current[i]
        _dummy.position.copy(item.pos)
        _dummy.position.y += Math.sin(t * BOB_SPEED + item.phase) * BOB_AMPLITUDE
        _dummy.rotation.set(0, 0, 0)
        _dummy.scale.setScalar(item.scale)
        _dummy.updateMatrix()
        mesh.setMatrixAt(i, _dummy.matrix)
        _color.copy(markerColor)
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
    <instancedMesh ref={meshRef} args={[geometry, undefined, MINI_CAPACITY]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial color="#ffffff" roughness={0.5} metalness={0.1} />
    </instancedMesh>
  )
}
