import * as THREE from 'three'

export function createWaypoint(scene) {
  const marker = new THREE.Group()
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.23), new THREE.MeshBasicMaterial({ color: 0xffd16e }))
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.025, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd16e, transparent: true, opacity: 0.68 }))
  rim.rotation.x = -Math.PI / 2
  rim.position.y = 0.054
  marker.add(crystal, rim)
  marker.visible = false
  scene.add(marker)
  const projected = new THREE.Vector3()
  const toward = new THREE.Vector3()
  const direction = new THREE.Vector3()

  return {
    update(target, time) {
      marker.visible = Boolean(target)
      if (!target) return
      marker.position.set(target[0], 0, target[1])
      crystal.position.y = (target[2] ?? 1.22) + 0.14 * Math.sin(time * 3)
      crystal.rotation.y = time * 1.65
    },
    bearing(camera, width, height) {
      if (!marker.visible) return null
      projected.copy(marker.position).add(crystal.position).project(camera)
      toward.copy(marker.position).sub(camera.position)
      camera.getWorldDirection(direction)
      const behind = toward.dot(direction) < 0
      if (!behind && Math.abs(projected.x) < 0.82 && Math.abs(projected.y) < 0.66) return null
      const x = THREE.MathUtils.clamp(behind ? -projected.x : projected.x, -0.8, 0.8)
      const y = THREE.MathUtils.clamp(behind ? -0.56 : projected.y, -0.56, 0.52)
      return [(0.5 + x / 2) * width, (0.5 - y / 2) * height]
    },
  }
}
