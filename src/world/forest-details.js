import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { material, randomSource } from './geometry.js'

function woodyTubes(curves, radius) {
  const tubes = curves.map(points => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 8, radius, 5, false,
  ))
  const geometry = mergeGeometries(tubes)
  tubes.forEach(tube => tube.dispose())
  return geometry
}

function speckledLeaves() {
  const p = []
  const c = []
  const i = []
  const color = new THREE.Color()
  const random = randomSource(34)
  for (let leaf = 0; leaf < 14; leaf++) {
    const x = (random() - .5) * 1.3
    const z = (random() - .5) * 1.3
    const a = random() * Math.PI * 2
    const r = .035 + random() * .072
    const dx = Math.cos(a) * r
    const dz = Math.sin(a) * r
    const id = leaf * 5
    p.push(x - dx, .017, z - dz, x - dz * .46, .024, z + dx * .46,
      x, .036, z, x + dz * .46, .018, z - dx * .46, x + dx, .017, z + dz)
    i.push(id, id + 1, id + 2, id, id + 2, id + 3, id + 2, id + 1, id + 4, id + 2, id + 4, id + 3)
    color.setHSL(.046 + random() * .085, .41, .26 + random() * .16)
    for (let v = 0; v < 5; v++) c.push(color.r, color.g, color.b)
  }
  const mesh = new THREE.BufferGeometry()
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  mesh.setIndex(i)
  mesh.computeVertexNormals()
  return mesh
}

export function buildForestDetails(parent, trees, inClearing, heightAt, bark) {
  const random = randomSource(7528)
  const group = new THREE.Group()
  group.name = 'Forest floor and climbing plants'
  parent.add(group)

  const dummy = new THREE.Object3D()
  const tint = new THREE.Color()
  function place(batch, index, x, y, z, sx, sy, sz, yaw = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(0, yaw, 0)
    dummy.updateMatrix()
    batch.setMatrixAt(index, dummy.matrix)
  }

  const visibleTrees = trees.filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < 51)
  const rootShape = woodyTubes([
    [[0,.29,0],[.24,.12,.05],[.61,.049,.18],[.93,.006,.32]],
    [[0,.22,0],[-.19,.14,.19],[-.42,.079,.53],[-.58,.012,.82]],
    [[0,.16,0],[-.16,.11,-.24],[-.19,.033,-.48],[-.13,.012,-.65]],
  ], .052)
  const roots = new THREE.InstancedMesh(rootShape, bark, visibleTrees.length)
  visibleTrees.forEach(([x, z, size], index) => {
    place(roots, index, x, heightAt(x, z), z, size, size, size, random() * 6.28)
    roots.setColorAt(index, tint.setHSL(.079 + random() * .034, .28, .20 + random() * .07))
  })
  roots.castShadow = roots.receiveShadow = true
  group.add(roots)

  const vineTrees = visibleTrees.filter(([, , , palm], index) => !palm && index % 3 === 0).slice(0, 24)
  const shape = woodyTubes([
    [[-.47,.06,.08],[-.63,.68,-.04],[-.38,1.42,.17],[-.52,2.15,.14],[-.05,3.6,0]],
    [[.35,.65,.05],[.41,1.1,.24],[.27,2.03,.27],[.13,2.86,.12],[0,3.87,0]],
  ], .022)
  const vineMaterial = material(0x626d36, { roughness: .97 })
  const vines = new THREE.InstancedMesh(shape, vineMaterial, vineTrees.length)
  vineTrees.forEach(([x, z, scale], index) => {
    place(vines, index, x, heightAt(x, z), z, scale, scale, scale, index * 2.4)
  })
  group.add(vines)

  const litter = new THREE.InstancedMesh(speckledLeaves(),
    material(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 420)
  const stumpShape = new THREE.CylinderGeometry(.22, .30, .55, 8)
  const stumps = new THREE.InstancedMesh(stumpShape, bark, 20)
  let leafCount = 0
  let stumpCount = 0
  for (let attempt = 0; attempt < 1000 && leafCount < litter.count; attempt++) {
    const [tx, tz] = visibleTrees[attempt % visibleTrees.length]
    const x = tx + (random() - .5) * 7.4
    const z = tz + (random() - .5) * 7.4
    if (inClearing(x, z)) continue
    const scale = .59 + random() * 1.35
    place(litter, leafCount++, x, heightAt(x, z) + .014, z, scale, 1, scale, random() * 6.28)
    if (stumpCount < stumps.count && attempt % 11 === 0) {
      place(stumps, stumpCount, x, heightAt(x, z) + .20, z, scale, .82, scale, random() * 6.28)
      stumps.setColorAt(stumpCount++, tint.setHSL(.08, .32, .27))
    }
  }
  litter.count = leafCount
  stumps.count = stumpCount
  litter.receiveShadow = stumps.receiveShadow = true
  stumps.castShadow = true
  group.add(litter, stumps)

  const log = new THREE.InstancedMesh(new THREE.CylinderGeometry(.19, .27, 2.1, 9), bark, 13)
  for (let i = 0; i < log.count; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (25.5 + random() * 25)
    const z = (random() - .5) * 76
    const size = .76 + random() * .58
    place(log, i, x, heightAt(x, z) + size * .16, z, size, size, size, random() * 6.28)
    dummy.rotateZ(Math.PI / 2)
    dummy.updateMatrix()
    log.setMatrixAt(i, dummy.matrix)
    log.setColorAt(i, tint.setHSL(.075, .29, .22 + random() * .07))
  }
  log.castShadow = log.receiveShadow = true
  group.add(log)
}
