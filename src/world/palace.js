import * as THREE from 'three'
import { box, cylinder, material, randomSource, staticGeometry } from './geometry.js'
import { QUARTERS_Z_OFFSET } from './village-layout.js'

export function buildPalace(scene, collision) {
  const zones = Object.fromEntries(['quarters', 'gate', 'courtyard', 'hall', 'throne'].map(key => {
    const group = new THREE.Group()
    group.name = `Procedural palace · ${key}`
    if (key === 'quarters') group.position.z = QUARTERS_Z_OFFSET
    scene.add(group)
    return [key, { group, masonry: staticGeometry(group) }]
  }))
  let masonry = zones.courtyard.masonry
  const random = randomSource(47)
  const sandstone = material(0xa47855)
  const ashlar = material(0x775b49)
  const ivory = material(0xc5a47a)
  const roof = material(0x8c442b)
  const roofDark = material(0x663322)
  const bronze = material(0xc79148, { metalness: 0.28 })
  const cloth = material(0x8e2f33)
  const timber = material(0x543325)
  const lawn = material(0x4f652f)
  const pavers = [0x978464, 0xa38a68, 0xad9874, 0x897a60].map(color => material(color))
  const hip = new THREE.CylinderGeometry(0.21, Math.SQRT1_2, 1, 4, 1)
  hip.rotateY(Math.PI / 4)
  const waters = []
  const addSolid = (x, y, z, w, h, d) =>
    collision.add(x, y, z + (masonry === zones.quarters.masonry ? QUARTERS_Z_OFFSET : 0), w, h, d)
  const stone = (surface, x, y, z, w, h, d, solid = false) => {
    masonry.add(box, surface, x, y, z, w, h, d)
    if (solid) addSolid(x, y, z, w, h, d)
  }

  function paving(x, z, columns, rows, tileWidth, tileDepth) {
    stone(ashlar, x, 0.005, z, columns * tileWidth, 0.025, rows * tileDepth)
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        stone(pavers[Math.floor(random() * pavers.length)],
          x + (col - (columns - 1) / 2) * tileWidth, 0.027,
          z + (row - (rows - 1) / 2) * tileDepth, tileWidth - 0.037, 0.025, tileDepth - 0.037)
      }
    }
  }

  function column(x, z, height, width) {
    stone(ashlar, x, 0.16, z, width * 1.35, 0.32, width * 1.35, true)
    masonry.add(cylinder, sandstone, x, height / 2, z, width, height, width)
    addSolid(x, height / 2, z, width, height, width)
    for (const y of [0.4, height - 0.46, height - 0.14]) {
      stone(ivory, x, y, z, width * 1.22, 0.18, width * 1.22)
    }
  }

  function pavilion(x, z, w, d, height, rise) {
    stone(timber, x, height - 0.1, z, w + 1.6, 0.28, d + 1.6, true)
    stone(ivory, x, height + 0.08, z, w + 1.8, 0.14, d + 1.8)
    masonry.add(hip, roof, x, height + rise / 2 + 0.13, z, w + 2, rise, d + 2)
    masonry.add(hip, roofDark, x, height + rise + 0.32, z, w * 0.53, 0.75, d * 0.53)
    masonry.add(cylinder, bronze, x, height + rise + 1.02, z, 0.36, 0.85, 0.36)
  }

  // The south-facing doors open onto one continuous walkable route.
  paving(0, 15, 4, 20, 1.55, 1.5)
  paving(0, -14, 5, 15, 1.55, 1.65)
  masonry = zones.hall.masonry
  paving(0, -36, 10, 11, 1.65, 1.65)
  masonry = zones.quarters.masonry
  paving(-8, 29.3, 6, 2, 1.65, 1.4)
  paving(-13, 23, 6, 7, 1.65, 1.45)

  const home = -13
  for (const z of [18, 28]) {
    const width = z === 18 ? 10 : 3.7
    const centers = z === 18 ? [home] : [home - 3.15, home + 3.15]
    for (const x of centers) stone(sandstone, x, 1.6, z, width, 3.2, 0.5, true)
  }
  for (const x of [home - 5, home + 5]) stone(sandstone, x, 1.6, 23, 0.5, 3.2, 10, true)
  pavilion(home, 23, 10, 10, 3.3, 2.5)
  stone(timber, -15.9, 0.29, 20.5, 2.6, 0.58, 1.45, true)
  stone(cloth, -15.9, 0.63, 20.5, 2.54, 0.13, 1.4)
  for (const x of [-16.3, -9.7]) column(x, 29.1, 2.9, 0.48)

  for (const side of [-1, 1]) {
    masonry = zones.gate.masonry
    column(side * 2.9, 0, 5, 1.22)
    column(side * 2.9, -2.1, 5, 1.22)
    stone(sandstone, side * 12.4, 1.45, -1, 17.9, 2.9, 0.9, true)
    stone(ivory, side * 12.4, 2.93, -1, 17.9, 0.21, 1.05)
    for (let i = 0; i < 7; i++) {
      stone(ashlar, side * (4.1 + i * 2.55), 3.18, -1, 0.55, 0.46, 1.05)
    }
    stone(cloth, side * 4.5, 2.8, -0.46, 1, 2.1, 0.06)
    stone(bronze, side * 4.5, 3.73, -0.4, 1.27, 0.1, 0.12)
    masonry = zones.courtyard.masonry
    stone(sandstone, side * 21.25, 1.45, -25.25, 0.9, 2.9, 48.5, true)
    stone(ivory, side * 21.25, 2.93, -25.25, 1.08, 0.21, 48.5)
    for (let i = 0; i < 9; i++) {
      stone(ashlar, side * 21.25, 3.18, -4 - i * 5.4, 1.05, 0.46, 0.55)
    }
  }
  stone(sandstone, 0, 1.45, -49.5, 43.3, 2.9, 0.9, true)
  stone(ivory, 0, 2.93, -49.5, 43.3, 0.21, 1.05)
  masonry = zones.gate.masonry
  pavilion(0, -1.05, 7.4, 3.7, 5.08, 2.45)

  masonry = zones.courtyard.masonry
  for (const x of [-10, 10]) {
    stone(lawn, x, 0.058, -14, 10.6, 0.12, 16)
    for (const side of [-1, 1]) {
      stone(ivory, x + side * 3.98, 0.23, -14, 0.52, 0.46, 11.6, true)
      stone(ivory, x, 0.23, -14 + side * 5.54, 7.5, 0.46, 0.52, true)
    }
    // The basin is an obstacle until swimming is implemented.
    collision.add(x, 0, -14, 7.5, 0.16, 10.56)
    const surface = material(0x236f68, { roughness: 0.22, metalness: 0.13 })
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 10.56, 20, 24), surface)
    pond.rotation.x = -Math.PI / 2
    pond.position.set(x, 0.17, -14)
    pond.receiveShadow = true
    scene.add(pond)
    waters.push(pond)
    for (let i = 0; i < 15; i++) {
      const px = x + (random() - 0.5) * 6.7
      const pz = -14 + (random() - 0.5) * 9.5
      masonry.add(cylinder, lawn, px, 0.209, pz, 0.38, 0.035, 0.3)
      if (i % 3 === 0) masonry.add(cylinder, cloth, px, 0.26, pz, 0.12, 0.09, 0.12)
    }
    for (const z of [-21.4, -6.6]) {
      stone(ashlar, x, 0.29, z, 3.2, 0.5, 0.84, true)
      stone(ivory, x, 0.59, z, 3.4, 0.16, 1)
    }
  }

  const hallZ = -36
  masonry = zones.hall.masonry
  for (const x of [-8.15, 8.15]) {
    for (const z of [-28.6, -32.3, -36, -39.7, -43.4]) column(x, z, 6, 0.95)
    stone(sandstone, x, 1.16, -36, 0.68, 2.32, 14.8, true)
    column(x / 2, -28.6, 6, 0.83)
    stone(cloth, x / 2, 4, -28.03, 1.05, 1.7, 0.05)
    stone(bronze, x / 2, 4.85, -27.98, 1.35, 0.1, 0.14)
  }
  stone(sandstone, 0, 3, -43.7, 17, 6, 0.7, true)
  stone(cloth, 0, 3.15, -43.3, 5, 4.1, 0.08)
  pavilion(0, hallZ, 17, 15.5, 6.08, 3.25)
  stone(cloth, 0, 0.075, -35.6, 3.15, 0.06, 12)
  masonry = zones.throne.masonry
  stone(ashlar, 0, 0.24, -40.8, 5, 0.48, 3, true)
  stone(bronze, 0, 0.94, -41.15, 2, 0.85, 1.4, true)
  stone(bronze, 0, 1.93, -41.74, 1.95, 2.58, 0.28, true)
  stone(cloth, 0, 1.39, -41.06, 1.64, 0.16, 1.15)

  for (const zone of Object.values(zones)) zone.masonry.finish()
  function animateWater(time) {
    for (const pond of waters) {
      const positions = pond.geometry.attributes.position
      for (let i = 0; i < positions.count; i++) {
        const ripple = Math.sin(positions.getX(i) * 3.1 + positions.getY(i) * 2 + time * 1.7)
        positions.setZ(i, 0.022 * ripple)
      }
      positions.needsUpdate = true
      pond.geometry.computeVertexNormals()
    }
  }
  return {
    animateWater,
    removeFallback(key) {
      const { group } = zones[key]
      group.removeFromParent()
      group.traverse(mesh => mesh.geometry?.dispose())
      group.clear()
    },
  }
}

export function describeLocation(x, z) {
  if (Math.abs(x) < 9 && z < -28 && z > -44) {
    return ['Royal Throne Hall', 'Explore the hall and the grounds beyond.']
  }
  if (Math.abs(x) < 18 && z < -3 && z > -27) {
    return ['Royal Water Gardens', 'Continue past the lotus ponds to the throne hall.']
  }
  if (Math.abs(x) < 22 && z <= 4 && z >= -3) {
    return ['Royal Palace Gate', 'Pass through the gate to reach the water gardens.']
  }
  return ['Palace Grounds', 'Follow the central path between the quarters and the throne hall.']
}
