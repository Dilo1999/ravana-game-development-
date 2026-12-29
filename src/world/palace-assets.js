import * as THREE from 'three'
import { loadModel } from '../game/models.js'
import { atVillageHome, QUARTERS_Z_OFFSET } from './village-layout.js'

const assets = [
  { key: 'throne', slug: 'royal-throne', origin: [0, 0, -40.8] },
  { key: 'hall', slug: 'throne-hall', origin: [0, 0, -36] },
  { key: 'gate', slug: 'palace-gate', origin: [0, 0, 0],
    props: [[-4.02, .77, .45, .94, 1.54, .95], [4.02, .77, .45, .94, 1.54, .95]] },
  { key: 'courtyard', slug: 'royal-courtyard', origin: [0, 0, -14] },
  { key: 'quarters', slug: 'abhaya-quarters', origin: atVillageHome([-13, 0, 23]),
    props: [[-9.55, .46, 20.10 + QUARTERS_Z_OFFSET, 1.27, .92, .83],
      [-16.78, .317, 25.36 + QUARTERS_Z_OFFSET, 1.29, .634, .76]] },
]

export async function installPalaceAssets(scene, palace, gate, collision, onProgress) {
  const staging = new THREE.Group()
  let settled = 0
  let fallbackCount = 0
  const assetBase = new URL(import.meta.env.BASE_URL, window.location.href)
  onProgress(settled, assets.length, fallbackCount)

  await Promise.all(assets.map(async ({ key, slug, origin, props }) => {
    let model
    try {
      const url = new URL(`assets/models/palace/${slug}.glb`, assetBase)
      const result = await loadModel(staging, url.href, {
        position: new THREE.Vector3(...origin),
        signal: AbortSignal.timeout(15000),
      })
      model = result.scene
      if (!new THREE.Box3().setFromObject(model).isEmpty()) {
        if (key === 'gate') gate.installVisuals(model)
        model.name = slug
        scene.add(model)
        for (const bounds of props ?? []) collision.add(...bounds)
        palace.removeFallback(key)
      } else {
        throw new Error('Model contains no visible geometry')
      }
    } catch (error) {
      model?.removeFromParent()
      fallbackCount++
      console.warn(`Using the procedural ${slug} model.`, error)
    } finally {
      onProgress(++settled, assets.length, fallbackCount)
    }
  }))
}
