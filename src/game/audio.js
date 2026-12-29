import { expansionLocation } from '../world/palace-expansion.js'

import { QUARTERS_Z_OFFSET } from '../world/village-layout.js'
import { createVillageVoices } from './village-voices.js'

const volumeKey = 'sigiriya.effects-volume'
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const near = (x, z, cx, cz, width, depth) => Math.abs(x - cx) < width / 2 && Math.abs(z - cz) < depth / 2

export function groundSound({ x, z }) {
  const stone = expansionLocation(x, z) || near(x, z, 0, 15, 6.2, 30) ||
    near(x, z, 0, -14, 7.75, 25) || near(x, z, 0, -36, 16.5, 18.2) ||
    near(x, z, -13, 23 + QUARTERS_Z_OFFSET, 10, 10.2) ||
    near(x, z, -8, 29.3 + QUARTERS_Z_OFFSET, 9.9, 2.8) ||
    near(Math.abs(x), z, 21.9, 3.88, 37.6, 4) || near(Math.abs(x), z, 39, -3.4, 4.5, 10.7)
  return stone ? 'stone' : 'soil'
}

export function createGameAudio(volumeInput, voiceInput) {
  let context
  let master
  let forest
  let pond
  let filter
  let pondPan
  let speechGain
  let villageVoices
  let volume = .68
  let stepDistance = 0
  let lastEnvironmentUpdate = 0
  let active = false
  const clips = new Map()
  const right = { x: 0, z: 0 }

  try {
    const saved = localStorage.getItem(volumeKey)
    if (saved !== null && Number.isFinite(Number(saved))) volume = clamp(Number(saved), 0, 1)
  } catch {
    // Use the default on origins without persistent storage.
  }
  volumeInput.value = Math.round(volume * 100)
  volumeInput.addEventListener('input', () => {
    volume = Number(volumeInput.value) / 100
    applyVolume()
    try { localStorage.setItem(volumeKey, String(volume)) } catch { /* Session-only setting. */ }
  })
  voiceInput.addEventListener('input', () => {
    if (speechGain) set(speechGain.gain, active ? Number(voiceInput.value) / 100 : 0)
  })

  function set(parameter, value, speed = .06) {
    parameter.setTargetAtTime(value, context.currentTime, speed)
  }

  function applyVolume() {
    if (master) set(master.gain, active ? volume : 0, .055)
  }

  async function decode(name, folder = 'audio') {
    const url = new URL(`assets/${folder}/${name}.wav`, new URL(import.meta.env.BASE_URL, window.location.href))
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Audio request failed (${response.status})`)
    return context.decodeAudioData(await response.arrayBuffer())
  }

  async function loop(name, output) {
    const buffer = await decode(name)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(output)
    source.start()
  }

  function unlock() {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext
    if (!AudioContext) return
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {})
      return
    }
    try { context = new AudioContext() } catch { return }
    master = context.createGain()
    master.gain.value = active ? volume : 0
    master.connect(context.destination)
    speechGain = context.createGain()
    speechGain.gain.value = active ? Number(voiceInput.value) / 100 : 0
    speechGain.connect(context.destination)
    villageVoices = createVillageVoices(context, speechGain, master, decode)
    villageVoices.setActive(active)
    filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 6900
    filter.connect(master)
    forest = context.createGain()
    forest.gain.value = 0
    forest.connect(filter)
    pond = context.createGain()
    pond.gain.value = 0
    pondPan = context.createStereoPanner()
    pond.connect(pondPan).connect(master)
    loop('forest', forest).catch(error => console.warn('Forest ambience unavailable.', error))
    loop('pond', pond).catch(error => console.warn('Pond ambience unavailable.', error))
    for (const name of ['soil', 'stone', 'jump', 'land', 'gate', 'paper', 'select']) {
      decode(name).then(buffer => clips.set(name, buffer)).catch(error => console.warn(`Sound unavailable: ${name}`, error))
    }
    context.resume().catch(() => {})
  }

  function cue(name, { gain = .6, rate = 1, pan = 0 } = {}) {
    const buffer = clips.get(name)
    if (!active || context?.state !== 'running' || !buffer) return
    const source = context.createBufferSource()
    const envelope = context.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    envelope.gain.value = gain
    source.connect(envelope)
    if (pan) {
      const stereo = context.createStereoPanner()
      stereo.pan.value = clamp(pan, -1, 1)
      envelope.connect(stereo).connect(master)
    } else envelope.connect(master)
    source.start()
  }

  return {
    get villageVoices() { return villageVoices },
    unlock,
    cue,
    setActive(next) {
      if (next === active) return
      active = next
      applyVolume()
      if (speechGain) set(speechGain.gain, next ? Number(voiceInput.value) / 100 : 0)
      villageVoices?.setActive(next)
      if (!active) stepDistance = 0
    },
    resetSteps() { stepDistance = 0 },
    travel(state, position) {
      const surface = groundSound(position)
      if (state.tookOff) cue('jump', { gain: .55, rate: 1 + Math.random() * .065 })
      if (state.landed) {
        cue('land', { gain: .55, rate: .97 + Math.random() * .09 })
        cue(surface, { gain: .22, rate: .91 })
        stepDistance = 0
        return
      }
      if (!state.grounded || state.speed < .25) {
        stepDistance = 0
        return
      }
      stepDistance += state.distance
      const stride = state.running ? 1.84 : 1.48
      if (stepDistance < stride) return
      stepDistance %= stride
      cue(surface, { gain: state.running ? .66 : .52, rate: .91 + Math.random() * .19,
        pan: Math.random() < .5 ? -.12 : .12 })
    },
    environment(position, camera, dialogue) {
      if (!forest || !active || context.currentTime - lastEnvironmentUpdate < .075) return
      lastEnvironmentUpdate = context.currentTime
      const { x, z } = position
      const indoors = near(x, z, -13, 23 + QUARTERS_Z_OFFSET, 10, 10) || near(x, z, 0, -36, 17, 15.5) ||
        near(x, z, 0, -72, 41, 19) || near(Math.abs(x), z, 39, -27, 22, 31)
      set(forest.gain, (indoors ? .20 : .56) * (dialogue ? .68 : 1), .19)
      set(filter.frequency, indoors ? 2000 : 7800, .18)
      const dx = (x < 0 ? -10 : 10) - x
      const dz = -14 - z
      const distance = Math.hypot(dx, dz)
      const proximity = clamp(1 - Math.max(0, distance - 3) / 13, 0, 1)
      right.x = camera.matrixWorld.elements[0]
      right.z = camera.matrixWorld.elements[2]
      set(pond.gain, proximity * proximity * (dialogue ? .23 : .39), .16)
      set(pondPan.pan, clamp((dx * right.x + dz * right.z) / Math.max(distance, 1), -.9, .9))
    },
  }
}
