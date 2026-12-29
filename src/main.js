import './style.css'
import * as THREE from 'three'
import { lightWorld } from './world/atmosphere.js'
import { createCollisionWorld } from './world/collision.js'
import { buildLandscape } from './world/landscape.js'
import { buildPalace, describeLocation } from './world/palace.js'
import { buildPalaceExpansion, expansionLocation } from './world/palace-expansion.js'
import { buildVillage } from './world/village.js'
import { filterSurfaceTextures, graphicsProfiles } from './world/graphics.js'
import { villageLocation } from './world/village-layout.js'
import { populateVillage } from './game/village-life.js'
import { installPalaceAssets } from './world/palace-assets.js'
import { createGate } from './world/gate.js'
import { createWaypoint } from './world/waypoint.js'
import { createAncientMap } from './world/ancient-map.js'
import { createPlayer } from './player/controller.js'
import { setupInput } from './game/input.js'
import { createGameAudio } from './game/audio.js'
import { createMissionLog, inside } from './game/missions.js'
import { populateNPCs, nearestNPC } from './game/npcs.js'
import { createCinematics } from './game/cinematics.js'
import { cinematicView, el, prepareCompletion, renderMission } from './game/ui.js'
import { mapItem, missions, npcNames, quarters, throneApproach } from './story/missions.js'

const viewport = el('viewport')
const menu = el('menu')
const handover = el('handover')
const confirmReset = el('confirm')
const completion = el('completion')
const handoverArea = [-3, 3, -40.1, -36.7]

function showError(message) {
  el('game').classList.add('graphics-unavailable')
  el('error').textContent = message
  el('error').hidden = false
  el('start').disabled = true
  el('new-game').hidden = true
  el('pause').hidden = true
}

function boot() {
  const canvas = document.createElement('canvas')
  const preferredContext = canvas.getContext('webgl2', { antialias: true })
  const context = preferredContext ?? canvas.getContext('webgl2', { antialias: false })
  if (!context) {
    showError('This browser could not start WebGL 2. In Chrome or Edge, open Settings → System, enable graphics acceleration, then relaunch the browser and open the game again.')
    return
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  viewport.append(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(58, 1, 0.06, 420)
  const collision = createCollisionWorld()
  const lighting = lightWorld(scene)
  const palace = buildPalace(scene, collision)
  buildPalaceExpansion(scene, collision)
  const village = buildVillage(scene, collision)
  buildLandscape(scene, collision)
  const animateVillage = populateVillage(scene, village.fire)
  const gate = createGate(scene, collision)
  const npcs = populateNPCs(scene)
  const player = createPlayer(scene, camera, collision)
  const waypoint = createWaypoint(scene)
  const ancientMap = createAncientMap(scene)

  // The Storage getter can itself throw for blocked origins.
  const log = createMissionLog(missions, {
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  })

  let mode = 'title'
  let pausedFrom = 'play'
  let noticeTime = 0
  let elapsed = 0
  let lastShadowUpdate = -Infinity
  let lastWaterUpdate = -Infinity
  let mobileGraphics = false
  let graphics = graphicsProfiles.desktop
  const qualitySelect = el('graphics-quality')
  const mobileDevice = window.matchMedia('(pointer: coarse), (max-width: 760px)')
  const qualityKey = 'sigiriya.graphics-quality'
  try {
    const savedQuality = localStorage.getItem(qualityKey)
    if (['auto', 'ultra', 'desktop', 'mobile'].includes(savedQuality)) qualitySelect.value = savedQuality
  } catch {
    // The graphics profile remains available for this session.
  }
  let previous = null
  let resetFrom = null
  let promptKey = ''
  const input = setupInput(canvas, player, pause, interact)
  const cinematic = createCinematics(camera, player, npcs, cinematicView(), finishScene, el('voice-volume'))
  const sound = createGameAudio(el('sound-volume'), el('voice-volume'))
  const feedback = el('guidance')

  el('map-preview').src = ancientMap.image
  prepareCompletion()

  function notify(text) {
    sound.cue('select', { gain: .35 })
    el('notice').textContent = text
    el('notice').hidden = false
    noticeTime = 4.5
  }

  function clearPrompt() {
    el('prompt').hidden = true
    el('bearing').hidden = true
    promptKey = ''
  }

  function renderProgress() {
    renderMission(log, missions)
  }

  function record(type, value) {
    const outcome = log.record(type, value)
    if (!outcome) return false
    renderProgress()
    if (outcome.completed) notify(`Mission ${outcome.completed.id} complete · +${outcome.completed.xp} XP`)
    return true
  }

  function startScene(id) {
    mode = 'cinematic'
    sound.resetSteps()
    input.disable()
    clearPrompt()
    waypoint.update(null, elapsed)
    if (id === 'audience') player.reset(...throneApproach)
    if (npcs[id]) {
      const { root } = npcs[id]
      player.face(root.position)
      root.rotation.y = Math.atan2(root.position.x - player.position.x, root.position.z - player.position.z)
    }
    cinematic.start(id)
  }

  function play(capture = true) {
    mode = 'play'
    sound.setActive(true)
    previous = null
    player.restoreCamera()
    el('pause').hidden = false
    input.enable(capture)
  }

  function begin() {
    sound.setActive(true)
    sound.unlock()
    sound.resetSteps()
    el('asset-status').hidden = true
    el('start').hidden = true
    el('new-game').hidden = true
    const checkpoint = log.current?.objective.checkpoint ?? throneApproach
    player.reset(...checkpoint)
    if (log.introSeen) play()
    else startScene('opening')
  }

  function finishScene(id) {
    if (id === 'opening') {
      log.finishIntro()
      renderProgress()
      play()
      return
    }
    record('dialogue', id)
    if (id === 'guard') npcs.guard.gesture('AllowEntry', 1.2)
    if (id === 'audience') showHandover()
    else play()
  }

  function pause() {
    if (mode !== 'play' && mode !== 'cinematic') return
    pausedFrom = mode
    mode = 'paused'
    sound.setActive(false)
    input.disable()
    cinematic.pause()
    menu.showModal()
  }

  function resume() {
    menu.close()
    sound.setActive(true)
    sound.unlock()
    if (pausedFrom === 'cinematic' && cinematic.id) {
      mode = 'cinematic'
      previous = null
      cinematic.resume()
      el('next').focus()
    } else play()
  }

  function showHandover() {
    mode = 'handover'
    input.disable()
    clearPrompt()
    player.restoreCamera()
    handover.showModal()
    el(log.current.objective.item ? 'collect' : 'accept').focus()
    renderer.render(scene, camera)
  }

  function closeHandover() {
    handover.close()
    play()
  }

  function interact() {
    if (mode !== 'play') return
    const objective = log.current?.objective
    if (!objective) return
    if ((objective.item || objective.action) && inside(player.position, handoverArea)) {
      showHandover()
      return
    }
    const npc = nearestNPC(npcs, player.position)
    if (npc && npc.id === objective.dialogue) {
      sound.cue('select', { gain: .22, rate: .96 })
      startScene(npc.id)
    }
  }

  function nextDialogue() {
    sound.cue('select', { gain: .13, rate: 1.12 })
    cinematic.next()
  }

  function showReset(from) {
    resetFrom = from
    if (from?.open) from.close()
    confirmReset.showModal()
  }

  function cancelReset() {
    confirmReset.close()
    resetFrom?.showModal()
    resetFrom = null
  }

  function resetGame() {
    confirmReset.close()
    resetFrom = null
    cinematic.cancel()
    input.disable()
    log.reset()
    gate.sync(false)
    el('notice').hidden = true
    noticeTime = 0
    renderProgress()
    begin()
  }

  function updatePrompt(objective, npc) {
    let label = npc ? npcNames[npc.id] : ''
    let action = ''
    if ((objective?.item || objective?.action) && inside(player.position, handoverArea)) {
      label = mapItem.name
      action = objective.item ? 'E — සිතියම ලබාගන්න' : 'E — මෙහෙයුම භාරගන්න'
    } else if (npc?.id && npc.id === objective?.dialogue) action = 'E — කතා කරන්න'
    const key = label + action
    if (key === promptKey) return
    promptKey = key
    el('npc-name').textContent = label
    el('prompt-action').textContent = action
    el('prompt').hidden = !label
  }

  function updatePlay(dt) {
    const travel = player.update(dt, input.keys, input.takeJump())
    sound.travel(travel, player.position)
    const { x, z } = player.position
    const location = villageLocation(x, z) ?? expansionLocation(x, z) ?? describeLocation(x, z)[0]
    if (el('location').textContent !== location) el('location').textContent = location
    record('location', player.position)
    const objective = log.current?.objective
    if (objective?.approach && inside(player.position, objective.approach)) {
      startScene(objective.dialogue)
      return
    }

    const npc = nearestNPC(npcs, player.position)
    updatePrompt(objective, npc)
    const locked = !log.has('dialogue', 'guard') && Math.abs(player.position.x) < 7 &&
      player.position.z > 0 && player.position.z < 7
    const hint = locked ? (objective?.dialogue === 'guard'
      ? 'දොරටුව වසා ඇත. ආරක්ෂකයා සමඟ කතා කරන්න.'
      : 'දොරටුව වසා ඇත. පළමුව රාජකීය පණිවිඩය ලබාගන්න.') : ''
    const roadHint = objective?.route && z > 31 ? 'වනාන්තර මාවත දිගේ මාලිගාව වෙත යන්න.' : ''
    const message = hint || roadHint || (log.storageAvailable ? '' : 'Progress is only saved for this session.')
    if (message !== feedback.textContent) feedback.textContent = message

    const targetNPC = npcs[objective?.dialogue]
    const route = objective?.route && Math.abs(x) > 3.1 && z > 64 ? objective.route : objective?.marker
    const target = targetNPC ? [targetNPC.root.position.x, targetNPC.root.position.z, 2.45] : route
    waypoint.update(target, elapsed)
    const bearing = waypoint.bearing(camera, viewport.clientWidth, viewport.clientHeight)
    el('bearing').hidden = !bearing
    if (bearing) {
      el('bearing').style.left = bearing[0] + 'px'
      el('bearing').style.top = bearing[1] + 'px'
    }
  }

  function frame(now) {
    const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 0.25)
    previous = now
    if (mode !== 'play' && mode !== 'cinematic') return
    elapsed += dt
    if (noticeTime > 0) {
      noticeTime -= dt
      if (noticeTime <= 0) el('notice').hidden = true
    }
    if (mode === 'cinematic') {
      cinematic.update(dt)
      if (mode === 'cinematic') player.gesture(elapsed, cinematic.speaker === 'abhaya', dt, cinematic.motionFor('abhaya'))
    } else if (dt > 0) updatePlay(Math.min(dt, 0.05))
    for (const npc of Object.values(npcs)) {
      npc.animate(elapsed, dt, npc.id === cinematic.speaker, cinematic.motionFor(npc.id), cinematic.expressionFor(npc.id))
    }
    if (gate.update(dt, log.has('dialogue', 'guard'))) sound.cue('gate', { gain: .70 })
    animateVillage(elapsed, dt, camera.position, player.position, camera, sound.villageVoices, mode === 'play')
    sound.environment(mode === 'cinematic' ? camera.position : player.position, camera, mode === 'cinematic')
    const showMap = log.current?.objective.item === mapItem.id
    ancientMap.show(cinematic.presentingMap ? 'present' : showMap ? 'rest' : null, elapsed,
      cinematic.presentingMap ? npcs.ravana.visual.socket('Map') : null)
    if (!mobileGraphics || elapsed - lastWaterUpdate >= 1 / 12) {
      palace.animateWater(elapsed)
      lastWaterUpdate = elapsed
    }
    if (elapsed - lastShadowUpdate >= 1 / graphics.shadowRate) {
      lighting.focusShadows(mode === 'cinematic' ? camera.position : player.position)
      renderer.shadowMap.needsUpdate = true
      lastShadowUpdate = elapsed
    }
    renderer.render(scene, camera)
  }

  el('start').addEventListener('click', begin)
  el('new-game').addEventListener('click', () => showReset())
  el('pause').addEventListener('click', pause)
  el('resume').addEventListener('click', resume)
  el('restart').addEventListener('click', () => {
    cinematic.cancel()
    sound.resetSteps()
    sound.setActive(true)
    player.reset(...quarters)
    menu.close()
    if (log.introSeen) play()
    else startScene('opening')
  })
  el('reset-progress').addEventListener('click', () => showReset(menu))
  el('restart-demo').addEventListener('click', () => showReset(completion))
  el('cancel-reset').addEventListener('click', cancelReset)
  el('confirm-reset').addEventListener('click', resetGame)
  el('next').addEventListener('click', nextDialogue)
  el('auto').addEventListener('click', cinematic.toggleAuto)
  el('skip').addEventListener('click', cinematic.skip)
  el('collect').addEventListener('click', () => {
    if (record('item', mapItem.id)) {
      sound.cue('paper', { gain: .58 })
      ancientMap.show(null)
      el('accept').focus()
    }
  })
  el('accept').addEventListener('click', () => {
    if (!record('action', 'accept')) return
    handover.close()
    mode = 'completion'
    completion.showModal()
  })
  el('leave-handover').addEventListener('click', closeHandover)
  el('explore').addEventListener('click', () => {
    completion.close()
    play()
  })

  for (const [dialog, action] of [[menu, resume], [confirmReset, cancelReset], [handover, closeHandover],
    [completion, () => { completion.close(); play() }]]) {
    dialog.addEventListener('cancel', event => {
      event.preventDefault()
      action()
    })
  }
  window.addEventListener('keydown', event => {
    if (mode !== 'cinematic' || event.repeat || event.defaultPrevented) return
    if (event.code === 'Escape') {
      event.preventDefault()
      pause()
    }
    if ((event.code === 'Space' || event.code === 'Enter') &&
        ![el('auto'), el('skip')].includes(document.activeElement)) {
      event.preventDefault()
      nextDialogue()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'cinematic') pause()
  })
  document.addEventListener('pointerlockchange', () => {
    el('look-control').textContent = document.pointerLockElement === canvas ? 'Mouse' : 'Drag'
  })

  function resize(refreshTextures = false) {
    const { clientWidth: width, clientHeight: height } = viewport
    mobileGraphics = qualitySelect.value === 'mobile' ||
      (qualitySelect.value === 'auto' && mobileDevice.matches)
    const next = mobileGraphics ? graphicsProfiles.mobile :
      qualitySelect.value === 'ultra' && renderer.capabilities.maxTextureSize >= 4096
        ? graphicsProfiles.ultra : graphicsProfiles.desktop
    if (graphics !== next || refreshTextures === true) {
      filterSurfaceTextures(scene, Math.min(next.anisotropy, renderer.capabilities.getMaxAnisotropy()))
    }
    graphics = next
    lighting.setQuality(graphics, mobileGraphics)
    lighting.focusShadows(mode === 'cinematic' ? camera.position : player.position)
    camera.aspect = width / Math.max(height, 1)
    camera.updateProjectionMatrix()
    const deviceRatio = window.devicePixelRatio || 1
    renderer.setPixelRatio(Math.min(deviceRatio * (graphics === graphicsProfiles.ultra ? 1.3 : 1),
      graphics.pixelRatio, Math.sqrt(graphics.pixelBudget / Math.max(1, width * height))))
    renderer.setSize(width, height, false)
    renderer.shadowMap.needsUpdate = true
    if (mode !== 'error') renderer.render(scene, camera)
  }

  new ResizeObserver(resize).observe(viewport)
  window.addEventListener('resize', resize)
  mobileDevice.addEventListener('change', resize)
  qualitySelect.addEventListener('change', () => {
    try {
      localStorage.setItem(qualityKey, qualitySelect.value)
    } catch {
      // Apply the setting even when persistent storage is unavailable.
    }
    resize()
  })
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    mode = 'error'
    sound.setActive(false)
    input.disable()
    cinematic.cancel()
    for (const dialog of [menu, handover, confirmReset, completion]) {
      if (dialog.open) dialog.close()
    }
    renderer.setAnimationLoop(null)
    showError('The graphics context was lost. Reload the page to resume from your last objective.')
  })

  gate.sync(log.has('dialogue', 'guard'))
  player.reset(...quarters)
  renderProgress()
  if (log.introSeen) el('start').textContent = 'Continue Chapter 01'
  resize(true)
  renderer.setAnimationLoop(frame)
  let palaceLoaded = 0
  let palaceTotal = 5
  let palaceFallbacks = 0
  let charactersLoaded = 0
  let characterFallbacks = 0
  const characters = [player, ...Object.values(npcs)]
  function assetProgress() {
    if (mode === 'error') return
    const total = palaceTotal + characters.length
    const loaded = palaceLoaded + charactersLoaded
    const fallbackCount = palaceFallbacks + characterFallbacks
    const status = el('asset-status')
    const complete = loaded === total
    el('asset-progress').hidden = complete
    el('asset-progress').max = total
    el('asset-progress').value = loaded
    el('asset-progress-label').textContent = complete
      ? `${fallbackCount} ${fallbackCount === 1 ? 'asset uses a fallback model' : 'assets use fallback models'}.`
      : `Loading palace and characters · ${loaded}/${total}`
    status.hidden = complete && fallbackCount === 0
    if (complete) {
      resize(true)
      el('start').disabled = false
      el('new-game').hidden = !log.introSeen
    }
  }
  installPalaceAssets(scene, palace, gate, collision, (loaded, total, fallbacks) => {
    palaceLoaded = loaded
    palaceTotal = total
    palaceFallbacks = fallbacks
    assetProgress()
  })
  for (const character of characters) {
    character.loadCharacter().catch(error => {
      characterFallbacks++
      console.warn('Using a procedural character.', error)
    }).finally(() => {
      charactersLoaded++
      assetProgress()
    })
  }
}

try {
  boot()
} catch (problem) {
  console.error(problem)
  showError('The 3D scene could not start. Check that WebGL 2 is enabled and reload the page.')
}
