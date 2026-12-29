import * as THREE from 'three'
import { material } from '../world/geometry.js'

export function createAvatar({
  skinTone = 0xa86b46, garment = 0xd4b687, trim = 0x385d68, role = 'player',
} = {}) {
  const root = new THREE.Group()
  const skin = material(skinTone)
  const hair = material(0x251d19)
  const linen = material(garment)
  const sash = material(trim)
  const gold = material(0xd6a655, { metalness: 0.22 })
  const sandal = material(0x51372e)
  const ellipsoid = new THREE.SphereGeometry(1, 12, 9)
  const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 10)
  const wrap = new THREE.CylinderGeometry(0.81, 1, 1, 10)

  function part(parent, geometry, surface, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(geometry, surface)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  part(root, ellipsoid, skin, 0, 1.37, 0, 0.27, 0.32, 0.145)
  part(root, wrap, linen, 0, 0.92, 0, 0.275, 0.46, 0.19)
  if (role.startsWith('villager')) {
    part(root, ellipsoid, sash, 0, 1.35, 0, .279, .32, .153)
    if (role === 'villager-long') part(root, wrap, linen, 0, .79, 0, .28, .67, .19)
  }
  part(root, tube, sash, 0, 1.13, 0, 0.53, 0.13, 0.37)
  part(root, tube, gold, 0, 1.14, 0, 0.54, 0.033, 0.38)
  const strap = part(root, ellipsoid, sash, 0.018, 1.39, 0.13, 0.075, 0.29, 0.047)
  strap.rotation.z = 0.56
  part(root, ellipsoid, skin, 0, 1.62, 0, 0.08, 0.11, 0.08)
  part(root, ellipsoid, skin, 0, 1.79, -0.015, 0.128, 0.159, 0.121)
  part(root, ellipsoid, hair, 0, 1.84, 0.031, 0.132, 0.139, 0.111)
  part(root, ellipsoid, hair, 0, 1.83, 0.136, 0.072, 0.075, 0.066)
  part(root, ellipsoid, skin, 0, 1.777, -0.13, 0.034, 0.036, 0.043)
  for (const sign of [-1, 1]) {
    part(root, ellipsoid, gold, sign * 0.125, 1.755, 0, 0.02, 0.029, 0.021)
  }

  const limbs = [-1, 1].map(side => {
    const arm = new THREE.Group()
    const leg = new THREE.Group()
    arm.position.set(side * 0.273, 1.51, 0)
    arm.rotation.z = side * 0.1
    leg.position.set(side * 0.126, 0.83, 0)
    root.add(arm, leg)
    part(arm, ellipsoid, skin, 0, -0.23, 0, 0.074, 0.28, 0.075)
    part(arm, tube, gold, 0, -0.11, 0, 0.15, 0.05, 0.15)
    part(leg, ellipsoid, skin, 0, -0.37, 0, 0.084, 0.4, 0.087)
    part(leg, ellipsoid, sandal, 0, -0.753, -0.055, 0.087, 0.075, 0.15)
    return { arm, leg }
  })

  if (role === 'king') {
    part(root, tube, gold, 0, 1.945, 0.018, 0.29, 0.12, 0.27)
    const crest = new THREE.ConeGeometry(0.5, 1, 5)
    for (const x of [-0.093, 0, 0.093]) {
      part(root, crest, gold, x, 2.05, -0.069, 0.088, x ? 0.15 : 0.24, 0.08)
    }
    part(root, ellipsoid, sash, 0, 1.971, -0.129, 0.038, 0.055, 0.021)
  }
  if (role === 'guard' || role === 'commander') {
    part(root, ellipsoid, gold, 0, 1.926, 0.014, 0.152, 0.093, 0.15)
    for (const side of [-1, 1]) {
      part(root, ellipsoid, gold, side * 0.246, 1.49, 0.008, 0.132, 0.095, 0.142)
    }
    if (role === 'guard') {
      part(root, ellipsoid, sash, -0.37, 1.05, -0.16, 0.21, 0.32, 0.085)
      part(root, ellipsoid, gold, -0.37, 1.05, -0.232, 0.07, 0.09, 0.045)
    } else {
      part(root, new THREE.BoxGeometry(), sash, 0, 1.12, 0.16, 0.51, 0.85, 0.085)
    }
  }
  if (role === 'messenger') {
    part(root, tube, sash, 0, 1.88, 0.013, 0.27, 0.073, 0.26)
    part(root, tube, linen, 0.35, 1.13, -0.17, 0.087, 0.36, 0.087).rotation.z = -0.26
  }

  let phase = 0
  let stride = 0
  return {
    root,
    attachAtHand(object, hand = 1) {
      object.position.set(0, -.505, -.06)
      limbs[hand].arm.add(object)
    },
    work(time, activity) {
      const swing = Math.sin(time * (activity === 'garden' ? 3.1 : 2.2))
      limbs.forEach(({ arm, leg }, i) => {
        const reaching = activity === 'garden' || activity === 'weaving'
        arm.rotation.x = reaching ? -.72 + .29 * swing * (i ? 1 : -1)
          : (i ? -.45 : -.17) + .18 * swing
        leg.rotation.x = 0
      })
    },
    idle(time, talking = false, seated = false) {
      for (const [index, { arm, leg }] of limbs.entries()) {
        const wave = Math.sin(time * (talking ? 5.1 : 1.5) + index * 1.4)
        arm.rotation.x = (talking && index ? -0.63 : -0.03) + wave * (talking ? 0.17 : 0.035)
        leg.rotation.x = seated ? 1.03 : 0
      }
    },
    animate(dt, speed, airborne) {
      phase += dt * speed * 2.1
      stride = THREE.MathUtils.damp(stride, Math.min(speed / 5, 1), 12, dt)
      limbs.forEach(({ arm, leg }, i) => {
        const swing = Math.sin(phase + i * Math.PI) * stride
        arm.rotation.x = airborne ? -0.28 : swing * 0.63
        leg.rotation.x = airborne ? (i ? -0.32 : 0.25) : -swing * 0.69
      })
    },
  }
}
