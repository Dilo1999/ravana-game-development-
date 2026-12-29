import * as THREE from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { material, randomSource } from './geometry.js'
import { buildForest, buildForestRidges, forestTerrainMap } from './forest.js'
import { forestSurface } from './forest-surfaces.js'
import { inPalaceExpansion } from './palace-expansion.js'
import { inVillage, onVillageRoad } from './village-layout.js'
import { useSurfaceRelief } from './graphics.js'

const noise = new ImprovedNoise()

function groundHeight(x, z) {
  const outskirts = THREE.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 87, 150)
  return outskirts * (5 + 11 * noise.noise(x * 0.026, z * 0.026, 0.1))
}

function inClearing(x, z) {
  return (Math.abs(x) < 23 && z > -50 && z < 35) || inPalaceExpansion(x, z) ||
    inVillage(x, z) || onVillageRoad(x, z)
}

export function buildLandscape(scene, collision) {
  const random = randomSource(1027)
  const ground = new THREE.PlaneGeometry(530, 530, 180, 180)
  ground.rotateX(-Math.PI / 2)
  const positions = ground.attributes.position
  const green = new THREE.Color()
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const z = positions.getZ(i)
    positions.setY(i, groundHeight(x, z))
    const variation = noise.noise(x * 0.14, z * 0.14, 0.3)
    const moss = noise.noise(x * .038, z * .038, .55)
    green.setHSL(.226 + moss * .074, .41 + moss * .13, .24 + variation * .12 + moss * .065)
    colors.push(green.r, green.g, green.b)
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const groundSurface = material(0xffffff, { vertexColors: true, map: forestTerrainMap(), roughness: .96 })
  useSurfaceRelief(groundSurface, .035)
  const terrain = new THREE.Mesh(ground, groundSurface)
  terrain.receiveShadow = true
  scene.add(terrain)

  buildForestRidges(scene)
  buildCitadelRock(scene)
  buildForest(scene, collision, inClearing, groundHeight)
  const dummy = new THREE.Object3D()
  function place(batch, index, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    batch.setMatrixAt(index, dummy.matrix)
  }

  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1), material(0xffffff, { flatShading: true }), 110,
  )
  let rockCount = 0
  for (let i = 0; i < rocks.count; i++) {
    const x = (random() - 0.5) * 165
    const z = (random() - 0.5) * 165
    if (inClearing(x, z)) continue
    const size = 0.35 + random() * 1.3
    place(rocks, rockCount, x, size * 0.24, z, size, size * 0.65, size * 0.83, 0, random() * 7)
    rocks.setColorAt(rockCount++, green.setHSL(0.13, 0.1, 0.32 + random() * 0.13))
    collision.add(x, size * 0.41, z, size * 1.55, size * 0.82, size * 1.3)
  }
  rocks.count = rockCount
  rocks.castShadow = rocks.receiveShadow = true
  scene.add(rocks)

  const blades = []
  const indices = []
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    const bx = Math.sin(a) * .09
    const bz = Math.cos(a) * .09
    const h = .22 + random() * .25
    const b = i * 5
    blades.push(bx - .025, 0, bz, bx + .025, 0, bz,
      bx - .014, h * .6, bz * 1.5, bx + .014, h * .6, bz * 1.5, bx * 2.2, h, bz * 2.1)
    indices.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4)
  }
  const blade = new THREE.BufferGeometry()
  blade.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3))
  blade.setIndex(indices)
  blade.computeVertexNormals()
  const grass = new THREE.InstancedMesh(blade, material(0xffffff, { side: THREE.DoubleSide }), 3300)
  let grassCount = 0
  for (let i = 0; i < 5600 && grassCount < 3300; i++) {
    const x = (random() - .5) * 145
    const z = (random() - .5) * 145
    if (inPalaceExpansion(x, z) || onVillageRoad(x, z) || inVillage(x, z) ||
        (Math.abs(x) < 4.5 && z > -45 && z < 31) ||
        (Math.abs(x) < 18 && z < -4 && z > -46) ||
        (x > -19 && x < 0 && z > 17 && z < 31)) continue
    const density = noise.noise(x * .16, z * .16, .48)
    if (density < -.1 && random() > .2) continue
    const size = .6 + random() * .78
    place(grass, grassCount, x, 0, z, size, size, size, 0, random() * 7)
    grass.setColorAt(grassCount++, green.setHSL(.19 + random() * .085, .42, .23 + random() * .14))
  }
  grass.count = grassCount
  grass.receiveShadow = true
  scene.add(grass)
}

function buildCitadelRock(scene) {
  const xyz = []
  const faces = []
  const sides = 64
  const levels = [
    [0, 1.22], [4, 1.16], [8, 1.03], [12, .97], [16, .94], [20, .91],
    [24, .889], [28, .87], [32, .84], [37, .81], [41, .77],
    [44, .70], [46.3, .58], [47, .42], [47.3, .24], [47, 0],
  ]
  for (let ring = 0; ring < levels.length; ring++) {
    const [height, scale] = levels[ring]
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2
      const breakup = noise.noise(Math.cos(angle) * 3.7, Math.sin(angle) * 3.7, height * .061)
      const radius = scale * (1 + .11 * Math.cos(angle * 5) + .063 * Math.sin(angle * 9 + height * .08) + .14 * breakup)
      xyz.push(Math.cos(angle) * radius * 31 + height * 0.1,
        height + (scale > 0 ? Math.sin(angle * 3 + ring) * 2.1 : 0),
        Math.sin(angle) * radius * 21)
      if (ring === 0) continue
      const a = (ring - 1) * sides + side
      const b = (ring - 1) * sides + (side + 1) % sides
      faces.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  const profile = new THREE.BufferGeometry()
  profile.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  profile.setIndex(faces)
  const vertices = profile.attributes.position
  const colors = []
  const uv = []
  const color = new THREE.Color()
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), z = vertices.getZ(i), height = vertices.getY(i)
    const mineral = noise.noise(x * .10, height * .27, z * .10)
    const seep = noise.noise(x * .32, z * .32, height * .029)
    const moss = height > 44 || height < 5 + seep * 6 || (height < 41 && seep > .31)
    if (moss) color.setHSL(.20 + mineral * .045, .37, .23 + seep * .11)
    else color.setHSL(.085 + mineral * .05, .24, .32 + mineral * .17 - seep * .055)
    colors.push(color.r, color.g, color.b)
    uv.push((x * .046 + z * .083), height * .165)
  }
  profile.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  profile.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  profile.computeVertexNormals()
  const cliff = new THREE.Mesh(profile, material(0xffffff, { vertexColors: true, map: forestSurface('stone') }))
  cliff.position.set(23, 0, -119)
  scene.add(cliff)
}

