import * as THREE from 'three'
import { randomSource } from './geometry.js'

export function createAncientMap(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 500
  const ctx = canvas.getContext('2d')
  const random = randomSource(415)
  const base = ctx.createRadialGradient(380, 250, 54, 380, 250, 450)
  base.addColorStop(0, '#f1d790')
  base.addColorStop(0.65, '#d1a866')
  base.addColorStop(1, '#785036')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 760, 500)
  for (let i = 0; i < 2900; i++) {
    ctx.fillStyle = i % 2 ? '#62432120' : '#fff0a822'
    ctx.fillRect(random() * 760, random() * 500, random() * 4 + 1, random() * 2 + 1)
  }

  ctx.strokeStyle = '#654125'
  ctx.lineWidth = 3
  ctx.strokeRect(21, 20, 718, 460)
  ctx.strokeRect(30, 29, 700, 442)

  function line(points, color, width, dash = []) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.setLineDash(dash)
    ctx.beginPath()
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.stroke()
    ctx.setLineDash([])
  }

  line([[84, 30], [143, 97], [128, 144], [211, 192], [191, 249], [223, 314], [177, 376], [202, 470]], '#547566', 8)
  for (let i = 0; i < 9; i++) {
    const x = 240 + i * 42
    line([[x, 146], [x + 18, 105 + i % 3 * 21], [x + 43, 145]], '#765834', 2)
  }
  line([[354, 432], [331, 394], [401, 335], [422, 278], [489, 248]], '#9b4027', 4, [7, 9])
  ctx.fillStyle = '#7e5534'
  ctx.beginPath()
  ;[[438, 252], [452, 204], [464, 182], [532, 168], [557, 188], [575, 241], [556, 264], [463, 266]]
    .forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
  for (let i = 0; i < 7; i++) {
    line([[465 + i * 13, 194 - i * 2], [451 + i * 16, 253]], '#e5b980', 1.7)
  }
  ctx.strokeStyle = '#843b26'
  ctx.beginPath()
  ctx.arc(347, 427, 12, 0, 2 * Math.PI)
  ctx.stroke()
  line([[620, 378], [656, 316], [686, 378], [656, 360], [620, 378]], '#654125', 3)
  ctx.fillStyle = '#4e3323'
  ctx.textAlign = 'center'
  ctx.font = 'bold 34px "Nirmala UI", "Noto Sans Sinhala", sans-serif'
  ctx.fillText('සීගිරි පර්වතය', 500, 83)
  ctx.font = 'italic 20px Georgia'
  ctx.fillText('Sigiriya', 504, 113)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const ink = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.89 })
  const edge = new THREE.MeshStandardMaterial({ color: 0xa27b47, roughness: 0.94 })
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.82, 0.012), [edge, edge, edge, edge, ink, ink])
  sheet.visible = false
  scene.add(sheet)

  return {
    image: canvas.toDataURL(),
    show(mode, time = 0, hand = null) {
      sheet.visible = mode !== null
      if (!sheet.visible) return
      const held = mode === 'present'
      sheet.scale.setScalar(held && hand ? 0.68 : 1)
      if (held && hand) {
        hand.getWorldPosition(sheet.position)
        sheet.position.x += 0.22
        sheet.position.y += 0.14
        sheet.position.z += 0.07
      } else {
        sheet.position.set(0.02, held ? 1.96 + Math.sin(time * 2.4) * 0.025 : 1.06, held ? -40.38 : -40.24)
      }
      sheet.rotation.set(held ? -0.32 : -0.73, held ? -0.07 : 0, 0.02)
    },
  }
}
