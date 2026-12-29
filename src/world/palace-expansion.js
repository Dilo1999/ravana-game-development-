import * as THREE from 'three'
import { box, cylinder, material, randomSource, staticGeometry } from './geometry.js'
import { forestSurface } from './forest-surfaces.js'
import { useSurfaceRelief } from './graphics.js'

const wings = [-39, 39]
const wingZ = -25
const royalZ = -72
const stoneBands = [.3, 1.25, 2.25, 3.2]
const roofProfile = [[1, 0], [.85, .11], [.64, .42], [.36, .89], [.21, 1]]

export function inPalaceExpansion(x, z) {
  return (Math.abs(x) < 38 && z > -87 && z < -51) ||
    (wings.some(center => Math.abs(x - center) < 14.5) && z > -49 && z < -3) ||
    (Math.abs(x) > 3.1 && Math.abs(x) < 41 && z > 2 && z < 5.9) ||
    (Math.abs(Math.abs(x) - 39) < 2.9 && z >= -3 && z <= 5.9)
}

export function expansionLocation(x, z) {
  if (Math.abs(x) < 35 && z >= -85 && z < -54) return 'Upper Royal Palace'
  if (Math.abs(Math.abs(x) - 39) < 12 && Math.abs(z - wingZ) < 17) {
    return x < 0 ? 'Western Pillared Hall' : 'Eastern Pillared Hall'
  }
  return null
}

function sweptRoof() {
  const points = []
  const indices = []
  for (const [extent, height] of roofProfile) {
    for (const [x, z] of [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]]) {
      points.push(x * extent, height, z * extent)
    }
  }
  for (let i = 0; i < roofProfile.length - 1; i++) {
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j
      const b = i * 4 + (j + 1) % 4
      indices.push(a, b, a + 4, b, b + 4, a + 4)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap((_, i) => i % 3 ? [] :
    [points[i] + .5, points[i + 1] + points[i + 2] + .5]), 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function buildPalaceExpansion(world, collision) {
  const royal = new THREE.Group()
  royal.name = 'Royal palace expansion'
  world.add(royal)
  const texture = forestSurface('stone')
  const darkStone = material(0x736750, { map: texture })
  const sandstone = material(0xb69b72, { map: texture })
  const lightStone = material(0xd0b187, { map: texture })
  const ashlar = material(0x9a805f, { map: texture })
  const wood = material(0x42271b, { map: forestSurface('bark') })
  const carvedWood = material(0x936241, { map: wood.map })
  useSurfaceRelief(sandstone, .05)
  useSurfaceRelief(wood, .075)
  const roofTile = material(0x924628, { map: texture, side: THREE.DoubleSide })
  const roofEdge = material(0x613520)
  const bronze = material(0xba8950, { metalness: .28, roughness: .61 })
  const fabric = material(0x872d34)
  const shade = material(0x283022)
  const flame = material(0xffb748, { emissive: 0xc35e1e, emissiveIntensity: .75 })
  const roofGeometry = sweptRoof()
  const diamond = new THREE.OctahedronGeometry(.5)
  diamond.setIndex(Array.from({ length: diamond.attributes.position.count }, (_, i) => i))
  const halo = new THREE.TorusGeometry(.42, .047, 5, 16)
  const random = randomSource(938)
  let section

  function block(surface, x, y, z, w, h, d, solid = false, yaw = 0) {
    section.add(box, surface, x, y, z, w, h, d, yaw)
    if (solid) collision.add(x, y, z, w, h, d)
  }
  function band(surface, x, y, z, w, h, d) {
    section.add(cylinder, surface, x, y, z, w, h, d)
  }
  function zone(name, build) {
    const group = new THREE.Group()
    group.name = name
    royal.add(group)
    section = staticGeometry(group)
    build()
    section.finish()
  }
  function roof(x, z, base, w, d, rise) {
    block(carvedWood, x, base - .24, z, w + .3, .58, d + .32, true)
    block(roofEdge, x, base + .055, z, w + .64, .19, d + .64)
    section.add(roofGeometry, roofTile, x, base, z, w, rise, d)
    for (let i = 0; i < roofProfile.length - 1; i++) {
      const [extent, height] = roofProfile[i]
      const ew = extent * w
      const ed = extent * d
      const y = base + height * rise + .08
      for (const side of [-1, 1]) {
        block(roofEdge, x, y, z + side * ed / 2, ew + .17, .13, .28)
        block(roofEdge, x + side * ew / 2, y, z, .28, .13, ed + .17)
      }
    }
    block(roofEdge, x, base + rise, z, w * .22, .32, d * .23)
    band(bronze, x, base + rise + .54, z, .70, .82, .70)
    section.add(diamond, bronze, x, base + rise + 1.2, z, .45, 1.2, .45)
  }
  function column(x, z, height, width, floor = 0) {
    block(darkStone, x, floor + .23, z, width * 1.38, .46, width * 1.38, floor === 0)
    block(lightStone, x, floor + .51, z, width * 1.19, .17, width * 1.19)
    band(sandstone, x, floor + height / 2, z, width * .88, height - .82, width * .88)
    if (floor === 0) collision.add(x, height * .5, z, width, height, width)
    for (const offset of [.70, height - .79, height - .50, height - .16]) {
      block(offset === .70 ? ashlar : lightStone, x, floor + offset, z, width * 1.1, .15, width * 1.1)
    }
  }
  function standard(x, y, z, scale = 1) {
    block(wood, x, y + 1.47 * scale, z, 1.92 * scale, .12, .15)
    block(fabric, x, y, z, 1.30 * scale, 2.90 * scale, .075)
    for (const side of [-1, 1]) block(bronze, x + side * .58 * scale, y, z + .042, .052, 2.83 * scale, .027)
    section.add(diamond, bronze, x, y - .37 * scale, z + .065, .34 * scale, .49 * scale, .16)
    section.add(halo, bronze, x, y + .43 * scale, z + .07, .88 * scale, .88 * scale, 1)
  }
  function lamp(x, z) {
    block(darkStone, x, .19, z, .91, .38, .91, true)
    band(ashlar, x, .84, z, .31, 1.04, .31)
    band(bronze, x, 1.43, z, .53, .20, .53)
    section.add(diamond, flame, x, 1.63, z, .18, .34, .18)
  }
  function paving(x, z, w, d) {
    block(darkStone, x, -.065, z, w + .09, .15, d + .09)
    const cols = Math.ceil(w / 2.2)
    const rows = Math.ceil(d / 2)
    const dx = w / cols
    const dz = d / rows
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const tile = col === 0 || col === cols - 1 ? lightStone : random() < .33 ? ashlar : sandstone
        block(tile, x - w / 2 + (col + .5) * dx, .026, z - d / 2 + (row + .5) * dz, dx - .033, .049, dz - .037)
      }
    }
  }

  for (const x of wings) {
    zone(x < 0 ? 'Western Pillared Hall' : 'Eastern Pillared Hall', () => {
      const sign = Math.sign(x)
      paving(x, -27, 24, 39)
      paving(x, -6, 10, 7)
      paving(x, -.29, 4.5, 4.37)
      paving(sign * 21.9, 3.88, 37.6, 3.98)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i++) column(x + side * 10.4, -11.6 - i * 5.6, 8.8, 1.13)
        column(x + side * 5.25, -11.6, 8.8, 1.45)
        standard(x + side * 5.25, 5.4, -10.69)
        lamp(x + side * 4.1, -5.4)
        block(darkStone, x + side * 9.6, .26, -28.4, 2.1, .52, 21.5, true)
        block(lightStone, x + side * 9.6, .59, -28.4, 2.21, .14, 21.6)
      }
      block(sandstone, x, 3.8, -42.5, 21.9, 7.6, .73, true)
      for (const y of stoneBands) block(ashlar, x, y, -42.08, 21.9, .13, .14)
      for (const side of [-1, 0, 1]) standard(x + side * 4.65, 4.7, -42.01, 1.04)
      for (let i = 0; i < 6; i++) {
        const z = -11.6 - i * 5.6
        block(wood, x, 8.35, z, 22.3, .55, .62)
        block(bronze, x, 8.053, z, 19.8, .055, .16)
      }
      roof(x, -26.6, 8.95, 25.4, 36.7, 5.0)
      roof(x, -26.6, 13.36, 11.8, 16.2, 3.7)
    })
  }

  zone('Upper Palace · Forecourt and entrance', () => {
    paving(0, -52.5, 68, 5.5)
    paving(0, -65.5, 51, 23)
    for (const x of [-19, -12, -5.8, 5.8, 12, 19]) {
      column(x, -58.65, 10.5, 1.64)
      if (Math.abs(x) < 15) standard(x, 6.87, -57.55, 1.08)
    }
    for (const x of [-10.5, -5.0, 5.0, 10.5]) lamp(x, -53.15)
    for (const s of [-1, 1]) {
      block(darkStone, s * 11.6, 4.3, -63.3, 16.2, 8.6, 1.0, true)
      block(sandstone, s * 11.6, 4.3, -62.75, 16.2, 8.6, .15)
      for (const y of stoneBands) block(ashlar, s * 11.6, y, -62.63, 16.2, .16, .16)
      for (const x of [7.5, 11.6, 15.7]) {
        block(darkStone, s * x, 5.28, -62.58, 1.63, 3.26, .105)
        for (const bars of [-.48, -.22, .04, .3, .56]) block(wood, s * x + bars, 5.28, -62.47, .12, 3.1, .13)
      }
    }
    for (const y of [4.93, 5.52, 6.09, 6.62, 7.16]) {
      const width = 7.05 - (y - 4.93) * .9
      block(y > 6.5 ? lightStone : ashlar, 0, y, -63.26, width, .61, 1.17, true)
    }
    block(darkStone, 0, 4.7, -82.5, 40.2, 9.4, .89, true)
    for (const x of [-20.02, 20.02]) block(sandstone, x, 4.8, royalZ, .97, 9.6, 20.6, true)
    roof(0, -68.8, 10.8, 46.3, 32.3, 5.1)
  })

  zone('Upper Palace · Terraced crown', () => {
    block(ashlar, 0, 12.3, royalZ - 2.5, 33.3, 7.5, 22.3)
    for (const y of [11.8, 13.6, 16]) block(lightStone, 0, y, royalZ - 2.5, 34.2, .29, 23)
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.65
      block(darkStone, x, 14.29, -63.29, 1.45, 2.64, .17)
      block(lightStone, x, 15.69, -63.20, 1.61, .15, .24)
      for (const offset of [-.46, -.23, 0, .23, .46]) block(wood, x + offset, 14.29, -63.14, .092, 2.56, .14)
    }
    roof(0, royalZ - 2.25, 16.3, 36.5, 25.7, 5.45)
    block(sandstone, 0, 21.96, royalZ - 3.05, 17.6, 5.55, 13.5)
    for (const side of [-1, 1]) {
      for (const z of [royalZ + 3.9, royalZ - 9.7]) column(side * 8.5, z, 4.7, 1.11, 19.5)
    }
    roof(0, royalZ - 3.15, 24.8, 20.6, 16.4, 4.15)
    roof(0, royalZ - 3.15, 28.65, 9.6, 8.4, 2.9)
  })

  for (const side of [-1, 1]) {
    zone(side < 0 ? 'Western Royal Pavilion' : 'Eastern Royal Pavilion', () => {
      const x = side * 28
      paving(x, -63.4, 17, 26.5)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) column(x + s * 7.2, -55.6 - i * 6.13, 9.6, 1.2)
      }
      block(sandstone, x, 4.2, -76.8, 14.55, 8.4, 1.05, true)
      standard(x, 5.3, -76.08, 1.21)
      roof(x, -65.2, 9.87, 17.8, 27.4, 4.4)
      block(ashlar, x, 13.95, -67.1, 10.95, 6.85, 14.4)
      roof(x, -67.1, 17.6, 13.05, 16.2, 3.0)
    })
  }
}

