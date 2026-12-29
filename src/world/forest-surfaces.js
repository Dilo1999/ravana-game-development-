import * as THREE from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { material, randomSource } from './geometry.js'

const noise = new ImprovedNoise()

export function forestSurface(kind) {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const random = randomSource(kind === 'bark' ? 67 : 190)
  const palette = kind === 'stone' ? [1, .96, .87] : kind === 'bark' ? [1, .91, .79] : [.96, 1, .88]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size * Math.PI * 2
      const v = y / size * Math.PI * 2
      const ripple = noise.noise(Math.cos(u) * 2, Math.sin(u) * 2, Math.cos(v) + Math.sin(v))
      const detail = kind === 'bark'
        ? Math.cos(u * 46 + ripple * 3) * .28 + noise.noise(u * 9, v * .29, .4) * .67
        : kind === 'stone'
          ? noise.noise(u * 2.2, v * 11, .85) * .56 + Math.sin(v * 28 + ripple * 4) * .11
          : noise.noise(u * 10, v * 7.2, .6) * .66 + Math.sin(u * 37 + v * 31) * .10
      const value = THREE.MathUtils.clamp(210 + 60 * ripple + detail * 126 + (random() - .5) * 24, 65, 254)
      const offset = (y * size + x) * 4
      data.set([value * palette[0], value * palette[1], value * palette[2], 255], offset)
    }
  }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.colorSpace = THREE.SRGBColorSpace
  map.needsUpdate = true
  return map
}

export function makeFerns() {
  const points = []
  const shade = []
  const color = new THREE.Color()
  const random = randomSource(941)
  function triangle(a, b, c, lightness) {
    points.push(...a, ...b, ...c)
    color.setRGB(lightness * .81, lightness, lightness * .73)
    for (let i = 0; i < 3; i++) shade.push(color.r, color.g, color.b)
  }
  for (let f = 0; f < 6; f++) {
    const angle = f * 2.4
    const length = .7 + random() * .65
    const rise = .36 + random() * .28
    const point = (t, offset = 0) => [
      Math.cos(angle) * t * length + Math.sin(angle) * offset,
      Math.sin(t * 2.03) * rise + t * .12,
      Math.sin(angle) * t * length - Math.cos(angle) * offset,
    ]
    const stem = point(.1)
    triangle([0, .02, 0], point(.99, .012), point(.98, -.016), .76)
    for (let i = 0; i < 7; i++) {
      const t = .14 + i * .10
      const width = .22 * Math.sin(Math.PI * t)
      for (const sign of [-1, 1]) {
        const tip = point(t + .15, sign * width)
        const base = i === 0 ? stem : point(t)
        triangle(base, point(t + .079, sign * width * .55), tip, .88)
        triangle(base, tip, point(t + .06), .72)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3))
  geo.computeVertexNormals()
  const surface = material(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: .9 })
  return new THREE.InstancedMesh(geo, surface, 190)
}
