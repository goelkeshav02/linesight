import { Suspense, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { LocationConfig } from '../../sim/types'
import { useAppStore } from '../../state/store'
import { severityColor } from '../../lib/severity'
import { StoreInterior } from './StoreInterior'
import { MiniQueuePeople } from './MiniQueuePeople'
import { QUEUE_SLOT_SPACING } from '../../config/constants'

const CLOSED_COLOR = '#4a4a4a'
const MINI_MAX_SLOTS = 12

function QueueZoneFloor({ loc }: { loc: LocationConfig }) {
  const live = useAppStore((s) => s.locations[loc.id])
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const color = useRef(new THREE.Color('#888888'))

  useFrame((_, delta) => {
    const target = live?.is_closed ? CLOSED_COLOR : severityColor(live?.wait_minutes ?? 0)
    color.current.lerp(new THREE.Color(target), Math.min(1, delta * 2))
    if (matRef.current) {
      matRef.current.color.copy(color.current)
      matRef.current.emissive.copy(color.current)
      matRef.current.emissiveIntensity = live?.is_closed ? 0.05 : 0.22
    }
  })

  const reach = MINI_MAX_SLOTS * QUEUE_SLOT_SPACING * 0.7
  return (
    <mesh position={[0, 0.01, 0.9 + reach / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1.6, reach]} />
      <meshStandardMaterial ref={matRef} color="#666666" emissive="#333333" transparent opacity={0.85} />
    </mesh>
  )
}

function MiniSceneContents({ loc, onCount }: { loc: LocationConfig; onCount: (n: number) => void }) {
  return (
    <>
      <hemisphereLight args={['#dfe9f5', '#8a7d6a', 0.7]} />
      <directionalLight
        position={[3.5, 5, 4]}
        intensity={1.6}
        color="#fff4dd"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <ambientLight intensity={0.35} color="#fdf8ee" />

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.2, 6]} />
        <meshStandardMaterial color="#ddd7c9" roughness={0.45} metalness={0.05} />
      </mesh>

      {/* Side walls + ceiling so it reads as an interior, not a stage set */}
      <mesh position={[-2.5, 1.35, -0.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[3.4, 2.7]} />
        <meshStandardMaterial color="#eae4d6" roughness={0.9} />
      </mesh>
      <mesh position={[2.5, 1.35, -0.6]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[3.4, 2.7]} />
        <meshStandardMaterial color="#eae4d6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.7, -0.6]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5, 3.4]} />
        <meshStandardMaterial color="#f2ede1" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* Ceiling light strips */}
      {[-1.1, 1.1].map((x) => (
        <mesh key={x} position={[x, 2.65, -0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 0.28]} />
          <meshStandardMaterial color="#fffdf4" emissive="#fff6dc" emissiveIntensity={1.4} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

      <Suspense fallback={null}>
        <StoreInterior loc={loc} />
        <MiniQueuePeople loc={loc} onCount={onCount} />
      </Suspense>
      <QueueZoneFloor loc={loc} />

      <EffectComposer multisampling={0}>
        <Bloom intensity={0.35} luminanceThreshold={0.8} radius={0.5} mipmapBlur />
      </EffectComposer>
    </>
  )
}

interface Props {
  loc: LocationConfig
}

export function StoreMiniScene({ loc }: Props) {
  const [count, setCount] = useState(0)
  const isClosed = useAppStore((s) => s.locations[loc.id]?.is_closed ?? false)

  const camera = useMemo(() => ({ position: [0.8, 2.1, 5.9] as [number, number, number], fov: 40 }), [])

  return (
    <div className="mini-scene-wrap">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
        camera={camera}
      >
        <color attach="background" args={['#dfe7ee']} />
        <MiniSceneContents loc={loc} onCount={setCount} />
        <OrbitControls
          enableDamping
          dampingFactor={0.1}
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 2.3}
          minAzimuthAngle={-0.6}
          maxAzimuthAngle={0.6}
          target={[0, 1, -0.5]}
        />
      </Canvas>
      <div className="mini-scene-caption">
        {isClosed ? 'Closed' : `${count} ${count === 1 ? 'person' : 'people'} waiting now`}
      </div>
    </div>
  )
}
