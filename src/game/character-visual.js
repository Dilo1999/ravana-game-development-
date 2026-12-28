import * as THREE from 'three'
import { loadModel } from './models.js'

const onceClips = new Set(['Jump', 'Land', 'Bow', 'AllowEntry', 'PresentMap', 'PresentScroll', 'BlockPath'])

export function createCharacterVisual(root, fallback, idle = 'Idle') {
  let model
  let mixer
  let current
  let state = idle
  const clips = new Map()
  const faces = []
  let elapsed = 0
  let loadTask

  function play(name, speed, immediate = false) {
    const clip = clips.get(name) ?? clips.get(idle)
    if (!clip || !mixer) return
    if (current?.getClip() !== clip || immediate) {
      const outgoing = current
      current = mixer.clipAction(clip)
      if (outgoing && outgoing !== current) {
        if (immediate) outgoing.stop()
        else outgoing.fadeOut(0.16)
      }
      current.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed)
      current.setLoop(onceClips.has(clip.name) ? THREE.LoopOnce : THREE.LoopRepeat, Infinity)
      current.clampWhenFinished = onceClips.has(clip.name)
      if (outgoing && outgoing !== current && !immediate) current.fadeIn(0.16)
      current.play()
    }
    current.setEffectiveTimeScale(speed)
  }

  return {
    get loaded() { return Boolean(model) },
    get state() { return state },
    get model() { return model },
    load(slug, required = [idle]) {
      loadTask ??= (async () => {
        const stage = new THREE.Group()
        const base = new URL(import.meta.env.BASE_URL, window.location.href)
        const url = new URL(`assets/models/characters/${slug}.glb`, base)
        const loaded = await loadModel(stage, url.href, { signal: AbortSignal.timeout(15000) })
        let bones = 0
        const morphs = []
        loaded.scene.traverse(object => {
          if (object.isSkinnedMesh) {
            // The standing bind bounds may not include seated limbs or dialogue poses.
            object.frustumCulled = false
            bones = Math.max(bones, object.skeleton.bones.length)
          }
          if (object.morphTargetInfluences && object.morphTargetDictionary) {
            object.morphTargetInfluences.fill(0)
            morphs.push(object)
          }
        })
        const available = new Map(loaded.animations.map(clip => [clip.name, clip]))
        if (bones < 30 || required.some(name => !available.has(name))) {
          throw new Error(`Invalid rig or missing animation clips in ${slug}`)
        }
        for (const [name, clip] of available) clips.set(name, clip)
        faces.push(...morphs)
        model = loaded.scene
        model.name = `Character · ${slug}`
        root.add(model)
        mixer = new THREE.AnimationMixer(model)
        play(state, 1)
        mixer.update(0)
        fallback.visible = false
      })().catch(error => {
        loadTask = undefined
        throw error
      })
      return loadTask
    },
    reset() {
      state = idle
      mixer?.stopAllAction()
      current = null
      play(idle, 1, true)
      mixer?.update(0)
    },
    update(dt, name = idle, { speed = 1, talking = false, expression } = {}) {
      state = name
      if (!mixer) return
      elapsed += dt
      play(name, speed)
      mixer.update(dt)
      const blinkPhase = elapsed % 4.71
      const blink = blinkPhase < 0.16 ? Math.sin(Math.PI * blinkPhase / 0.16) : 0
      const mouth = talking ? 0.13 + 0.62 * Math.abs(Math.sin(elapsed * 11.4)) ** 1.8 : 0
      for (const face of faces) {
        const { morphTargetDictionary: indices, morphTargetInfluences: values } = face
        if (indices.Blink !== undefined) values[indices.Blink] = blink
        const mouthIndex = indices.MouthOpen
        if (mouthIndex !== undefined) values[mouthIndex] = THREE.MathUtils.damp(values[mouthIndex], mouth, 20, dt)
        for (const name of ['Concerned', 'Smile', 'Angry']) {
          const index = indices[name]
          if (index !== undefined) values[index] = THREE.MathUtils.damp(values[index], expression === name ? 0.58 : 0, 9, dt)
        }
      }
    },
    socket(name) {
      return model?.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(`Socket.${name}`)) ?? null
    },
  }
}
