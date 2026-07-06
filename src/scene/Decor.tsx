import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { CONCOURSE_LENGTH } from '../config/constants'

const TREE_TRUNK_COLOR = '#5a4230'
const TREE_LEAF_COLOR = '#3d6b45'

// Planter positions: between each pair of adjacent storefronts, on both rows, tucked toward center.
const PLANTER_X = [-27, -9, 9, 27]
const PLANTER_Z = [-2.6, 2.6]

const BENCH_X = [-18, 18]

function buildTreeGeometry(): THREE.BufferGeometry[] {
  const trunk = new THREE.CylinderGeometry(0.08, 0.11, 1.1, 6)
  trunk.translate(0, 0.55, 0)
  const leaves = new THREE.IcosahedronGeometry(0.55, 0)
  leaves.translate(0, 1.35, 0)
  return [trunk, leaves]
}

export function Decor() {
  const treeGeoms = useMemo(buildTreeGeometry, [])

  const planterPositions = useMemo(() => {
    const positions: [number, number][] = []
    for (const x of PLANTER_X) for (const z of PLANTER_Z) positions.push([x, z])
    return positions
  }, [])

  return (
    <group>
      {/* Planters with a low-poly tree each */}
      {planterPositions.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.55, 0.44, 10]} />
            <meshStandardMaterial color="#8a8478" roughness={0.85} />
          </mesh>
          <mesh geometry={treeGeoms[0]} position={[0, 0.44, 0]} castShadow>
            <meshStandardMaterial color={TREE_TRUNK_COLOR} roughness={0.9} />
          </mesh>
          <mesh geometry={treeGeoms[1]} position={[0, 0.44, 0]} castShadow>
            <meshStandardMaterial color={TREE_LEAF_COLOR} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Center-walkway benches */}
      {BENCH_X.map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.08, 0.5]} />
            <meshStandardMaterial color="#3d3a34" roughness={0.6} />
          </mesh>
          {[-0.65, 0.65].map((bx) => (
            <mesh key={bx} position={[bx, 0.12, 0]} castShadow>
              <boxGeometry args={[0.08, 0.24, 0.5]} />
              <meshStandardMaterial color="#232220" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Wayfinding sign near the concourse center */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 8]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.05, 0]} castShadow>
          <boxGeometry args={[1.4, 0.6, 0.06]} />
          <meshStandardMaterial color="#151517" roughness={0.5} />
        </mesh>
        <Text position={[0, 2.05, 0.04]} fontSize={0.16} color="#e8e8ea" anchorX="center" anchorY="middle" maxWidth={1.2}>
          SQUARE ONE DISTRICT{'\n'}CONCOURSE
        </Text>
      </group>

      {/* End-cap wayfinding totems */}
      {[-CONCOURSE_LENGTH / 2 + 4, CONCOURSE_LENGTH / 2 - 4].map((x, i) => (
        <mesh key={i} position={[x, 1.4, 0]} castShadow>
          <boxGeometry args={[0.12, 2.8, 0.12]} />
          <meshStandardMaterial color="#2a2a2e" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}
