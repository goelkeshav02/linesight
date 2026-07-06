import { useMemo } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { LocationConfig } from '../../sim/types'
import { useAppStore } from '../../state/store'
import { miniChairPosition } from './miniGeometry'

/** Interior walls read better light — mix the brand storeColor well toward warm white. */
function lightened(hex: string, amount = 0.72): string {
  return `#${new THREE.Color(hex).lerp(new THREE.Color('#f4efe4'), amount).getHexString()}`
}

export type InteriorKind =
  | 'counter-seating'
  | 'retail-shelving'
  | 'food-counter'
  | 'bank-teller'
  | 'photo-booth'
  | 'tech-table'
  | 'host-stand'

const INTERIOR_KIND_BY_ID: Record<string, InteriorKind> = {
  'service-ontario': 'counter-seating',
  'walk-in-clinic': 'counter-seating',
  lcbo: 'retail-shelving',
  'tim-hortons': 'food-counter',
  'shoppers-pharmacy': 'retail-shelving',
  'bank-branch': 'bank-teller',
  'passport-photo-print': 'photo-booth',
  'apple-store': 'tech-table',
  'bubble-tea': 'food-counter',
  'brunch-restaurant': 'host-stand',
}

export function interiorKindFor(locId: string): InteriorKind {
  return INTERIOR_KIND_BY_ID[locId] ?? 'retail-shelving'
}

interface Props {
  loc: LocationConfig
}

function BackWall({ color }: { color: string }) {
  const wall = useMemo(() => lightened(color), [color])
  return (
    <>
      <mesh position={[0, 1.35, -2.25]} receiveShadow>
        <boxGeometry args={[5, 2.7, 0.15]} />
        <meshStandardMaterial color={wall} roughness={0.85} />
      </mesh>
      {/* brand-color wainscot band keeps the store identity without darkening the room */}
      <mesh position={[0, 0.35, -2.16]} receiveShadow>
        <boxGeometry args={[5, 0.7, 0.02]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
    </>
  )
}

function Chair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.06, 0.4]} />
        <meshStandardMaterial color="#2c2f36" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.5, -0.17]} castShadow>
        <boxGeometry args={[0.4, 0.46, 0.06]} />
        <meshStandardMaterial color="#2c2f36" roughness={0.6} />
      </mesh>
    </group>
  )
}

function ShelfUnit({ x }: { x: number }) {
  return (
    <group position={[x, 0, -1.85]}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 1.8, 0.4]} />
        <meshStandardMaterial color="#5a5346" roughness={0.85} />
      </mesh>
      {[0.5, 1.0, 1.5].map((y, i) => (
        <mesh key={i} position={[0, y, 0.22]} castShadow>
          <boxGeometry args={[0.44, 0.05, 0.05]} />
          <meshStandardMaterial color="#3a352c" roughness={0.7} />
        </mesh>
      ))}
      {[0.55, 1.05, 1.55].flatMap((y, i) =>
        [-0.14, 0.02, 0.15].map((x, j) => (
          <mesh key={`${i}-${j}`} position={[x, y, 0.24]} castShadow>
            <boxGeometry args={[0.11, 0.2, 0.1]} />
            <meshStandardMaterial
              color={['#a04040', '#3f7a4f', '#c98a3b', '#3b6ea5', '#7a5c9e', '#4a8f8f'][(i * 3 + j) % 6]}
              roughness={0.5}
            />
          </mesh>
        ))
      )}
    </group>
  )
}

function NowServingBoard({ loc }: Props) {
  const wait = useAppStore((s) => s.locations[loc.id]?.wait_minutes ?? 0)
  // Ticket number drifts with the wait so the board feels alive without a real counter behind it.
  const ticketNo = 41 + Math.round(wait)
  return (
    <group position={[1.35, 1.95, -2.14]}>
      <mesh>
        <planeGeometry args={[1.15, 0.5]} />
        <meshStandardMaterial color="#1d2422" roughness={0.4} />
      </mesh>
      <Text position={[0, 0.12, 0.01]} fontSize={0.075} color="#9fd8c9" letterSpacing={0.18} anchorX="center">
        NOW SERVING
      </Text>
      <Text position={[0, -0.08, 0.01]} fontSize={0.2} color="#ffb35c" letterSpacing={0.1} anchorX="center">
        {String(ticketNo).padStart(3, '0')}
      </Text>
    </group>
  )
}

function CounterSeatingInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[0, 0.45, -1.3]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.9, 0.5]} />
        <meshStandardMaterial color="#40474f" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.92, -1.3]} castShadow>
        <boxGeometry args={[2.7, 0.05, 0.56]} />
        <meshStandardMaterial color="#d8d2c2" roughness={0.35} />
      </mesh>
      <mesh position={[-1.0, 1.55, -2.14]}>
        <planeGeometry args={[1.6, 0.4]} />
        <meshStandardMaterial color={loc.signColor} emissive={loc.signColor} emissiveIntensity={1.1} toneMapped={false} />
      </mesh>
      <NowServingBoard loc={loc} />
      {/* take-a-number dispenser */}
      <group position={[1.5, 0, 0.4]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, 1.1, 8]} />
          <meshStandardMaterial color="#8a8478" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.14, 0]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.14]} />
          <meshStandardMaterial color="#c3403c" roughness={0.5} />
        </mesh>
      </group>
      {Array.from({ length: Math.min(loc.chairCount, 6) }, (_, i) => {
        const p = miniChairPosition(loc, i)
        return <Chair key={i} position={[p.x, 0, p.z]} />
      })}
    </>
  )
}

function RetailShelvingInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[0, 0.4, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.8, 0.45]} />
        <meshStandardMaterial color="#40474f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.82, -1.2]} castShadow>
        <boxGeometry args={[1.7, 0.05, 0.5]} />
        <meshStandardMaterial color="#d8d2c2" roughness={0.35} />
      </mesh>
      <ShelfUnit x={-1.7} />
      <ShelfUnit x={-0.9} />
      <ShelfUnit x={0.9} />
      <ShelfUnit x={1.7} />
    </>
  )
}

function FoodCounterInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[0, 0.45, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.9, 0.5]} />
        <meshStandardMaterial color={loc.signColor} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.92, -1.2]} castShadow>
        <boxGeometry args={[2.7, 0.05, 0.56]} />
        <meshStandardMaterial color="#d8d2c2" roughness={0.35} />
      </mesh>
      {/* menu board: three lit panels above the counter */}
      {[-0.85, 0, 0.85].map((x, i) => (
        <group key={i} position={[x, 1.95, -2.14]}>
          <mesh>
            <planeGeometry args={[0.78, 0.52]} />
            <meshStandardMaterial color="#1d2422" roughness={0.4} />
          </mesh>
          {[0.13, 0.02, -0.09].map((y, j) => (
            <mesh key={j} position={[0, y, 0.01]}>
              <planeGeometry args={[0.6 - j * 0.08, 0.045]} />
              <meshStandardMaterial color="#f2ede1" emissive="#f2ede1" emissiveIntensity={0.35} />
            </mesh>
          ))}
        </group>
      ))}
      {/* glass pastry case */}
      <group position={[0.85, 0, -1.2]}>
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[0.7, 0.34, 0.5]} />
          <meshPhysicalMaterial color="#eef4f4" transparent opacity={0.3} roughness={0.1} metalness={0.1} />
        </mesh>
        {[-0.18, 0.04, 0.22].map((x, i) => (
          <mesh key={i} position={[x, 1.03, 0]} castShadow>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshStandardMaterial color={['#c98a3b', '#a05252', '#e8ddc4'][i]} roughness={0.6} />
          </mesh>
        ))}
      </group>
      {[-0.7, 0].map((x, i) => (
        <mesh key={i} position={[x, 0.98, -1.2]} castShadow>
          <cylinderGeometry args={[0.08, 0.09, 0.16, 10]} />
          <meshStandardMaterial color="#f4efe4" roughness={0.4} />
        </mesh>
      ))}
    </>
  )
}

function BankTellerInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[0, 0.5, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 1.0, 0.5]} />
        <meshStandardMaterial color="#40474f" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.02, -1.2]} castShadow>
        <boxGeometry args={[2.9, 0.05, 0.56]} />
        <meshStandardMaterial color="#d8d2c2" roughness={0.35} />
      </mesh>
      {/* glass privacy dividers between teller windows */}
      {[-0.9, 0, 0.9].map((x, i) => (
        <mesh key={i} position={[x, 1.4, -1.2]} castShadow>
          <boxGeometry args={[0.04, 0.75, 0.5]} />
          <meshPhysicalMaterial color="#eef4f4" transparent opacity={0.35} roughness={0.08} />
        </mesh>
      ))}
      {[-0.45, 0.45].map((x, i) => (
        <mesh key={i} position={[x, 1.78, -1.2]}>
          <planeGeometry args={[0.5, 0.18]} />
          <meshStandardMaterial color={loc.signColor} emissive={loc.signColor} emissiveIntensity={1.1} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

function PhotoBoothInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[-0.6, 1.3, -2.1]}>
        <planeGeometry args={[1.6, 2]} />
        <meshStandardMaterial color="#dfe3e8" roughness={0.9} />
      </mesh>
      <group position={[-0.6, 0, -1.2]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 12]} />
          <meshStandardMaterial color="#2c2f36" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.4, 8]} />
          <meshStandardMaterial color="#4a4e57" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
      <group position={[0.5, 0, 0.1]}>
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[0.22, 0.16, 0.3]} />
          <meshStandardMaterial color="#1c1c1e" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.05, 0.8, 6]} />
          <meshStandardMaterial color="#3a3a3a" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[1.6, 0.4, -1.4]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.8, 0.4]} />
        <meshStandardMaterial color="#3a3d44" roughness={0.6} />
      </mesh>
    </>
  )
}

function TechTableInterior({ loc }: Props) {
  return (
    <>
      <BackWall color="#d8d8dc" />
      <mesh position={[0, 0.38, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.75, 0.9]} />
        <meshStandardMaterial color="#e8e8ea" roughness={0.3} metalness={0.1} />
      </mesh>
      {[-1.1, -0.4, 0.3, 1.0].map((x, i) => (
        <mesh key={i} position={[x, 0.82, -1.1]} castShadow>
          <boxGeometry args={[0.4, 0.06, 0.28]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#c7c7cc' : '#8a8a8f'} roughness={0.3} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.5, -2.1]}>
        <planeGeometry args={[2, 1]} />
        <meshStandardMaterial color={loc.signColor} emissive={loc.signColor} emissiveIntensity={0.5} toneMapped={false} />
      </mesh>
    </>
  )
}

function HostStandInterior({ loc }: Props) {
  return (
    <>
      <BackWall color={loc.storeColor} />
      <mesh position={[-1.3, 0.55, -0.9]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 1.1, 0.4]} />
        <meshStandardMaterial color="#6a5442" roughness={0.6} />
      </mesh>
      {/* pendant lights over the tables */}
      {[-0.6, 0.7].map((x, i) => (
        <group key={i} position={[x, 0, -1.8]}>
          <mesh position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.7, 4]} />
            <meshStandardMaterial color="#3a352c" />
          </mesh>
          <mesh position={[0, 1.92, 0]} castShadow>
            <coneGeometry args={[0.12, 0.14, 12, 1, true]} />
            <meshStandardMaterial color="#2c2f36" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.86, 0]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshStandardMaterial color="#ffe6b0" emissive="#ffd98a" emissiveIntensity={2} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.04, 14]} />
            <meshStandardMaterial color="#7a5f48" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.4, 6]} />
            <meshStandardMaterial color="#2c2f36" roughness={0.6} />
          </mesh>
          {/* place settings */}
          {[-0.12, 0.12].map((px, j) => (
            <mesh key={j} position={[px, 0.43, j === 0 ? 0.1 : -0.1]}>
              <cylinderGeometry args={[0.06, 0.06, 0.012, 10]} />
              <meshStandardMaterial color="#f4efe4" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}

export function StoreInterior({ loc }: Props) {
  const kind = (loc.interiorKind as InteriorKind | undefined) ?? interiorKindFor(loc.id)
  switch (kind) {
    case 'counter-seating':
      return <CounterSeatingInterior loc={loc} />
    case 'retail-shelving':
      return <RetailShelvingInterior loc={loc} />
    case 'food-counter':
      return <FoodCounterInterior loc={loc} />
    case 'bank-teller':
      return <BankTellerInterior loc={loc} />
    case 'photo-booth':
      return <PhotoBoothInterior loc={loc} />
    case 'tech-table':
      return <TechTableInterior loc={loc} />
    case 'host-stand':
      return <HostStandInterior loc={loc} />
    default:
      return <RetailShelvingInterior loc={loc} />
  }
}
