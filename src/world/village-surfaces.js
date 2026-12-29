import * as THREE from 'three'
import { randomSource } from './geometry.js'

export function thatchMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const random = randomSource(8409)
  ctx.fillStyle = '#ae935d'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 4800; i++) {
    const x = random() * 256
    const y = random() * 256
    const length = 8 + random() * 57
    ctx.strokeStyle = i % 3 ? '#e6c68b72' : '#402c1666'
    ctx.lineWidth = .32 + random() * 1.08
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (random() - .5) * 5, y + length * .64, x + (random() - .5) * 7, y + length)
    ctx.stroke()
  }
  for (const y of [36, 102, 169, 232]) {
    const gradient = ctx.createLinearGradient(0, y - 6, 0, y + 12)
    gradient.addColorStop(0, '#402b1600')
    gradient.addColorStop(.45, '#4d371b61')
    gradient.addColorStop(1, '#4d371b00')
    ctx.fillStyle = gradient
    ctx.fillRect(0, y - 6, 256, 18)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

export function villageRoof(shortRidge) {
  const ridge = shortRidge ? .13 : .31
  const points = [], uv = [], indices = []
  const segments = 12
  const rows = 5
  for (const side of [-1, 1]) {
    const offset = points.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const z = side * (.5 * (1 - t) + .005)
      const y = t * .97 + .09 * t * (1 - t)
      for (let i = 0; i <= segments; i++) {
        const u = i / segments
        const feather = (1 - t) * (.009 * Math.sin(i * 3.8 + side) + .012 * Math.sin(i * 1.78))
        const x = (u - .5) * (1 - t * (1 - ridge) * 2)
        // The hip angles in toward a long ridge, with a small irregular eave.
        const halfWidth = .5 + (ridge - .5) * t
        points.push((u - .5) * 2 * halfWidth, y + feather + .011 * Math.sin(x * 11), z)
        uv.push((u - .5) * halfWidth * 5 + .5, t * 1.65)
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < segments; i++) {
      const a = offset + j * (segments + 1) + i
      const b = a + segments + 1
      if (side > 0) indices.push(a, a + 1, b, b, a + 1, b + 1)
      else indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  for (const sign of [-1, 1]) {
    const a = points.length / 3
    points.push(sign * .5, 0, -.505, sign * .5, 0, .505, sign * ridge, .97, 0)
    uv.push(0, 0, 2, 0, 1, 1.65)
    if (sign < 0) indices.push(a, a + 1, a + 2)
    else indices.push(a, a + 2, a + 1)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function gardenLeaves() {
  const points = [], uv = [], indices = []
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4
    const a = points.length / 3
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const p = (forward, side, height) => [cos * forward - sin * side, height, sin * forward + cos * side]
    points.push(...p(0, 0, .12), ...p(.56, .19, .47), ...p(.65, 0, .65),
      ...p(.57, -.19, .47), ...p(1.02, 0, .36))
    uv.push(.5, 0, 0, .5, .5, .6, 1, .5, .5, 1)
    indices.push(a,a+1,a+2,a,a+2,a+3,a+2,a+1,a+4,a+2,a+4,a+3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
