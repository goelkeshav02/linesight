import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { LocationConfig } from '../sim/types'
import { useAppStore } from '../state/store'
import { severityColor } from '../lib/severity'
import { QUEUE_SLOT_SPACING } from '../config/constants'
import { chairPosition } from '../sim/geometry'

const DIM_MULTIPLIER = 0.3

const STANDOFF = 2.4
const STORE_HEIGHT = 4.3
const CLOSED_COLOR = '#4a4a4a'

const _target = new THREE.Color()

interface Props {
  loc: LocationConfig
}

export function Storefront({ loc }: Props) {
  const facing = loc.queueDir[1] >= 0 ? 1 : -1
  const rotY = facing > 0 ? 0 : Math.PI
  const [x, , z] = loc.position

  const night = useAppStore((s) => s.night)
  const live = useAppStore((s) => s.locations[loc.id])
  const selectLocation = useAppStore((s) => s.selectLocation)
  const categoryFilter = useAppStore((s) => s.categoryFilter)

  const signMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const floorMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const glowColor = useRef(new THREE.Color('#888888'))
  const confidenceRef = useRef<THREE.Mesh>(null)

  const isClosed = live?.is_closed ?? false
  const waitMinutes = live?.wait_minutes ?? 0
  const source = live?.source ?? 'predicted'
  const confidence = live?.confidence ?? 0.5
  const dim = categoryFilter !== 'all' && categoryFilter !== loc.category
  const dimMul = dim ? DIM_MULTIPLIER : 1

  useFrame((_, delta) => {
    _target.set(isClosed ? CLOSED_COLOR : severityColor(waitMinutes))
    _target.multiplyScalar(dimMul)
    glowColor.current.lerp(_target, Math.min(1, delta * 1.6))
    if (signMatRef.current) {
      signMatRef.current.emissive.copy(glowColor.current)
      signMatRef.current.emissiveIntensity = (isClosed ? 0.3 : night ? 2.4 : 1.5) * dimMul
    }
    if (floorMatRef.current) {
      floorMatRef.current.color.copy(glowColor.current)
      floorMatRef.current.emissive.copy(glowColor.current)
      floorMatRef.current.emissiveIntensity = (isClosed ? 0.05 : night ? 0.7 : 0.35) * dimMul
    }
  })

  const reach = loc.maxQueueSlots * QUEUE_SLOT_SPACING
  const markingCenter = STANDOFF + reach / 2
  const sourceEmoji = source === 'official' ? '✓' : source === 'crowd' ? '👥' : '📊'
  const confColor = confidence > 0.75 ? '#37d67a' : confidence > 0.5 ? '#f5a623' : '#ef4444'

  const facadeColor = useMemo(() => new THREE.Color(loc.storeColor).multiplyScalar(dimMul), [loc.storeColor, dimMul])
  const awningColor = useMemo(() => new THREE.Color(loc.signColor).multiplyScalar(dimMul), [loc.signColor, dimMul])

  return (
    <group
      position={[x, 0, z]}
      onClick={(e) => {
        e.stopPropagation()
        selectLocation(loc.id)
      }}
    >
      {/* Facade */}
      <mesh position={[0, STORE_HEIGHT / 2, 0]} rotation={[0, rotY, 0]} castShadow receiveShadow>
        <boxGeometry args={[loc.width, STORE_HEIGHT, 0.5]} />
        <meshStandardMaterial color={facadeColor} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Glass front with warm interior glow */}
      <mesh position={[0, STORE_HEIGHT * 0.42, facing * 0.32]} rotation={[0, rotY, 0]}>
        <planeGeometry args={[loc.width * 0.86, STORE_HEIGHT * 0.62]} />
        <meshStandardMaterial
          color={isClosed ? '#1a1a1a' : '#ffe3ab'}
          emissive={isClosed ? '#000000' : '#ffb35c'}
          emissiveIntensity={isClosed ? 0 : (night ? 1.6 : 0.6) * dimMul}
          transparent
          opacity={0.55}
          roughness={0.15}
          metalness={0.4}
        />
      </mesh>

      {/* Awning */}
      <mesh
        position={[0, STORE_HEIGHT * 0.82, facing * 0.55]}
        rotation={[facing > 0 ? -0.35 : 0.35, rotY, 0]}
        castShadow
      >
        <boxGeometry args={[loc.width * 0.94, 0.08, 1.1]} />
        <meshStandardMaterial color={awningColor} roughness={0.8} />
      </mesh>

      {/* Sign halo backing (bloom picks this up) + label */}
      <mesh position={[0, STORE_HEIGHT + 0.32, facing * 0.3]} rotation={[0, rotY, 0]}>
        <planeGeometry args={[loc.width * 0.92, 0.72]} />
        <meshStandardMaterial ref={signMatRef} color="#111111" emissive="#888888" toneMapped={false} />
      </mesh>
      <Text
        position={[0, STORE_HEIGHT + 0.32, facing * 0.32 + facing * 0.01]}
        rotation={[0, rotY, 0]}
        fontSize={0.28}
        color="#ffffff"
        fillOpacity={dimMul}
        anchorX="center"
        anchorY="middle"
        maxWidth={loc.width * 0.85}
      >
        {loc.name}
      </Text>
      <Text
        position={[0, STORE_HEIGHT - 0.12, facing * 0.32 + facing * 0.01]}
        rotation={[0, rotY, 0]}
        fontSize={0.22}
        color="#ffffff"
        fillOpacity={dimMul}
        anchorX="center"
        anchorY="middle"
      >
        {isClosed ? 'CLOSED' : `${sourceEmoji} ${Math.round(waitMinutes)} min`}
      </Text>
      <mesh ref={confidenceRef} position={[loc.width * 0.36, STORE_HEIGHT - 0.12, facing * 0.34]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color={confColor} emissive={confColor} emissiveIntensity={1.2 * dimMul} toneMapped={false} />
      </mesh>

      {/* Queue zone floor marking */}
      <mesh position={[0, 0.01, facing * markingCenter]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[loc.width * 0.55, reach]} />
        <meshStandardMaterial ref={floorMatRef} color="#666666" emissive="#333333" transparent opacity={0.85} />
      </mesh>

      {/* Stanchion posts along the lane edges */}
      {[0, 0.5, 1].flatMap((f) =>
        [-1, 1].map((side) => {
          const dist = STANDOFF + f * reach
          const lateral = side * loc.width * 0.28
          return (
            <mesh key={`${f}-${side}`} position={[lateral, 0.5, facing * dist]} castShadow>
              <cylinderGeometry args={[0.05, 0.06, 1, 8]} />
              <meshStandardMaterial color="#3a3a3a" metalness={0.8} roughness={0.3} />
            </mesh>
          )
        })
      )}

      {/* Seated waiting area */}
      {loc.hasSeating &&
        Array.from({ length: loc.chairCount }, (_, i) => {
          const p = chairPosition(loc, i)
          return (
            <group key={i} position={[p.x - x, 0, p.z - z]} rotation={[0, rotY, 0]}>
              <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.42, 0.06, 0.42]} />
                <meshStandardMaterial color="#2c2f36" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.5, -0.18]} castShadow>
                <boxGeometry args={[0.42, 0.5, 0.06]} />
                <meshStandardMaterial color="#2c2f36" roughness={0.6} />
              </mesh>
            </group>
          )
        })}
    </group>
  )
}
