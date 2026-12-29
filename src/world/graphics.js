import * as THREE from 'three'

export const graphicsProfiles = {
  mobile: { pixelRatio: 1, pixelBudget: 1_600_000, anisotropy: 2, shadowSize: 1024, shadowExtent: 25, shadowRate: 12 },
  desktop: { pixelRatio: 1.65, pixelBudget: 4_000_000, anisotropy: 8, shadowSize: 2048, shadowExtent: 34, shadowRate: 30 },
  ultra: { pixelRatio: 2, pixelBudget: 8_300_000, anisotropy: 16, shadowSize: 4096, shadowExtent: 38, shadowRate: 30 },
}

export function filterSurfaceTextures(scene, anisotropy) {
  scene.traverse(object => {
    if (!object.material) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const surface of materials) {
      for (const texture of [surface.map, surface.normalMap, surface.bumpMap, surface.roughnessMap]) {
        if (!texture?.generateMipmaps || texture.anisotropy === anisotropy) continue
        texture.anisotropy = anisotropy
        texture.needsUpdate = true
      }
    }
  })
}

export function createSkyLighting(horizon, zenith) {
  const width = 128, height = 64
  const data = new Uint8Array(width * height * 4)
  const color = new THREE.Color()
  const ground = new THREE.Color(0x676851)
  for (let y = 0; y < height; y++) {
    const elevation = Math.sin(((y + .5) / height - .5) * Math.PI)
    for (let x = 0; x < width; x++) {
      const angle = ((x + .5) / width - .5) * Math.PI * 2
      color.copy(horizon).lerp(elevation < 0 ? ground : zenith, Math.sqrt(Math.abs(elevation)))
      const clouds = Math.sin(angle * 3 + elevation * 11) * Math.cos(angle * 2 - elevation * 8)
      color.lerp(horizon, Math.max(0, clouds) * Math.max(0, elevation) * .42)
      const i = (y * width + x) * 4
      data.set([color.r * 255, color.g * 255, color.b * 255, 255], i)
    }
  }
  const texture = new THREE.DataTexture(data, width, height)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function useSurfaceRelief(surface, depth) {
  const bump = surface.map.clone()
  bump.colorSpace = THREE.NoColorSpace
  bump.needsUpdate = true
  surface.bumpMap = bump
  surface.bumpScale = depth
}

export function createWaterNormals() {
  const size = 96
  const data = new Uint8Array(size * size * 4)
  const normal = new THREE.Vector3()
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size * 2 * Math.PI
      const v = y / size * 2 * Math.PI
      const a = Math.cos(2 * u + v)
      const b = Math.cos(u - 3 * v)
      const c = Math.cos(5 * u + 4 * v)
      normal.set(-.24 * a - .06 * b - .075 * c, -.12 * a + .18 * b - .06 * c, 1).normalize()
      const i = (y * size + x) * 4
      data.set([(normal.x + 1) * 127.5, (normal.y + 1) * 127.5, (normal.z + 1) * 127.5, 255], i)
    }
  }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(2.4, 3.2)
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
