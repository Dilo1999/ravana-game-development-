import * as THREE from 'three'
import { createAvatar } from '../player/avatar.js'
import { material } from '../world/geometry.js'
import { marketCalls, villageExchanges } from './village-voices.js'

// Stops can include a task, a dwell time, and the point a worker faces.
const routines = [
  { size: 1.0, garment: 0xb29a6b, trim: 0x567059, carry: true, stops: [
    [-25, 61.3, 'idle', 4], [-24, 67.15], [-5.5, 67.15], [4.9, 69.7, 'water', 5],
    [-5.5, 67.35], [-24, 67.35],
  ] },
  { size: .89, garment: 0x975c53, trim: 0x867348, long: true, stops: [
    [20.7, 55.4, 'garden', 7], [19.1, 54.7], [19.1, 56.8, 'garden', 4], [19.1, 54.5],
  ] },
  { size: .94, garment: 0xc3b17a, trim: 0x485f6f, long: true, stops: [
    [18.9, 71.0, 'weaving', 8], [16.2, 70.75, 'weaving', 5], [14.7, 69.6], [18.7, 69.6],
  ] },
  { size: .92, garment: 0xb28b61, trim: 0x7d4e43, long: true, stops: [
    [-19.2, 73.5, 'cook', 8], [-18.7, 74.7, 'cook', 5], [-18.5, 75.5, 'idle', 3],
  ] },
  { size: 1.04, garment: 0xafac8a, trim: 0x545141, stops: [
    [9, 67.25, 'idle', 3], [17.15, 68.9, 'idle', 5], [24, 67.25], [26.8, 70.35, 'idle', 5], [24, 67.0],
  ] },
  { size: .78, garment: 0xa88b68, trim: 0x74654b, stops: [
    [-31.4, 68.7, 'idle', 3], [-24.9, 69.65, 'idle', 2], [-25.9, 67.55], [-31.4, 67.55],
  ] },
  { size: 1.02, garment: 0xb19475, trim: 0x6a5839, carry: true, stops: [
    [8.6, 71.05, 'water', 5], [10.6, 71], [14.4, 74.1, 'idle', 4], [10.6, 71],
  ] },
  { size: .96, garment: 0xcaab78, trim: 0x5b6750, stops: [
    [-20.35, 71.65, 'garden', 6], [-20.2, 73.3, 'garden', 5], [-19.5, 72.3],
  ] },
  { market: marketCalls[0], size: 1.01, garment: 0xb4a179, trim: 0x52696b, stops: [
    [43, 74.33, 'weaving', 8, [43, 73.17]], [45, 74.33, 'weaving', 6, [45, 73.17]],
  ] },
  { market: marketCalls[1], size: .96, garment: 0x8d584d, trim: 0xb09a65, stops: [
    [53, 74.33, 'weaving', 7, [53, 73.17]], [55, 74.33, 'weaving', 9, [55, 73.17]],
  ] },
  { market: marketCalls[2], size: .91, garment: 0xb59b56, trim: 0x5e6f52, long: true, stops: [
    [63, 74.33, 'weaving', 9, [63, 73.17]], [65, 74.33, 'weaving', 7, [65, 73.17]],
  ] },
  { size: 1.0, garment: 0xb2967f, trim: 0x826548, carry: true, stops: [
    [39, 68.6], [44, 71.25, 'idle', 5], [54, 71.25, 'idle', 4], [64, 71.25, 'idle', 6],
    [74, 71.25, 'idle', 4], [73, 67], [51, 67], [43, 67],
  ] },
  { size: .94, garment: 0x936e59, trim: 0x69694f, long: true, stops: [
    [68.6, 66.35, 'idle', 6], [65, 67.6], [56, 67.6], [48.7, 66.35, 'idle', 6], [53, 68.4], [65, 68.4],
  ] },
]

function timeline(stops, speed) {
  const segments = []
  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i]
    const next = stops[(i + 1) % stops.length]
    if (stop[3]) segments.push({ stop, duration: stop[3], activity: stop[2] })
    const duration = Math.hypot(next[0] - stop[0], next[1] - stop[1]) / speed
    if (duration > .01) segments.push({ stop, next, duration })
  }
  return { segments, period: segments.reduce((total, s) => total + s.duration, 0) }
}

function smokeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const fog = ctx.createRadialGradient(32, 31, 1, 32, 32, 30)
  fog.addColorStop(0, 'rgba(219,218,209,.7)')
  fog.addColorStop(.5, 'rgba(192,194,183,.29)')
  fog.addColorStop(1, 'rgba(187,190,180,0)')
  ctx.fillStyle = fog
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

function villageFowl(parent) {
  const body = new THREE.SphereGeometry(1, 8, 6)
  const pegs = new THREE.ConeGeometry(1, 1, 6)
  const amber = material(0xa67332)
  const comb = material(0xaf4435)
  const birds = [[32.2, 68.9, 0x94624d], [26.5, 54.7, 0xc59a66], [-29.5, 72.7, 0x775244]].map(([x, z, plumage], i) => {
    const root = new THREE.Group()
    root.name = 'Free-ranging village fowl'
    const feathers = material(plumage)
    const part = (shape, color, px, py, pz, sx, sy, sz, target = root) => {
      const mesh = new THREE.Mesh(shape, color)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(px, py, pz)
      mesh.scale.set(sx, sy, sz)
      target.add(mesh)
      return mesh
    }
    const torso = part(body, feathers, 0, .25, .025, .12, .135, .20)
    part(pegs, feathers, 0, .36, .17, .084, .20, .092).rotation.x = .55
    const head = new THREE.Group()
    head.position.set(0, .32, -.12)
    root.add(head)
    part(body, feathers, 0, .085, -.025, .066, .083, .067, head)
    part(pegs, amber, 0, .063, -.096, .028, .074, .028, head).rotation.x = -Math.PI / 2
    part(body, comb, 0, .16, -.027, .024, .036, .042, head)
    const legs = [-.045, .045].map(side => part(pegs, amber, side, .084, .013, .015, .17, .015))
    parent.add(root)
    return { root, head, torso, legs, x, z, offset: i * 2.9 }
  })
  return time => {
    for (const { root, head, torso, legs, x, z, offset } of birds) {
      const cycle = (time + offset) % 14
      const walk = Math.min(cycle, 9) / 9
      const a = walk * Math.PI * 2 + offset
      root.position.set(x + Math.cos(a) * .78, 0, z + Math.sin(a) * .93)
      root.rotation.y = Math.atan2(Math.sin(a) * .78, -Math.cos(a) * .93)
      const peck = cycle > 9
      head.rotation.x = peck ? -Math.max(0, Math.sin(cycle * 6.2)) * 1.22 : .14 * Math.sin(cycle * 14)
      torso.position.y = .25 + (peck ? 0 : .013 * Math.sin(cycle * 17))
      legs.forEach((leg, i) => { leg.rotation.x = peck ? 0 : Math.sin(cycle * 17 + i * Math.PI) * .32 })
    }
  }
}

export function populateVillage(scene, fire) {
  const life = new THREE.Group()
  life.name = 'Village residents'
  scene.add(life)
  const basket = new THREE.CylinderGeometry(.16, .11, .22, 9)
  const basketMaterial = material(0x987142)
  const people = routines.map(({ stops, size, garment, trim, long, carry, market }, index) => {
    const avatar = createAvatar({ garment, trim, skinTone: [0x9c6545, 0xad754f, 0x855437][index % 3],
      role: long ? 'villager-long' : 'villager' })
    avatar.root.name = `Villager ${index + 1}`
    avatar.root.scale.setScalar(size)
    avatar.root.position.set(stops[0][0], 0, stops[0][1])
    if (carry) {
      const carriedBasket = new THREE.Mesh(basket, basketMaterial)
      carriedBasket.castShadow = carriedBasket.receiveShadow = true
      avatar.attachAtHand(carriedBasket)
    }
    life.add(avatar.root)
    const speed = .88 + (index % 3) * .14
    const toward = stops[1]
    avatar.root.rotation.y = Math.atan2(stops[0][0] - toward[0], stops[0][1] - toward[1])
    const offset = index === 6 ? 55 : index === 4 ? 13 : index * 6.2
    return { avatar, ...timeline(stops, speed), speed, offset, delay: 0, market, nextCall: 0 }
  })
  const conversations = [
    { key: 'well', people: [people[0], people[6]], center: [6.7, 70.1], cooldown: 0 },
    { key: 'stall', people: [people[2], people[4]], center: [18, 70], cooldown: 0 },
  ]
  const poses = new Map()
  const vendors = people.filter(person => person.market)
  const foleyPosition = { x: 48.7, z: 64.43 }
  let caller
  let callEnds = 0
  let callReady = 0
  let foleyEnds = 0
  let foleyReady = 0
  const turn = (avatar, heading, dt) => {
    const angle = heading - avatar.root.rotation.y
    avatar.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-5.5 * dt))
  }

  function updateConversations(time, dt, listener, camera, voices, playing) {
    poses.clear()
    for (const exchange of conversations) {
      const { key, people: pair, center } = exchange
      const lines = villageExchanges[key]
      const [a, b] = pair.map(person => person.avatar.root.position)
      const nearby = Math.hypot(center[0] - listener.x, center[1] - listener.z) < 18
      if (!playing || !nearby) {
        if (exchange.run) voices?.stop(key)
        exchange.run = null
        continue
      }
      if (!exchange.run && time >= exchange.cooldown && voices &&
          lines.every(line => voices.duration(line) > 0) &&
          [a, b].every(p => Math.hypot(center[0] - p.x, center[1] - p.z) < 4.7) &&
          a.distanceTo(b) > .55 && a.distanceTo(b) < 5.65) {
        exchange.run = { index: 0, left: voices.duration(lines[0]) + .4 }
        voices.play(key, lines[0])
      }
      const run = exchange.run
      if (!run) continue
      run.left -= dt
      if (run.left <= 0) {
        run.index++
        if (run.index === lines.length) {
          voices.stop(key)
          exchange.run = null
          exchange.cooldown = time + (key === 'well' ? 15 : 19)
          continue
        }
        run.left = voices.duration(lines[run.index]) + .38
        voices.play(key, lines[run.index])
      }
      voices.position(key, run.index % 2 === 0 ? a : b, listener, camera)
      pair.forEach((person, i) => {
        person.delay += dt
        poses.set(person, { other: pair[1 - i].avatar.root.position,
          speaking: i === run.index % 2 && run.left > .33 })
      })
    }
  }

  function updateMarket(time, dt, listener, camera, voices, playing) {
    if (!voices) return
    const distanceTo = point => Math.hypot(point.x - listener.x, point.z - listener.z)
    if (caller && (!playing || time >= callEnds || distanceTo(caller.avatar.root.position) >= 27)) {
      voices.stop('market-call')
      caller = null
    }
    if (playing && !caller && time >= callReady) {
      let nearest = 23
      for (const vendor of vendors) {
        const distance = distanceTo(vendor.avatar.root.position)
        if (distance < nearest && time >= vendor.nextCall && voices.duration(vendor.market) > 0) {
          caller = vendor
          nearest = distance
        }
      }
      if (caller) {
        voices.play('market-call', caller.market)
        callEnds = time + voices.duration(caller.market)
        callReady = callEnds + 2.8
        caller.nextCall = callReady + 12
      }
    }
    if (caller) {
      const position = caller.avatar.root.position
      voices.position('market-call', position, listener, camera)
      caller.delay += dt
      poses.set(caller, { other: { x: position.x, z: position.z - 1 }, speaking: true })
    }

    const foleyDistance = distanceTo(foleyPosition)
    if (foleyEnds && (!playing || time >= foleyEnds || foleyDistance >= 17)) {
      voices.stop('market-foley')
      foleyEnds = 0
    }
    if (playing && !foleyEnds && foleyDistance < 14 && time >= foleyReady &&
        voices.play('market-foley', 'market-foley')) {
      foleyEnds = time + voices.duration('market-foley')
      foleyReady = foleyEnds + 9
    }
    if (foleyEnds) voices.position('market-foley', foleyPosition, listener, camera)
  }

  const texture = smokeTexture()
  const smoke = Array.from({ length: 6 }, () => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture, transparent: true, depthWrite: false, opacity: .11,
    }))
    life.add(puff)
    return puff
  })
  const animateFowl = villageFowl(life)

  return function animateVillage(time, dt, viewer, listener, camera, voices, playing) {
    life.visible = viewer.x > -65 && viewer.x < 95 && viewer.z > 18
    updateConversations(time, dt, listener, camera, voices, playing)
    updateMarket(time, dt, listener, camera, voices, playing)
    if (!life.visible) return
    animateFowl(time)
    for (const person of people) {
      const { avatar, segments, period, speed, offset, delay } = person
      const speaking = poses.get(person)
      if (speaking) {
        const position = avatar.root.position
        turn(avatar, Math.atan2(position.x - speaking.other.x, position.z - speaking.other.z), dt)
        avatar.idle(time + offset, speaking.speaking)
        continue
      }
      let phase = (time + offset - delay) % period
      const segment = segments.find(s => {
        if (phase < s.duration) return true
        phase -= s.duration
        return false
      }) ?? segments[0]
      const { stop, next, duration, activity } = segment
      let heading = avatar.root.rotation.y
      if (next) {
        const u = phase / duration
        const blend = Math.min(.16, .4 / duration)
        const stride = u < blend ? u * u / (2 * blend) :
          u > 1 - blend ? 1 - blend - (1 - u) ** 2 / (2 * blend) : u - blend / 2
        const dx = next[0] - stop[0]
        const dz = next[1] - stop[1]
        const travel = stride / (1 - blend)
        avatar.root.position.set(stop[0] + dx * travel, 0, stop[1] + dz * travel)
        heading = Math.atan2(-dx, -dz)
        avatar.animate(dt, speed * 1.7 * Math.min(1, u / blend, (1 - u) / blend), false)
      } else {
        avatar.root.position.set(stop[0], 0, stop[1])
        if (activity === 'idle') avatar.idle(time + offset)
        else {
          const target = stop[4] ?? (activity === 'water' ? [6.7, 71.5]
            : activity === 'cook' ? fire : activity === 'weaving' ? [18.5, 72.5]
              : stop[0] > 0 ? [22.6, 55.2] : [-22.8, 72.2])
          heading = Math.atan2(stop[0] - target[0], stop[1] - target[1])
          avatar.work(time + offset, activity)
        }
      }
      turn(avatar, heading, dt)
    }
    smoke.forEach((puff, i) => {
      const phase = (time * .29 + i / smoke.length) % 1
      const size = .34 + phase * 1.39
      puff.position.set(fire[0] + phase * .65 + .16 * Math.sin(i + time * .7),
        .82 + phase * 3.2, fire[1] - phase * .54)
      puff.scale.set(size, size, 1)
      puff.material.opacity = Math.sin(phase * Math.PI) * .24
    })
  }
}
