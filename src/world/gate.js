import * as THREE from 'three'
import { box, material } from './geometry.js'

export function createGate(scene, collision) {
  const wood = material(0x553328)
  const frame = material(0x39251f)
  const bronze = material(0xb4854d, { metalness: 0.32 })
  const setBlocked = collision.add(0, 2.3, -0.1, 4.64, 4.6, 0.43)

  const leaves = [-1, 1].map(side => {
    const hinge = new THREE.Group()
    hinge.name = side < 0 ? 'PalaceGateHingeL' : 'PalaceGateHingeR'
    hinge.position.set(2.32 * side, 0, -0.1)
    scene.add(hinge)
    function piece(surface, x, y, z, w, h, d) {
      const mesh = new THREE.Mesh(box, surface)
      mesh.position.set(x * -side, y, z)
      mesh.scale.set(w, h, d)
      mesh.castShadow = mesh.receiveShadow = true
      hinge.add(mesh)
    }
    piece(wood, 1.15, 2.3, 0, 2.3, 4.6, 0.27)
    for (let index = 0; index < 7; index++) {
      piece(frame, 0.17 + index * 0.328, 2.31, 0.142, 0.037, 4.47, 0.044)
    }
    for (const y of [0.27, 1.52, 3.25, 4.36]) {
      piece(frame, 1.15, y, 0, 2.31, 0.18, 0.35)
      for (const x of [0.28, 0.8, 1.4, 2]) piece(bronze, x, y, 0.195, 0.08, 0.08, 0.053)
    }
    piece(bronze, 1.9, 2.12, 0.185, 0.26, 0.39, 0.085)
    return { hinge, side }
  })

  let opening = 0
  function pose() {
    for (const { hinge, side } of leaves) hinge.rotation.y = -side * opening * Math.PI / 2
    setBlocked(opening < 0.98)
  }

  return {
    installVisuals(model) {
      const pivots = ['GateLeaf_L', 'GateLeaf_R'].map(name => model.getObjectByName(name))
      if (pivots.some(pivot => !pivot?.children.length)) throw new Error('Gate model lacks its leaf pivots')
      for (const [index, { hinge }] of leaves.entries()) {
        const pivot = pivots[index]
        hinge.clear()
        // Gameplay hinges carry the original coordinates and current rotation.
        hinge.add(...pivot.children.slice())
        pivot.removeFromParent()
      }
      wood.dispose()
      frame.dispose()
      bronze.dispose()
    },
    sync(open) {
      opening = Number(open)
      pose()
    },
    update(dt, open) {
      const next = Math.min(1, opening + dt * 0.72)
      if (!open || next === opening) return false
      const started = opening === 0
      opening = next
      pose()
      return started
    },
  }
}
