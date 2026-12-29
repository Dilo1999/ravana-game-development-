import * as THREE from 'three'
import { box, cylinder, material, randomSource, staticGeometry } from './geometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { forestSurface } from './forest-surfaces.js'
import { forestTerrainMap } from './forest.js'
import { gardenLeaves, thatchMap, villageRoof } from './village-surfaces.js'
import { buildVillageMarket } from './village-market.js'
import { useSurfaceRelief } from './graphics.js'

export function buildVillage(scene, collision) {
  const village = new THREE.Group()
  village.name = 'Forest Village'
  scene.add(village)
  const masonry = staticGeometry(village)
  const random = randomSource(1289)
  const grain = forestSurface('stone')
  const mud = material(0x866747, { map: grain })
  const roadMap = forestTerrainMap()
  roadMap.repeat.set(1, 1)
  const path = material(0x9b7853, { map: roadMap, vertexColors: true, transparent: true,
    depthWrite: false, roughness: 1 })
  const plaster = roadMap.clone()
  plaster.repeat.set(1.4, 1.3)
  const clay = [0xc0a279, 0xa98258, 0xd0b892, 0xaf9272].map(color => material(color, { map: plaster }))
  const stone = material(0x676451, { map: grain })
  const timber = material(0x513723, { map: forestSurface('bark') })
  useSurfaceRelief(stone, .05)
  useSurfaceRelief(timber, .065)
  const straw = thatchMap()
  const reeds = [0x9b773e, 0x887343, 0xb09967].map(color => material(color, { map: straw, side: THREE.DoubleSide }))
  const pottery = material(0x97462d, { roughness: .94 })
  const linen = material(0xa98b62)
  const dyedLinen = [0x8c604b, 0xd2bc90, 0x61766b].map(color =>
    material(color, { side: THREE.DoubleSide, roughness: .94 }))
  const leafMaterials = [0x547935, 0x365c2c, 0x70934f].map(color =>
    material(color, { side: THREE.DoubleSide, roughness: .85 }))
  const hearth = material(0xd66e35, { emissive: 0xb3390d, emissiveIntensity: .71 })
  const water = material(0x2e6560, { roughness: .24, metalness: .08 })
  const roofs = [villageRoof(false), villageRoof(true)]
  const leafy = gardenLeaves()
  const jar = new THREE.LatheGeometry([
    [.19, 0], [.31, .13], [.38, .34], [.35, .58], [.23, .71], [.21, .82], [.27, .86],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 13)
  const bundle = cylinder.clone().rotateZ(Math.PI * .5)

  function block(surface, x, y, z, w, h, d, solid = false) {
    masonry.add(box, surface, x, y, z, w, h, d)
    if (solid) collision.add(x, y, z, w, h, d)
  }

  function road(x, z, width, depth) {
    const lengthwise = depth > width
    const length = lengthwise ? depth : width
    const breadth = lengthwise ? width : depth
    const rows = Math.ceil(length / 1.45)
    const positions = [], colors = [], uv = [], indices = []
    for (let row = 0; row <= rows; row++) {
      const along = (row / rows - .5) * length
      const drift = Math.sin(row * .76) * .16 + (random() - .5) * .20
      for (const offset of [-1, -.67, 0, .67, 1]) {
        const across = offset * (breadth * .54 + random() * .18) + drift
        const px = x + (lengthwise ? across : along)
        const pz = z + (lengthwise ? along : across)
        const shade = .82 + random() * .17
        positions.push(px, lengthwise ? .018 : .021, pz)
        colors.push(shade, shade, shade, Math.abs(offset) === 1 ? 0 : .94)
        uv.push(px * .26, pz * .26)
      }
      if (row === 0) continue
      for (let col = 0; col < 4; col++) {
        const a = (row - 1) * 5 + col
        const b = a + 5
        if (lengthwise) indices.push(a, b, a + 1, b, b + 1, a + 1)
        else indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry, path)
    mesh.receiveShadow = true
    village.add(mesh)
  }

  road(0, 49.31, 5.5, 38.64)
  road(-1.55, 68.6, 64.3, 3.85)

  const homes = [
    [-25.1, 57.2, 7.8, 5.5, 1], [-31.8, 63, 6.2, 5.1, 1],
    [-25, 77.7, 7.6, 5.5, -1], [-8.8, 77.5, 6.7, 5.7, -1],
    [10.8, 58, 7.8, 5.9, 1], [23, 60.2, 7.5, 5.2, 1],
    [27.8, 76.1, 8, 5.9, -1], [11.6, 77.4, 6.6, 6, -1],
    [41.4, 55.7, 6.8, 5.4, 1], [53, 55.5, 7.4, 5.3, 1],
    [66, 56, 7.7, 5.8, 1], [75.7, 55.7, 6.1, 5.4, 1],
  ]
  homes.forEach(([x, z, w, d, doorSide], index) => {
    const wall = clay[index % clay.length]
    const roof = reeds[index % reeds.length]
    const height = 2.35 + random() * .69
    const front = z + doorSide * d / 2
    const roofHeight = 1.22 + random() * .67
    block(stone, x, .068, z, w + .37, .14, d + .39)
    block(wall, x, height * .5, z - doorSide * d / 2, w, height, .30, true)
    for (const sign of [-1, 1]) {
      block(wall, x + sign * (w / 2 - .15), height * .5, z, .30, height, d, true)
      block(wall, x + sign * (w + 1.45) / 4, height * .5, front, (w - 1.45) / 2, height, .29, true)
      block(timber, x + sign * .775, height * .48, front + doorSide * .12, .13, height * .96, .19)
      for (const end of [-1, 1]) {
        block(timber, x + sign * (w / 2 - .18), height * .5, z + end * (d / 2 - .13), .16, height, .19)
      }
      block(timber, x + sign * (w * .32), 1.4, front + doorSide * .16, .89, .74, .06)
      if ((index + sign) % 3 === 0) {
        block(wall, x + sign * (w * .32), 1.4, front + doorSide * .213, .75, .62, .058)
        for (const rail of [-1, 1]) block(timber, x + sign * w * .32, 1.4 + rail * .21, front + doorSide * .252, .78, .072, .042)
      } else for (let bar = -1; bar <= 1; bar++) {
        block(linen, x + sign * (w * .32) + bar * .19, 1.4, front + doorSide * .205, .07, .57, .045)
      }
    }
    block(wall, x, height - .26, front, 1.42, .53, .3, true)
    block(timber, x, height + .015, z, w + 1.08, .17, d + 1.01)
    masonry.add(roofs[index % 2], roof, x, height + .08, z, w + 1.52, roofHeight, d + 1.54)
    masonry.add(bundle, roof, x, height + roofHeight + .06, z,
      w * (index % 2 ? .30 : .65), .23, .25)
    for (const side of [-1, 1]) {
      for (let twig = 0; twig < 13; twig++) {
        const px = x + (twig - 6) * w / 12
        block(roof, px, height + .06 - (twig % 3) * .018, z + side * (d + 1.25) / 2,
          w / 12 + .21, .12 + random() * .06, .30 + random() * .14)
      }
    }
    masonry.add(jar, pottery, x - w * .30, .013, front + doorSide * .83, .78, .75, .78)
    masonry.add(jar, pottery, x - w * .18, .014, front + doorSide * .72, .44, .50, .49)
    block(timber, x + w * .24, .21, front + doorSide * .77, 1.19, .15, .40)
    if (index % 2 === 0) {
      const rear = z - doorSide * (d * .31)
      block(timber, x + w * .26, .20, rear, 1.38, .38, .58, true)
      block(linen, x + w * .26, .408, rear, 1.31, .05, .54)
      masonry.add(jar, pottery, x - w * .26, .08, rear, .64, .64, .67)
    } else {
      const shed = x + w * .37
      for (const end of [-1, 1]) block(timber, shed + end * .61, .97,
        front + doorSide * 1.28, .095, 1.94, .095)
      block(roof, shed, 1.99, front + doorSide * .66, 1.62, .13, 1.69)
      for (let log = 0; log < 4; log++) masonry.add(bundle, timber, shed - .35 + log * .21,
        .15 + (log % 2) * .08, front + doorSide * .56, .36, .19, .23, Math.PI / 2)
    }
    if (index !== 0) road(x, front + doorSide * .86, 2.15 + random() * .25, 1.8)
  })

  // The well, stall, gardens, and cook fire give villagers identifiable places to work.
  const wellX = 6.7, wellZ = 71.5
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    masonry.add(box, stone, wellX + Math.cos(angle) * 1.02, .41,
      wellZ + Math.sin(angle) * 1.02, .34, .82, .63, -angle)
  }
  collision.add(wellX, .42, wellZ, 2.43, .85, 2.43)
  masonry.add(cylinder, water, wellX, .23, wellZ, 1.66, .085, 1.66)
  for (const side of [-1, 1]) block(timber, wellX + side * 1.01, 1.28, wellZ, .14, 2.55, .16)
  block(timber, wellX, 2.54, wellZ, 2.27, .15, .15)
  block(reeds[1], wellX, 1.71, wellZ, .037, 1.55, .037)

  block(timber, 18, .93, 72.5, 4.6, .18, 1.38, true)
  for (const x of [15.8, 20.2]) for (const z of [71.88, 73.12]) block(timber, x, 1.2, z, .15, 2.4, .15)
  block(linen, 18, 2.37, 72.5, 4.85, .10, 1.63)
  for (const x of [16.5, 17.1, 18.1, 19.2]) {
    masonry.add(jar, pottery, x, 1.027, 72.64, .48, .34, .46)
    masonry.add(cylinder, linen, x + .10, 1.07, 72.15, .37, .065, .40)
  }
  for (let pile = 0; pile < 17; pile++) {
    const x = 16.1 + random() * 3.55
    const z = 72.17 + random() * .76
    masonry.add(cylinder, pile % 4 ? leafMaterials[pile % 3] : pottery,
      x, 1.111 + random() * .045, z, .09 + random() * .085, .11, .08 + random() * .078, random() * 6.28)
  }
  for (const [x, z] of [[-29, 74.8], [7.9, 75.6], [24.8, 64.6]]) {
    for (const side of [-1, 1]) block(timber, x + side * 1.55, .89, z, .105, 1.78, .11)
    block(timber, x, 1.64, z, 3.18, .022, .026)
    for (let item = 0; item < 3; item++) {
      const width = .56 + random() * .23
      const length = .48 + random() * .25
      const cx = x + (item - 1) * .93
      const color = dyedLinen[item]
      for (let fold = 0; fold < 6; fold++) {
        block(color, cx + (fold - 2.5) * width / 6, 1.61 - length * .5, z + Math.sin(fold * 1.7) * .044,
          width / 6 + .023, length - random() * .053, .029)
      }
    }
  }

  for (const [cx, cz] of [[22.6, 55.2], [-22.8, 72.2]]) {
    for (let row = -2; row <= 2; row++) {
      block(mud, cx + row * .81, .047, cz, .68, .10, 3.58)
      for (let i = -3; i <= 3; i++) {
        masonry.add(leafy, leafMaterials[(row + i + 7) % 3], cx + row * .81, .09,
          cz + i * .46, .24, .41 + random() * .19, .23, random() * 6.28)
      }
    }
    const fenceZ = cz + (cx > 0 ? -1.98 : 1.98)
    for (let post = -3; post <= 3; post++) block(timber, cx + post * .69, .39 + random() * .05, fenceZ, .11, .79, .11)
    for (const y of [.26, .60]) block(timber, cx, y, fenceZ, 4.4, .075, .082)
    collision.add(cx, .39, fenceZ, 4.4, .78, .13)
  }
  for (const [x, z, size] of [
    [-27.7, 61.4, .92], [-31.8, 70.8, .86], [-29.4, 77.5, 1.19], [-4, 81.1, 1],
    [4.6, 64.5, .87], [8.1, 74.9, 1.08], [16.5, 75.3, .94], [31.7, 66.5, 1.04],
    [28, 57.2, .95], [10.1, 53.9, .90], [-21.9, 63.4, .84], [33.1, 78.8, 1.16],
  ]) {
    for (let i = 0; i < 5; i++) {
      const shade = leafMaterials[i % leafMaterials.length]
      const spread = size * (.43 + random() * .69)
      masonry.add(leafy, shade, x + (random() - .5) * size, .02,
        z + (random() - .5) * size, spread, spread * (1 + random() * .84), spread, random() * 6.28)
    }
  }
  const fireX = -20.1, fireZ = 74.1
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9
    masonry.add(cylinder, stone, fireX + Math.cos(a) * .58, .13, fireZ + Math.sin(a) * .58, .41, .26, .39)
  }
  collision.add(fireX, .19, fireZ, 1.25, .38, 1.25)
  masonry.add(cylinder, hearth, fireX, .11, fireZ, .82, .16, .80)
  masonry.add(jar, pottery, fireX, .40, fireZ, .95, .67, .92)
  for (const dx of [-.4, .4]) block(timber, fireX + dx, .44, fireZ, .10, .87, .10)
  block(timber, fireX, .91, fireZ, .89, .11, .11)

  for (const z of [38, 46, 53]) {
    const x = z === 46 ? -4.4 : 4.3
    block(timber, x, .49, z, .18, .98, .20, true)
    block(timber, x, .91, z, .68, .19, .19)
  }

  const stoneShape = new THREE.DodecahedronGeometry(1, 0)
  const fruitShape = new THREE.IcosahedronGeometry(1, 0)
  const fieldstone = mergeVertices(stoneShape)
  const fruit = mergeVertices(fruitShape)
  stoneShape.dispose()
  fruitShape.dispose()
  const basket = new THREE.LatheGeometry([
    new THREE.Vector2(.28, 0), new THREE.Vector2(.39, .10),
    new THREE.Vector2(.47, .37), new THREE.Vector2(.49, .41),
    new THREE.Vector2(.44, .41), new THREE.Vector2(.41, .33),
    new THREE.Vector2(.25, .06), new THREE.Vector2(0, .06),
  ], 10)

  // Foot tracks branch off the main road toward the doorways.
  for (const [x, z, , depth, side] of homes) {
    const front = z + side * depth / 2
    const trackStart = front + side * 1.75
    const trackEnd = 68.6 - side * 1.48
    if ((trackEnd - trackStart) * side > .45) {
      road(x, (trackStart + trackEnd) / 2, 1.28, Math.abs(trackEnd - trackStart))
    }
    masonry.add(box, stone, x, .038, front + side * .30, 1.37, .076, .53, (random() - .5) * .08)
    for (let pebble = 0; pebble < 9; pebble++) {
      const size = .06 + random() * .09
      masonry.add(fieldstone, stone, x + (random() - .5) * 2.5, .022,
        front + side * (.69 + random() * 1.04), size, size * .4, size, random() * Math.PI)
    }
  }

  // Uneven fence sections separate the forest edge from the household plots.
  for (const [x, z, count] of [[-25.2, 53, 8], [13.5, 82, 8], [28.7, 81, 7]]) {
    const spacing = .74
    const span = (count - 1) * spacing
    for (let post = 0; post < count; post++) {
      const height = .54 + random() * .29
      block(timber, x + post * spacing - span / 2, height / 2,
        z + (random() - .5) * .13, .095, height, .10)
    }
    for (const y of [.25, .47]) block(timber, x, y, z, span + .18, .056, .07)
    collision.add(x, .28, z, span + .14, .56, .18)
    for (let clump = 0; clump < count; clump++) {
      masonry.add(leafy, leafMaterials[clump % 3], x + (random() - .5) * span, .01,
        z + .25 + random() * .49, .36, .23 + random() * .31, .41, random() * Math.PI)
    }
  }

  // An open pottery yard groups the tools, wheel, and drying pots together.
  const yardX = -15.9, yardZ = 60.8
  road(yardX, 62.1, 2.7, 11)
  block(timber, yardX - 1.5, .71, yardZ, 2.28, .13, .78, true)
  for (const dx of [-2.44, -.56]) for (const dz of [-.27, .27]) {
    block(timber, yardX + dx, .33, yardZ + dz, .12, .66, .13)
  }
  for (let pot = 0; pot < 5; pot++) {
    masonry.add(jar, pot % 2 ? mud : pottery, yardX - 2.38 + pot * .42, .775, yardZ + (random() - .5) * .33,
      .34 + random() * .22, .26 + random() * .27, .40)
  }
  masonry.add(cylinder, stone, yardX + 1.04, .19, yardZ, .59, .38, .59)
  masonry.add(cylinder, timber, yardX + 1.04, .43, yardZ, .96, .10, .96)
  masonry.add(jar, pottery, yardX + 1.04, .48, yardZ, .64, .53, .64)
  collision.add(yardX + 1.04, .24, yardZ, .93, .48, .93)

  for (const [x, z] of [[16.3, 73.6], [17.45, 73.78], [20, 73.71]]) {
    masonry.add(basket, reeds[0], x, .014, z, .95, .89, .85)
    for (let item = 0; item < 11; item++) {
      masonry.add(fruit, leafMaterials[item % 3], x + (random() - .5) * .51,
        .26 + random() * .08, z + (random() - .5) * .43, .105, .094, .108, random() * Math.PI)
    }
  }
  road(54.1, 68.6, 48.1, 5.2)
  road(58, 72.15, 39, 3.7)
  road(58, 65.3, 39, 3.6)
  buildVillageMarket(masonry, block, { timber, reeds, pottery, stone, jar, basket, fruit, roof: roofs[0] })
  masonry.finish()
  fieldstone.dispose()
  fruit.dispose()
  basket.dispose()
  return { fire: [fireX, fireZ] }
}
