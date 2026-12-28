import * as THREE from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { material, randomSource } from './geometry.js'

const noise = new ImprovedNoise()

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
    const hill = THREE.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 87, 150)
    positions.setY(i, hill * (5 + 11 * noise.noise(x * 0.026, z * 0.026, 0.1)))
    const variation = noise.noise(x * 0.14, z * 0.14, 0.3)
    green.setHSL(0.235 + variation * 0.04, 0.42, 0.28 + variation * 0.13)
    colors.push(green.r, green.g, green.b)
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const terrain = new THREE.Mesh(ground, material(0xffffff, { vertexColors: true }))
  terrain.receiveShadow = true
  scene.add(terrain)

  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * Math.PI * 2 + row * 0.17
      const radius = 158 + row * 66 + random() * 18
      const mountain = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 1),
        material(row === 0 ? 0x49695b : 0x64838b, { flatShading: true }),
      )
      mountain.scale.set(38 + random() * 36, 15 + random() * 27, 29 + random() * 19)
      mountain.position.set(Math.cos(angle) * radius, 3, Math.sin(angle) * radius)
      mountain.rotation.y = angle
      scene.add(mountain)
    }
  }

  buildCitadelRock(scene)

  const treePositions = [
    [-19, 29, 1.05], [5.5, 29, 1.15], [8, 17, 0.86], [-8, 13, 0.84],
    [7, 6, 0.93], [-16, -7, 0.8], [16, -7, 0.8], [-16, -21, 1], [16, -21, 1],
  ]
  for (let i = 0; i < 160; i++) {
    const x = (random() - 0.5) * 167
    const z = (random() - 0.5) * 167
    if (Math.abs(x) < 23 && z > -48 && z < 35) continue
    treePositions.push([x, z, 0.72 + random() * 0.7])
  }

  const dummy = new THREE.Object3D()
  function place(batch, index, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    batch.setMatrixAt(index, dummy.matrix)
  }

  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.19, 0.34, 5.6, 8),
    material(0x69503b, { flatShading: true }), treePositions.length,
  )
  const leaf = new THREE.BufferGeometry()
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, -0.54, 0.24, -1.16, 0, 0.51, -1.23,
    0, 0, 0, 0, 0.51, -1.23, 0.54, 0.24, -1.16,
    -0.54, 0.24, -1.16, 0, -0.34, -3.25, 0, 0.51, -1.23,
    0.54, 0.24, -1.16, 0, 0.51, -1.23, 0, -0.34, -3.25,
  ], 3))
  leaf.computeVertexNormals()
  const palms = new THREE.InstancedMesh(
    leaf, material(0xffffff, { side: THREE.DoubleSide, flatShading: true }), treePositions.length * 11,
  )
  treePositions.forEach(([x, z, size], index) => {
    const yaw = random() * Math.PI * 2
    place(trunks, index, x, 2.78 * size, z, size, size, size, 0, yaw, 0.065)
    collision.add(x, 2 * size, z, 0.5 * size, 4 * size, 0.5 * size)
    for (let i = 0; i < 11; i++) {
      const upper = i >= 7
      place(palms, index * 11 + i, x - 0.18 * size, 5.56 * size, z,
        size, size, size * (0.73 + random() * 0.42), upper ? 0.56 : 0.03, yaw + i * 2.4)
      palms.setColorAt(index * 11 + i, green.setHSL(0.23 + random() * 0.08, 0.61, 0.22 + random() * 0.14))
    }
  })
  trunks.castShadow = palms.castShadow = true
  trunks.receiveShadow = palms.receiveShadow = true
  scene.add(trunks, palms)

  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1), material(0xffffff, { flatShading: true }), 110,
  )
  let rockCount = 0
  for (let i = 0; i < rocks.count; i++) {
    const x = (random() - 0.5) * 165
    const z = (random() - 0.5) * 165
    if (Math.abs(x) < 22 && z > -47 && z < 32) continue
    const size = 0.35 + random() * 1.3
    place(rocks, rockCount, x, size * 0.24, z, size, size * 0.65, size * 0.83, 0, random() * 7)
    rocks.setColorAt(rockCount++, green.setHSL(0.13, 0.1, 0.32 + random() * 0.13))
    collision.add(x, size * 0.41, z, size * 1.55, size * 0.82, size * 1.3)
  }
  rocks.count = rockCount
  rocks.castShadow = rocks.receiveShadow = true
  scene.add(rocks)

  const blade = new THREE.ConeGeometry(0.12, 0.55, 3)
  blade.translate(0, 0.26, 0)
  const grass = new THREE.InstancedMesh(blade, material(0xffffff, { flatShading: true }), 8700)
  let grassCount = 0
  for (let i = 0; i < grass.count / 3; i++) {
    const x = (random() - 0.5) * 145
    const z = (random() - 0.5) * 145
    if ((Math.abs(x) < 4.5 && z > -45 && z < 31) ||
        (Math.abs(x) < 18 && z < -4 && z > -46) ||
        (x > -19 && x < 0 && z > 17 && z < 31)) continue
    for (let j = 0; j < 3; j++) {
      place(grass, grassCount, x + random() * 0.45, 0, z + random() * 0.45,
        0.4, 0.36 + random() * 0.82, 0.55, 0.27, random() * 7)
      grass.setColorAt(grassCount++, green.setHSL(0.19 + random() * 0.09, 0.47, 0.25 + random() * 0.19))
    }
  }
  grass.count = grassCount
  grass.receiveShadow = true
  scene.add(grass)
}

function buildCitadelRock(scene) {
  const xyz = []
  const faces = []
  const sides = 34
  const levels = [
    [0, 1.22], [6, 1.07], [14, 0.94], [26, 0.88], [39, 0.80],
    [45, 0.68], [47, 0.44], [47, 0],
  ]
  for (let ring = 0; ring < levels.length; ring++) {
    const [height, scale] = levels[ring]
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2
      const radius = scale * (1 + 0.13 * Math.cos(angle * 5) + 0.11 * Math.sin(angle * 9 + ring * 0.7))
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
  const geometry = profile.toNonIndexed()
  const vertices = geometry.attributes.position
  const colors = []
  const random = randomSource(92)
  const color = new THREE.Color()
  for (let i = 0; i < vertices.count; i += 3) {
    const height = (vertices.getY(i) + vertices.getY(i + 1) + vertices.getY(i + 2)) / 3
    if (height > 44 || height < 8) color.setHSL(0.21, 0.27, 0.27 + random() * 0.09)
    else color.setHSL(0.073 + random() * 0.03, 0.29, 0.34 + random() * 0.14)
    for (let v = 0; v < 3; v++) colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const cliff = new THREE.Mesh(geometry, material(0xffffff, { vertexColors: true, flatShading: true }))
  cliff.position.set(23, 0, -119)
  scene.add(cliff)
}
