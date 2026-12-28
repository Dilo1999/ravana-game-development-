import * as THREE from 'three'
import { createAvatar } from '../player/avatar.js'
import { loadModel } from './models.js'

export function createNPC(scene, config) {
  const root = new THREE.Group()
  root.position.set(...config.position)
  root.rotation.y = config.yaw ?? Math.PI
  root.scale.setScalar(config.size ?? 1)
  const avatar = createAvatar(config)
  avatar.idle(config.phase ?? 0, false, config.role === 'king')
  root.add(avatar.root)
  scene.add(root)
  let mixer
  let animations = {}
  let currentClip

  function distanceTo(position) {
    if (Math.abs(position.y - root.position.y) > 1.55) return Infinity
    return Math.hypot(position.x - root.position.x, position.z - root.position.z)
  }

  return {
    id: config.id,
    root,
    distanceTo,
    canSpeakTo(position) { return distanceTo(position) <= (config.range ?? 2.75) },
    animate(time, dt, talking) {
      avatar.idle(time + (config.phase ?? 0), talking, config.role === 'king')
      if (!mixer) return
      const requested = talking && animations.talk ? animations.talk : animations.idle
      if (requested && requested !== currentClip) {
        currentClip?.fadeOut(0.2)
        currentClip = requested.reset().fadeIn(0.2).play()
      }
      mixer.update(dt)
    },
    async replaceModel(url, { idle = 'Idle', talk = 'Talk', ...transform } = {}) {
      const model = await loadModel(root, url, transform)
      mixer = new THREE.AnimationMixer(model.scene)
      animations = Object.fromEntries(model.animations
        .filter(clip => clip.name === idle || clip.name === talk)
        .map(clip => [clip.name === idle ? 'idle' : 'talk', mixer.clipAction(clip)]))
      avatar.root.visible = false
    },
  }
}

export function populateNPCs(scene) {
  const configs = [
    { id: 'messenger', role: 'messenger', position: [-10.6, 0, 31.25], yaw: -1.52, garment: 0xe2c593, trim: 0x396a51 },
    { id: 'guard', role: 'guard', position: [3.05, 0, 2.3], trim: 0x284857, garment: 0x9a805f, size: 1.06, phase: 0.8 },
    { id: 'ravana', role: 'king', position: [0, 0.61, -41.1], skinTone: 0x996144, trim: 0x822b38, garment: 0xcba24f, size: 1.08 },
    { id: 'commander', role: 'commander', position: [3.18, 0, -40.7], trim: 0x44354e, garment: 0x675155, size: 1.12, phase: 1.4 },
  ]
  return Object.fromEntries(configs.map(config => [config.id, createNPC(scene, config)]))
}

export function nearestNPC(npcs, position) {
  let nearest = null
  for (const npc of Object.values(npcs)) {
    if (npc.canSpeakTo(position) && (!nearest || npc.distanceTo(position) < nearest.distanceTo(position))) {
      nearest = npc
    }
  }
  return nearest
}
