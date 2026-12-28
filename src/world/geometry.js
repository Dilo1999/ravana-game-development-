import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const material = (color, options) => new THREE.MeshStandardMaterial({ color, ...options })
export const box = new THREE.BoxGeometry()
export const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 10)

export function staticGeometry(scene) {
  const groups = new Map()
  const transform = new THREE.Object3D()

  return {
    add(geometry, surface, x, y, z, w, h, d, yaw = 0) {
      transform.position.set(x, y, z)
      transform.scale.set(w, h, d)
      transform.rotation.y = yaw
      transform.updateMatrix()
      if (!groups.has(surface)) groups.set(surface, [])
      groups.get(surface).push(geometry.clone().applyMatrix4(transform.matrix))
    },
    finish() {
      for (const [surface, parts] of groups) {
        const mesh = new THREE.Mesh(mergeGeometries(parts), surface)
        mesh.castShadow = true
        mesh.receiveShadow = true
        scene.add(mesh)
        parts.forEach(part => part.dispose())
      }
    },
  }
}

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
