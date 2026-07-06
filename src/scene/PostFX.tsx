import { Bloom, DepthOfField, EffectComposer, SSAO, Vignette } from '@react-three/postprocessing'
import { Color } from 'three'
import { BLOOM_RADIUS, BLOOM_STRENGTH, BLOOM_THRESHOLD } from '../config/constants'

const AO_COLOR = new Color('black')

export function PostFX() {
  return (
    <EffectComposer multisampling={4} enableNormalPass>
      <SSAO
        radius={0.28}
        intensity={16}
        luminanceInfluence={0.4}
        worldDistanceThreshold={24}
        worldDistanceFalloff={6}
        worldProximityThreshold={1.2}
        worldProximityFalloff={1}
        color={AO_COLOR}
      />
      <Bloom intensity={BLOOM_STRENGTH} luminanceThreshold={BLOOM_THRESHOLD} radius={BLOOM_RADIUS} mipmapBlur />
      <DepthOfField focusDistance={0.018} focalLength={0.045} bokehScale={2.4} />
      <Vignette eskil={false} offset={0.25} darkness={0.65} />
    </EffectComposer>
  )
}
