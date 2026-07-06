import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { Concourse } from './Concourse'
import { Lighting } from './Lighting'
import { CameraRig } from './CameraRig'
import { PostFX } from './PostFX'
import { Decor } from './Decor'
import { Storefronts } from './Storefronts'
import { PeopleField } from './people/PeopleField'
import { CAMERA_DEFAULT_POS, FOG_DENSITY_DAY, FOG_DENSITY_NIGHT } from '../config/constants'
import { useAppStore } from '../state/store'

export function Scene() {
  const night = useAppStore((s) => s.night)

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ position: CAMERA_DEFAULT_POS, fov: 50, near: 0.1, far: 200 }}
    >
      <color attach="background" args={[night ? '#05060a' : '#9fb3d6']} />
      <fogExp2 attach="fog" args={[night ? '#05060a' : '#b9c6df', night ? FOG_DENSITY_NIGHT : FOG_DENSITY_DAY]} />
      <Lighting />
      <Concourse />
      <Decor />
      <Storefronts />
      <PeopleField />
      <CameraRig />
      <PostFX />
    </Canvas>
  )
}
