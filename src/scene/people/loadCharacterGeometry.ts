import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface CharacterGeometry {
  geometry: THREE.BufferGeometry
  material: THREE.Material
}

/**
 * Flattens a loaded GLTF scene graph (Kenney's mini-characters, possibly multiple sub-meshes
 * for body/accessories) into one static, non-indexed geometry baked in the root's local space —
 * ready to drive an InstancedMesh. Skinning/animation is intentionally discarded: our people are
 * discrete queue slots, not walk-cycle animated, so the bind pose is exactly what we want.
 */
export function extractCharacterGeometry(root: THREE.Object3D): CharacterGeometry {
  const geoms: THREE.BufferGeometry[] = []
  let material: THREE.Material | null = null

  root.updateWorldMatrix(true, true)
  root.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!(mesh as unknown as { isMesh?: boolean }).isMesh || !mesh.geometry) return
    if (!material) {
      material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    }
    let geom = mesh.geometry.clone()
    if (geom.index) geom = geom.toNonIndexed()
    // Keep only attributes every sub-mesh shares, so mergeGeometries doesn't choke on
    // skinIndex/skinWeight/color existing on some meshes but not others.
    for (const key of Object.keys(geom.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') geom.deleteAttribute(key)
    }
    geom.applyMatrix4(mesh.matrixWorld)
    geoms.push(geom)
  })

  const geometry = geoms.length > 1 ? (mergeGeometries(geoms) ?? geoms[0]) : geoms[0]

  // Kenney's furniture/food "kit" models pivot from a bbox corner (grid-snapping convention),
  // not the center — recenter on X/Z while leaving Y alone so the base still sits on the floor.
  geometry.computeBoundingBox()
  const box = geometry.boundingBox
  if (box) {
    const cx = (box.min.x + box.max.x) / 2
    const cz = (box.min.z + box.max.z) / 2
    if (Math.abs(cx) > 1e-4 || Math.abs(cz) > 1e-4) geometry.translate(-cx, 0, -cz)
  }

  return { geometry, material: material ?? new THREE.MeshStandardMaterial({ color: '#999999' }) }
}
