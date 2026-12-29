import * as THREE from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { material, randomSource } from './geometry.js'
import { forestSurface, makeFerns } from './forest-surfaces.js'
import { buildForestDetails } from './forest-details.js'
import { useSurfaceRelief } from './graphics.js'

const noise = new ImprovedNoise()
const fullTurn = Math.PI * 2

export function forestTerrainMap() {
  const size = 256
  const bytes = new Uint8Array(size * size * 4)
  const random = randomSource(75)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size * fullTurn
      const v = y / size * fullTurn
      const variation = noise.noise(Math.cos(u) * 4, Math.sin(u) * 4, Math.cos(v) * 3 + Math.sin(v) * 2)
      const grain = random()
      const value = 213 + 32 * variation + 28 * grain
      const offset = (y * size + x) * 4
      bytes.set([value, value - 4, value - 12, 255], offset)
    }
  }
  const map = new THREE.DataTexture(bytes, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(103, 103)
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.colorSpace = THREE.SRGBColorSpace
  map.needsUpdate = true
  return map
}

function palmFrond() {
  const points = []
  const colors = []
  const shape = (t, side = 0, drop = 0) => [side, 1.02 * Math.sin(t * 2.5) - 0.77 * t * t - drop, -3.24 * t]
  const color = new THREE.Color()
  function triangle(a, b, c, shade) {
    points.push(...a, ...b, ...c)
    color.setRGB(shade * 0.85, shade, shade * 0.69)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }
  for (let i = 0; i < 12; i++) {
    const t = 0.10 + i * 0.071
    const width = Math.sin(Math.PI * t) * 0.69
    for (const sign of [-1, 1]) {
      const base = shape(t)
      const ridge = shape(t + .05, sign * width * .56, .08)
      const tip = shape(t + .14, sign * width, .29 * width)
      triangle(base, shape(t + .03, sign * .09), ridge, .84)
      triangle(base, ridge, tip, .93)
      triangle(base, tip, shape(t + .059), .69)
    }
    triangle(shape(t, -.022), shape(t, .022), shape(t + .085, .013), .91)
    triangle(shape(t, -.022), shape(t + .085, .013), shape(t + .085, -.013), .91)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function crownGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 2)
  const vertices = geometry.attributes.position
  const colors = []
  const color = new THREE.Color()
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
    const shape = noise.noise(x * 3.6, y * 3.6, z * 3.6)
    const scale = 1 + shape * .39 + noise.noise(x * 7.7, y * 7.7, z * 7.7) * .1
    vertices.setXYZ(i, x * scale, y * scale, z * scale)
    color.setScalar(.74 + shape * .25 + y * .15)
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

export function buildForest(scene, collision, inClearing, groundHeight) {
  const random = randomSource(2934)
  const group = new THREE.Group()
  group.name = 'Tropical forest'
  scene.add(group)

  const near = [
    [-19, 29, .95, true], [5.5, 29, 1.15, true], [8, 17, .88, false], [-8, 13, .84, true],
    [7, 6, .93, false], [-16, -7, .8, true], [16, -7, .8, false], [-16, -21, 1, false], [16, -21, 1, true],
    [-20.1, 65.4, .9, false], [-35, 79, 1.04, false], [34, 55, .88, false],
    [4.5, 60, .72, true], [3.8, 80.8, .91, false], [-4.8, 50.4, 1, true],
  ]
  const background = []
  for (let i = 0; i < 39 * 39; i++) {
    const x = (i % 39 - 19 + (random() - .5) * .86) * 6.7
    const z = (Math.floor(i / 39) - 19 + (random() - .5) * .86) * 6.7
    if (inClearing(x, z) || Math.hypot(x - 23, (z + 119) * 1.2) < 28) continue
    const grove = noise.noise(x * .049, z * .049, .29)
    if (grove < -.27 && random() > .42) continue
    const size = .68 + random() * .80
    const tree = [x, z, size, random() < .18]
    const layer = Math.max(Math.abs(x), Math.abs(z)) > 54 ? background : near
    if (layer === near && near.some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.1)) continue
    layer.push(tree)
  }

  const color = new THREE.Color()
  const dummy = new THREE.Object3D()
  function instance(mesh, index, x, y, z, sx, sy, sz, yaw = 0, lean = 0, pitch = 0) {
    dummy.rotation.set(pitch, yaw, lean, 'YXZ')
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  }

  const bark = material(0xffffff, { roughness: .97, map: forestSurface('bark') })
  useSurfaceRelief(bark, .11)
  const foliage = material(0xffffff, { vertexColors: true, roughness: .92, map: forestSurface('leaves') })
  const distantFoliage = material(0xffffff, { vertexColors: true, roughness: .94 })
  const frondMaterial = material(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .92 })
  const trunkShape = new THREE.CylinderGeometry(.12, .26, 1, 8, 1)
  const frond = palmFrond()
  const canopyShape = crownGeometry()
  const distanceShape = new THREE.IcosahedronGeometry(1, 1)
  const distantColors = new Float32Array(distanceShape.attributes.position.count * 3)
  distantColors.fill(1)
  distanceShape.setAttribute('color', new THREE.BufferAttribute(distantColors, 3))

  function buildLayer(trees, distant) {
    const palmCount = trees.filter(tree => tree[3]).length
    const trunks = new THREE.InstancedMesh(trunkShape, bark, trees.length)
    const crowns = new THREE.InstancedMesh(distant ? distanceShape : canopyShape,
      distant ? distantFoliage : foliage, (trees.length - (distant ? 0 : palmCount)) * (distant ? 2 : 5))
    const leaves = distant ? null : new THREE.InstancedMesh(frond, frondMaterial, palmCount * 9)
    const branches = distant ? null : new THREE.InstancedMesh(trunkShape, bark, (trees.length - palmCount) * 3)
    let crownIndex = 0
    let frondIndex = 0
    let branchIndex = 0
    const branchDirection = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    trees.forEach(([x, z, size, palm], index) => {
      const height = (palm ? 6.6 : 6.0) * size
      const base = groundHeight(x, z)
      const lean = (random() - .5) * (palm ? .17 : .08)
      const yaw = random() * fullTurn
      const topX = x - Math.sin(lean) * height * .5
      instance(trunks, index, x, height * .5 + base, z, size, height, size, 0, lean)
      const barkHue = .065 + random() * .045
      const barkLightness = .21 + random() * .08
      trunks.setColorAt(index, color.setHSL(barkHue, .27, barkLightness))
      if (Math.max(Math.abs(x), Math.abs(z)) < 86 && collision) {
        collision.add(x, height * .5 + base, z, size * .49, height, size * .49)
      }
      if (palm && leaves) {
        for (let i = 0; i < 9; i++) {
          const tilt = i > 6 ? -.32 : (random() - .5) * .35
          instance(leaves, frondIndex, topX, base + height, z, size * (.77 + random() * .18), size,
            size * (.75 + random() * .45), yaw + i * 2.4, 0, tilt)
          leaves.setColorAt(frondIndex++, color.setHSL(.23 + random() * .055, .54, .23 + random() * .09))
        }
      } else {
        const count = distant ? 2 : 5
        for (let i = 0; i < count; i++) {
          const a = yaw + i * 2.4
          const ring = i === 0 ? 0 : (distant ? 1.95 : 1.51) * size
          const spread = size * ((distant ? 2.13 : 1.75) + random() * .95)
          instance(crowns, crownIndex, topX + Math.cos(a) * ring,
            base + height + size * (i === 0 ? 1.03 : random() * .75), z + Math.sin(a) * ring,
            spread, spread * (.56 + random() * .27), spread * .86, a)
          crowns.setColorAt(crownIndex++, color.setHSL(.235 + random() * .062, .38 + random() * .16, .16 + random() * .10))
          if (branches && i > 0 && i < 4) {
            branchDirection.set(Math.cos(a) * ring, height * .38, Math.sin(a) * ring)
            dummy.position.set(topX + branchDirection.x * .5, base + height * .81, z + branchDirection.z * .5)
            dummy.scale.set(size * .62, branchDirection.length(), size * .62)
            dummy.quaternion.setFromUnitVectors(up, branchDirection.normalize())
            dummy.updateMatrix()
            branches.setMatrixAt(branchIndex, dummy.matrix)
            branches.setColorAt(branchIndex++, color.setHSL(barkHue, .29, barkLightness * .96))
          }
        }
      }
    })
    trunks.castShadow = !distant
    crowns.castShadow = !distant
    trunks.receiveShadow = crowns.receiveShadow = true
    group.add(trunks, crowns)
    if (branches) {
      branches.castShadow = true
      branches.receiveShadow = true
      group.add(branches)
    }
    if (leaves) {
      leaves.castShadow = true
      leaves.receiveShadow = true
      group.add(leaves)
    }
  }
  buildLayer(background, true)
  buildLayer(near, false)

  // Low tangled foliage fills the space between the canopy and ground without covering the path.
  const shrubs = new THREE.InstancedMesh(distanceShape, foliage, 250)
  let count = 0
  for (let attempt = 0; attempt < 700 && count < shrubs.count; attempt++) {
    const x = (random() - .5) * 145
    const z = (random() - .5) * 140
    if (inClearing(x, z) || noise.noise(x * .10, z * .10, .41) < -.07) continue
    const scale = .46 + random() * .94
    instance(shrubs, count, x, groundHeight(x, z) + scale * .31, z, scale,
      scale * (.39 + random() * .29), scale * .81, random() * fullTurn)
    shrubs.setColorAt(count++, color.setHSL(.22 + random() * .079, .47, .17 + random() * .105))
  }
  shrubs.count = count
  shrubs.receiveShadow = true
  group.add(shrubs)

  const ferns = makeFerns()
  const edges = [[-19.8, 31.2], [-19.8, 22], [-7, 20.5], [5.4, 24], [8.4, 30.5], [5.1, 7], [-6.1, 9],
    [-20.1, 64], [-35, 74.2], [33, 60.7], [4.9, 61.5], [4.5, 82], [-23.4, 82]]
  let fernCount = 0
  for (let i = 0; i < 700 && fernCount < ferns.count; i++) {
    const [x, z] = edges[i] ?? [(random() - .5) * 129, (random() - .5) * 112]
    if (i >= edges.length && (inClearing(x, z) || noise.noise(x * .12, z * .12, .72) < -.16)) continue
    const scale = .53 + random() * .72
    instance(ferns, fernCount, x, groundHeight(x, z), z, scale, scale, scale, random() * fullTurn)
    ferns.setColorAt(fernCount++, color.setHSL(.22 + random() * .075, .49, .22 + random() * .13))
  }
  ferns.count = fernCount
  ferns.receiveShadow = true
  group.add(ferns)
  buildForestDetails(group, near, inClearing, groundHeight, bark)
}

export function buildForestRidges(scene) {
  const geo = new THREE.PlaneGeometry(100, 69, 40, 27)
  geo.rotateX(-Math.PI / 2)
  const elevation = geo.attributes.position
  const palette = []
  const color = new THREE.Color()
  for (let i = 0; i < elevation.count; i++) {
    const x = elevation.getX(i)
    const z = elevation.getZ(i)
    const falloff = Math.max(0, 1 - Math.hypot(x / 50, z / 34.5))
    const undulation = noise.noise(x * .052, z * .065, .77)
    const spur = noise.noise(x * .10, z * .12, 1.5)
    const ridge = Math.pow(falloff, .91) * (42 + 19 * undulation + 6 * spur)
    elevation.setY(i, ridge)
    color.setHSL(.32 + .059 * undulation, .24, .24 + undulation * .13 + spur * .047 + falloff * .04)
    palette.push(color.r, color.g, color.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(palette, 3))
  geo.computeVertexNormals()
  const hills = new THREE.InstancedMesh(geo, material(0xffffff, { vertexColors: true }), 24)
  const random = randomSource(294)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < hills.count; i++) {
    const row = Number(i >= 12)
    const angle = i / 12 * fullTurn + row * .21
    const range = 145 + row * 65 + random() * 17
    dummy.position.set(Math.cos(angle) * range, -.9, Math.sin(angle) * range)
    dummy.rotation.y = -angle + Math.PI / 2
    dummy.scale.set(1.26 + random() * .38, .68 + random() * .63, 1.1 + random() * .35)
    dummy.updateMatrix()
    hills.setMatrixAt(i, dummy.matrix)
    hills.setColorAt(i, color.set(row ? 0xc4dcdf : 0xd4dac4))
  }
  scene.add(hills)
}
