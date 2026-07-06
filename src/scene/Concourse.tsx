import { useMemo } from 'react'
import * as THREE from 'three'
import { Environment, Lightformer } from '@react-three/drei'
import { CONCOURSE_LENGTH, CONCOURSE_WIDTH } from '../config/constants'
import { useAppStore } from '../state/store'

const SKYLIGHT_COUNT = 5

export function Concourse() {
  const night = useAppStore((s) => s.night)

  const skylights = useMemo(
    () =>
      Array.from({ length: SKYLIGHT_COUNT }, (_, i) => {
        const x = -CONCOURSE_LENGTH / 2 + 10 + i * ((CONCOURSE_LENGTH - 20) / (SKYLIGHT_COUNT - 1))
        return x
      }),
    []
  )

  return (
    <group>
      {/* Env map generated from in-scene lightformers — no external HDR fetch, keeps the app offline-safe. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={night ? 0.4 : 2.2} color={night ? '#39456b' : '#fff6e0'} position={[0, 20, 0]} scale={[40, 12, 1]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#8fb3ff" position={[0, 6, -30]} scale={[30, 10, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#8fb3ff" position={[0, 6, 30]} scale={[30, 10, 1]} rotation={[0, Math.PI, 0]} />
      </Environment>

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[CONCOURSE_LENGTH, CONCOURSE_WIDTH]} />
        <meshStandardMaterial color={night ? '#14161c' : '#c9c4ba'} roughness={0.32} metalness={0.12} />
      </mesh>

      {/* Subtle floor tile joint lines */}
      <gridHelper
        args={[CONCOURSE_LENGTH, CONCOURSE_LENGTH / 2.5, night ? '#0a0b10' : '#a89f92', night ? '#0a0b10' : '#a89f92']}
        position={[0, 0.005, 0]}
      />

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 9, 0]}>
        <planeGeometry args={[CONCOURSE_LENGTH, CONCOURSE_WIDTH]} />
        <meshStandardMaterial color={night ? '#05060a' : '#e9e3d6'} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Skylights: emissive strips let warm "sun" spill onto the concourse */}
      {skylights.map((x, i) => (
        <mesh key={i} position={[x, 8.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, CONCOURSE_WIDTH * 0.6]} />
          <meshStandardMaterial
            color={night ? '#0d1730' : '#fff8e6'}
            emissive={night ? '#141d33' : '#fff2c9'}
            emissiveIntensity={night ? 0.4 : 1.6}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* End walls to contain the concourse visually */}
      {[-CONCOURSE_LENGTH / 2, CONCOURSE_LENGTH / 2].map((x, i) => (
        <mesh key={i} position={[x, 4.5, 0]} rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[CONCOURSE_WIDTH, 9]} />
          <meshStandardMaterial color={night ? '#0c0d12' : '#d8d2c4'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}
