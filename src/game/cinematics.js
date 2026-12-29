import * as THREE from 'three'
import { dialogues } from '../story/dialogues.js'
import { openingShots, voiceOver } from '../story/cinematics.js'
import { npcNames } from '../story/missions.js'

const vector = values => new THREE.Vector3(...values)

export function createCinematics(camera, player, npcs, view, onFinish, voiceVolume) {
  let sequence = null
  let lineIndex = 0
  let time = 0
  let auto = true
  let clip = null
  let voiceFailed = false
  let volume = .9
  let shot
  const previous = new THREE.Vector3()
  const previousLook = new THREE.Vector3()
  const travel = new THREE.Vector3()
  const look = new THREE.Vector3()
  const volumeKey = 'sigiriya.voice-volume'
  try {
    const saved = localStorage.getItem(volumeKey)
    if (saved !== null && Number.isFinite(Number(saved))) volume = THREE.MathUtils.clamp(Number(saved), 0, 1)
  } catch {
    // The slider still works for this session.
  }
  voiceVolume.value = Math.round(volume * 100)
  voiceVolume.addEventListener('input', () => {
    volume = Number(voiceVolume.value) / 100
    if (clip) clip.volume = volume
    try { localStorage.setItem(volumeKey, String(volume)) } catch { /* Session-only setting. */ }
  })

  function frameFor(speaker) {
    if (sequence === 'opening') return openingShots[lineIndex]
    if (sequence === 'audience' && lineIndex >= 6 && lineIndex <= 8) {
      return { from: [1.45, 2.93, -38.25], to: [0.76, 2.52, -39.1], target: [0, 1.92, -40.48] }
    }
    const actor = speaker === 'abhaya' ? player.position : npcs[speaker].root.position
    const { x, y, z } = actor
    const modelReady = speaker === 'abhaya' ? player.visual.loaded : npcs[speaker].visual.loaded
    let height = speaker === 'ravana' ? (modelReady ? 1.60 : 1.83) : 1.64
    if (modelReady && ['guard', 'commander'].includes(speaker)) height += 0.12
    if (sequence === 'audience') {
      if (speaker === 'abhaya') {
        return { from: [x - 2.1, 2.08, z - 1.9], to: [x - 1.55, 1.97, z - 1.66], target: [x, y + height, z] }
      }
      return { from: [x + 1.3, y + 2.08, z + 3], to: [x + 0.87, y + 1.99, z + 2.48], target: [x, y + height, z] }
    }
    const other = speaker === 'abhaya' ? npcs[sequence].root.position : player.position
    const dx = other.x - x
    const dz = other.z - z
    const length = Math.max(0.01, Math.hypot(dx, dz))
    const frontX = dx / length
    const frontZ = dz / length
    return {
      from: [x + frontX * 1.45 + frontZ * 0.87, y + 1.99, z + frontZ * 1.45 - frontX * 0.87],
      to: [x + frontX * 1.25 + frontZ * 0.68, y + 1.93, z + frontZ * 1.25 - frontX * 0.68],
      target: [x, y + height, z],
    }
  }

  function stopAudio() {
    if (clip) {
      clip.pause()
      clip.removeAttribute('src')
      clip.load()
    }
    clip = null
    voiceFailed = false
  }

  function playVoice() {
    const activeClip = clip
    activeClip?.play().catch(() => {
      if (clip === activeClip) voiceFailed = true
    })
  }

  function showLine() {
    stopAudio()
    time = 0
    const line = dialogues[sequence][lineIndex]
    shot = frameFor(line.speaker)
    previous.copy(camera.position)
    previousLook.copy(look)
    const audioPath = voiceOver[sequence]?.[lineIndex]
    if (audioPath) {
      clip = new Audio(new URL(audioPath, new URL(import.meta.env.BASE_URL, window.location.href)).href)
      clip.volume = volume
      playVoice()
    }
    view.line(line, npcNames[line.speaker], lineIndex + 1 === dialogues[sequence].length)
  }

  function finish(skipped = false) {
    if (!sequence) return
    const finished = sequence
    sequence = null
    stopAudio()
    view.close()
    onFinish(finished, skipped)
  }

  function next() {
    if (!sequence) return
    lineIndex++
    if (lineIndex === dialogues[sequence].length) finish()
    else showLine()
  }

  return {
    get id() { return sequence },
    get speaker() { return sequence ? dialogues[sequence][lineIndex].speaker : null },
    get presentingMap() { return sequence === 'audience' && lineIndex >= 6 && lineIndex <= 8 },
    motionFor(actor) {
      if (sequence === 'audience') {
        if (actor === 'abhaya' && lineIndex === 0 && time < 1.25) return 'Bow'
        if (actor === 'ravana' && lineIndex >= 6 && lineIndex <= 8) return 'PresentMap'
        if (actor === 'commander' && lineIndex === 4 && time < 1.27) return 'SuspiciousLook'
        if (actor === 'commander' && lineIndex === 15 && time < 1.03) return 'RoyalSalute'
      }
      if (sequence === 'guard' && actor === 'guard' && lineIndex === 0 && time < 0.76) return 'BlockPath'
      if (sequence === 'messenger' && actor === 'messenger' && lineIndex === 0 && time < 1.32) return 'PresentScroll'
      return undefined
    },
    expressionFor(actor) {
      if (sequence === 'audience' && actor === 'commander' && lineIndex === 4) return 'Concerned'
      if (sequence === 'messenger' && actor === 'messenger' && lineIndex === 0) return 'Concerned'
      if (sequence === 'guard' && actor === 'guard' && lineIndex === 0) return 'Angry'
      return undefined
    },
    start(id) {
      sequence = id
      auto = id === 'opening'
      lineIndex = 0
      camera.getWorldDirection(look).multiplyScalar(6).add(camera.position)
      view.open(id, auto)
      showLine()
      if (id === 'opening') {
        previous.fromArray(shot.from)
        previousLook.fromArray(shot.target)
      }
    },
    update(dt) {
      if (!sequence) return
      time += dt
      const transition = THREE.MathUtils.smoothstep(time, 0, sequence === 'opening' ? 1.35 : 0.72)
      const drift = THREE.MathUtils.smoothstep(time, 0, shot.seconds ?? 5.4)
      travel.fromArray(shot.from).lerp(vector(shot.to), drift).lerp(previous, 1 - transition)
      look.fromArray(shot.target).lerp(previousLook, 1 - transition)
      camera.position.copy(travel)
      camera.lookAt(look)
      const textDuration = Math.max(3, dialogues[sequence][lineIndex].text.length / 18 + 1.2)
      const minimum = shot.seconds ?? textDuration
      const voiceDuration = Number.isFinite(clip?.duration) ? clip.duration : 0
      const waitingForVoice = clip && !clip.ended && !voiceFailed && !clip.error &&
        time < Math.max(minimum, voiceDuration) + 4
      if (auto && time >= minimum && !waitingForVoice) next()
    },
    next,
    skip() {
      if (sequence === 'opening' && dialogues.opening[lineIndex].speaker !== 'title') {
        lineIndex = dialogues.opening.length - 1
        showLine()
        auto = true
        view.auto(true)
      } else if (sequence === 'opening' || sequence === 'audience') finish(true)
    },
    toggleAuto() {
      auto = !auto
      view.auto(auto)
    },
    pause() { clip?.pause() },
    resume() { playVoice() },
    cancel() {
      sequence = null
      stopAudio()
      view.close()
    },
  }
}
