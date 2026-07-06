import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PersonType } from '../../sim/types'

// mergeGeometries requires every input to agree on having (or lacking) an index buffer;
// three's primitives don't agree on this, so normalize everything to non-indexed first.
function move(geom: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry {
  const nonIndexed = geom.index ? geom.toNonIndexed() : geom
  nonIndexed.translate(x, y, z)
  return nonIndexed
}

function buildBase(bodyHeight: number, bodyRadius: number, headRadius: number): THREE.BufferGeometry {
  const body = move(new THREE.CapsuleGeometry(bodyRadius, bodyHeight, 2, 6), 0, bodyHeight / 2 + bodyRadius, 0)
  const head = move(
    new THREE.IcosahedronGeometry(headRadius, 0),
    0,
    bodyHeight + bodyRadius * 2 + headRadius * 0.7,
    0
  )
  return mergeGeometries([body, head]) ?? body
}

/** Low-poly "meeple" style figure, one merged geometry per type so each is a single InstancedMesh draw. */
export function buildPersonGeometry(type: PersonType): THREE.BufferGeometry {
  switch (type) {
    case 'kid':
      return buildBase(0.4, 0.15, 0.13)

    case 'senior': {
      const base = buildBase(0.6, 0.19, 0.16)
      const cane = move(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 5), 0.22, 0.28, 0.05)
      return mergeGeometries([base, cane]) ?? base
    }

    case 'adult_bag': {
      const base = buildBase(0.72, 0.2, 0.17)
      const bag = move(new THREE.BoxGeometry(0.16, 0.2, 0.1), 0.24, 0.42, 0)
      return mergeGeometries([base, bag]) ?? base
    }

    case 'parent_stroller': {
      const base = buildBase(0.72, 0.2, 0.17)
      const strollerBody = move(new THREE.BoxGeometry(0.32, 0.22, 0.4), 0, 0.34, 0.44)
      const wheelGeom = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8)
      wheelGeom.rotateX(Math.PI / 2)
      const wheelL = move(wheelGeom.clone(), -0.14, 0.07, 0.44)
      const wheelR = move(wheelGeom.clone(), 0.14, 0.07, 0.44)
      const handle = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5)
      handle.rotateX(Math.PI / 2.3)
      const movedHandle = move(handle, 0, 0.5, 0.26)
      return mergeGeometries([base, strollerBody, wheelL, wheelR, movedHandle]) ?? base
    }

    case 'adult':
    default:
      return buildBase(0.72, 0.2, 0.17)
  }
}
