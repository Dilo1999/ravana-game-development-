import * as THREE from 'three'
import { box, cylinder, material, randomSource } from './geometry.js'

export function buildVillageMarket(batch, block, { timber, reeds, pottery, stone, jar, basket, fruit, roof }) {
  const random = randomSource(4082)
  const silver = material(0x83a6a4, { roughness: .45, metalness: .18 })
  const fin = material(0x4b696e)
  const eye = material(0x26312e)
  const meat = material(0x8f443b)
  const skin = material(0xc99772)
  const greens = [0x56733a, 0x8e9a48, 0xc18d36, 0x8f4032, 0x58405e].map(color => material(color))
  const canopy = [0x547a79, 0x9c5b49, 0xa29550, 0x877a65, 0x966d46, 0x717d61]
    .map(color => material(color, { map: reeds[0].map, side: THREE.DoubleSide }))
  const tail = new THREE.ConeGeometry(.5, 1, 3).rotateZ(-Math.PI / 2)
  const leaf = new THREE.SphereGeometry(.5, 7, 5)

  function stall(x, z, index) {
    batch.add(roof, canopy[index], x, 2.46, z, 6.7, .73, 4.6)
    for (const dx of [-2.85, 2.85]) for (const dz of [-1.62, 1.62]) {
      block(timber, x + dx, 1.23, z + dz, .15, 2.46, .15, true)
      block(stone, x + dx, .08, z + dz, .35, .16, .35)
    }
    const counterZ = z + (z > 68.6 ? -.83 : .83)
    block(timber, x, .95, counterZ, 4.85, .14, 1.26, true)
    for (const dx of [-2.02, 2.02]) block(timber, x + dx, .44, counterZ, .15, .88, .83)
    return counterZ
  }

  const fishX = 44
  const fishZ = stall(fishX, 74, 0)
  for (const dx of [-1.52, 0, 1.52]) {
    block(timber, fishX + dx, 1.05, fishZ, 1.32, .06, 1.04)
    for (let i = 0; i < 4; i++) {
      const x = fishX + dx + (i % 2 ? .3 : -.3)
      const z = fishZ + (i < 2 ? -.24 : .24)
      const length = .30 + random() * .12
      batch.add(leaf, silver, x, 1.12, z, length, .11, .17)
      batch.add(tail, fin, x + length * .53, 1.112, z, .16, .053, .19)
      batch.add(leaf, eye, x - length * .29, 1.166, z, .035, .019, .035)
    }
  }
  batch.add(jar, pottery, fishX - 2.14, .01, fishZ + 1.28, 1.1, 1.08, 1.1)

  const meatX = 54
  const meatZ = stall(meatX, 74, 1)
  for (const dx of [-1.55, 0, 1.55]) {
    block(stone, meatX + dx, 1.07, meatZ, 1.28, .10, .91)
    for (let i = 0; i < 3; i++) {
      const x = meatX + dx + (i - 1) * .34
      const z = meatZ + (random() - .5) * .48
      const angle = (random() - .5) * 1.3
      batch.add(fruit, meat, x, 1.19, z, .18, .092, .22, angle)
      batch.add(fruit, skin, x, 1.235, z + .10, .16, .045, .085, angle)
    }
  }

  const vegetableX = 64
  const vegetableZ = stall(vegetableX, 74, 2)
  for (let tray = 0; tray < 5; tray++) {
    const x = vegetableX + (tray - 2) * .90
    batch.add(basket, reeds[1], x, 1.02, vegetableZ, .84, .45, 1)
    for (let piece = 0; piece < 11; piece++) {
      batch.add(fruit, greens[tray], x + (random() - .5) * .48, 1.19 + random() * .09,
        vegetableZ + (random() - .5) * .64, .086, .068, tray % 2 ? .138 : .088, random() * Math.PI)
    }
  }

  const potteryZ = stall(74, 74, 3)
  const grainZ = stall(48.7, 63.6, 4)
  const textileZ = stall(68.6, 63.6, 5)
  for (let piece = 0; piece < 8; piece++) {
    const shift = piece % 4 - 1.5
    const row = piece < 4 ? -.29 : .27
    batch.add(jar, pottery, 74 + shift * 1.02, 1.02, potteryZ + row, .72, .38 + random() * .39, .70)
    batch.add(basket, reeds[2], 48.7 + shift * 1.02, 1.02, grainZ + row, .64, .37, .59)
    batch.add(cylinder, greens[piece % 3], 48.7 + shift * 1.02, 1.16, grainZ + row, .50, .06, .42)
    batch.add(box, canopy[piece % 6], 68.6 + shift * 1.03, 1.10, textileZ + row, .79, .14, .42,
      (random() - .5) * .21)
    batch.add(cylinder, stone, 68.6 + shift * 1.03, 1.175, textileZ + row, .095, .018, .095)
  }
  leaf.dispose()
  tail.dispose()
}
