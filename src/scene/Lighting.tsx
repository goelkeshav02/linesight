import { useMemo } from 'react'
import * as THREE from 'three'
import { SUN_INTENSITY_DAY, SUN_INTENSITY_NIGHT } from '../config/constants'
import { useAppStore } from '../state/store'

export function Lighting() {
  const night = useAppStore((s) => s.night)

  const sunPos = useMemo(() => new THREE.Vector3(-24, 34, 14), [])

  return (
    <>
      <hemisphereLight
        args={[night ? '#3a4a6b' : '#bcd4ff', night ? '#0c0e14' : '#5c4a34', night ? 0.35 : 0.65]}
      />
      <directionalLight
        position={sunPos}
        intensity={night ? SUN_INTENSITY_NIGHT : SUN_INTENSITY_DAY}
        color={night ? '#7a8fd6' : '#fff2d6'}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-bias={-0.0004}
      />
      <ambientLight intensity={night ? 0.12 : 0.22} color={night ? '#26304a' : '#fff7e6'} />
    </>
  )
}
