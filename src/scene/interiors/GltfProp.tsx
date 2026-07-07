import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type { GLTF } from 'three-stdlib'
import { extractCharacterGeometry } from '../people/loadCharacterGeometry'

interface Props {
  url: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

/** Drops a single real (CC0 Kenney) GLB prop into the scene — furniture, food, decor. */
export function GltfProp({ url, position, rotation, scale }: Props) {
  const gltf = useGLTF(url) as unknown as GLTF
  const { geometry, material } = useMemo(() => extractCharacterGeometry(gltf.scene), [gltf])
  return (
    <mesh geometry={geometry} material={material} position={position} rotation={rotation} scale={scale} castShadow receiveShadow />
  )
}
