import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { useAppStore } from '../state/store'
import { LOCATION_BY_ID } from '../config/locations'
import { frameStorefront } from '../sim/geometry'
import {
  CAMERA_DEFAULT_TARGET,
  CAMERA_FLYTO_DURATION,
  CINEMATIC_DOLLY_SPEED,
  CONCOURSE_LENGTH,
} from '../config/constants'

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const { camera } = useThree()
  const cinematic = useAppStore((s) => s.cinematic)
  const selectedId = useAppStore((s) => s.selectedLocationId)

  const flying = useRef(false)
  const flyT = useRef(0)
  const flyFromPos = useRef(new THREE.Vector3())
  const flyFromTarget = useRef(new THREE.Vector3())
  const flyToPos = useRef(new THREE.Vector3())
  const flyToTarget = useRef(new THREE.Vector3())
  const dollyDir = useRef<1 | -1>(1)

  useEffect(() => {
    if (!selectedId || !controlsRef.current) return
    const loc = LOCATION_BY_ID.get(selectedId)
    if (!loc) return
    const { camPos, target } = frameStorefront(loc)
    flyFromPos.current.copy(camera.position)
    flyFromTarget.current.copy(controlsRef.current.target)
    flyToPos.current.copy(camPos)
    flyToTarget.current.copy(target)
    flyT.current = 0
    flying.current = true
  }, [selectedId, camera])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls) return

    if (flying.current) {
      flyT.current = Math.min(1, flyT.current + delta / CAMERA_FLYTO_DURATION)
      const e = easeInOutCubic(flyT.current)
      camera.position.lerpVectors(flyFromPos.current, flyToPos.current, e)
      controls.target.lerpVectors(flyFromTarget.current, flyToTarget.current, e)
      if (flyT.current >= 1) flying.current = false
    } else if (cinematic) {
      const dx = CINEMATIC_DOLLY_SPEED * delta * dollyDir.current
      camera.position.x += dx
      controls.target.x += dx
      const limit = CONCOURSE_LENGTH / 2 - 10
      if (controls.target.x > limit || controls.target.x < -limit) {
        dollyDir.current = dollyDir.current === 1 ? -1 : 1
      }
    }

    controls.update()
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={4}
      maxDistance={65}
      maxPolarAngle={Math.PI / 2.05}
      target={CAMERA_DEFAULT_TARGET}
    />
  )
}
