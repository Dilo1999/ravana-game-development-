import * as THREE from 'three'
import { createAvatar } from './avatar.js'
import { createCharacterVisual } from '../game/character-visual.js'

const WALK_SPEED = 4.4
const SPRINT_SPEED = 7.6
const GRAVITY = 21
const JUMP_SPEED = 6.8
const CAMERA_LENGTH = 6.1

export function createPlayer(scene, camera, collision) {
  const avatar = createAvatar()
  const root = new THREE.Group()
  root.add(avatar.root)
  const position = root.position
  const visual = createCharacterVisual(root, avatar.root)
  const velocity = new THREE.Vector3()
  const movement = new THREE.Vector3()
  const focus = new THREE.Vector3()
  const desiredFocus = new THREE.Vector3()
  const cameraDirection = new THREE.Vector3()
  let yaw = 0
  let pitch = 0
  let cameraLength = CAMERA_LENGTH
  let onGround = true
  let landTime = 0
  scene.add(root)

  function follow(dt, snap = false) {
    desiredFocus.set(position.x, position.y + 1.57, position.z)
    if (snap) focus.copy(desiredFocus)
    else focus.lerp(desiredFocus, 1 - Math.exp(-18 * dt))
    const horizontal = Math.cos(pitch)
    cameraDirection.set(Math.sin(yaw) * horizontal, Math.sin(pitch), Math.cos(yaw) * horizontal)
    const floorDistance = cameraDirection.y < 0 ? (focus.y - 0.24) / -cameraDirection.y : CAMERA_LENGTH
    const limit = Math.min(CAMERA_LENGTH, floorDistance)
    // Use the unsmoothed target for the collision ray so the camera stays outside walls.
    const allowed = collision.cameraDistance(desiredFocus, cameraDirection, limit)
    cameraLength = snap || allowed < cameraLength ? allowed : THREE.MathUtils.damp(cameraLength, allowed, 11, dt)
    camera.position.copy(desiredFocus).addScaledVector(cameraDirection, cameraLength)
    camera.lookAt(focus)
  }

  function reset(x = -7.9, z = 29, heading = -0.27) {
    position.set(x, 0, z)
    velocity.set(0, 0, 0)
    onGround = true
    landTime = 0
    yaw = heading
    pitch = 0.055
    root.rotation.y = yaw
    visual.reset()
    follow(0, true)
  }
  reset()

  return {
    position,
    visual,
    loadCharacter() {
      return visual.load('abhaya', ['Idle', 'Walk', 'Run', 'Jump', 'Fall', 'Land', 'Talk', 'Bow'])
    },
    reset,
    restoreCamera() { follow(0, true) },
    face(target) {
      root.rotation.y = Math.atan2(position.x - target.x, position.z - target.z)
    },
    gesture(time, talking, dt, motion) {
      if (visual.loaded) visual.update(dt, motion ?? (talking ? 'Talk' : 'Idle'), { talking })
      else avatar.idle(time, talking)
    },
    look(dx, dy) {
      yaw = (yaw - dx * 0.0027) % (Math.PI * 2)
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0027, -0.48, 1.02)
    },
    update(dt, keys, jump) {
      const wasGrounded = onGround
      const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
      const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? SPRINT_SPEED : WALK_SPEED
      const sin = Math.sin(yaw)
      const cos = Math.cos(yaw)
      movement.set(right * cos - forward * sin, 0, -right * sin - forward * cos).normalize().multiplyScalar(speed)
      velocity.x = THREE.MathUtils.damp(velocity.x, movement.x, 16, dt)
      velocity.z = THREE.MathUtils.damp(velocity.z, movement.z, 16, dt)
      const tookOff = jump && onGround
      if (tookOff) {
        velocity.y = JUMP_SPEED
        onGround = false
      }
      const oldX = position.x
      const oldZ = position.z
      // Small steps keep the collider reliable during slow frames and allow wall sliding.
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
      const step = dt / steps
      for (let i = 0; i < steps; i++) {
        const x = position.x + velocity.x * step
        const z = position.z + velocity.z * step
        if (!collision.blocked(x, position.y, position.z)) position.x = x
        if (!collision.blocked(position.x, position.y, z)) position.z = z
        velocity.y -= GRAVITY * step
        const nextY = position.y + velocity.y * step
        if (velocity.y > 0) {
          position.y = collision.ceiling(position.x, position.y, position.z, nextY)
          if (position.y < nextY) velocity.y = 0
        } else {
          const floor = collision.floor(position.x, position.y, position.z, nextY)
          position.y = Math.max(nextY, floor)
          onGround = nextY <= floor
          if (onGround) velocity.y = 0
        }
      }
      const dx = position.x - oldX
      const dz = position.z - oldZ
      const distance = Math.hypot(dx, dz)
      const landed = !wasGrounded && onGround
      if (distance > 0.0001) {
        const target = Math.atan2(-dx, -dz)
        const difference = target - root.rotation.y
        root.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * (1 - Math.exp(-15 * dt))
      }
      const actualSpeed = distance / dt
      landTime = landed ? 0.26 : Math.max(0, landTime - dt)
      if (visual.loaded) {
        if (!onGround) visual.update(dt, velocity.y > 0.1 ? 'Jump' : 'Fall')
        else if (landTime > 0) visual.update(dt, 'Land')
        else if (actualSpeed > 0.24) {
          const sprinting = speed === SPRINT_SPEED && actualSpeed > 3.4
          visual.update(dt, sprinting ? 'Run' : 'Walk', {
            speed: THREE.MathUtils.clamp(actualSpeed / (sprinting ? 6.3 : 3.65), .78, 1.32),
          })
        } else visual.update(dt)
      } else avatar.animate(dt, actualSpeed, !onGround)
      follow(dt)
      return { distance, speed: actualSpeed, running: speed === SPRINT_SPEED && actualSpeed > 3.4,
        grounded: onGround, tookOff, landed }
    },
  }
}
