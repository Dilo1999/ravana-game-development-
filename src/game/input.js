const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'])

export function setupInput(canvas, player, onPause, interact) {
  const keys = new Set()
  let active = false
  let jump = false
  let dragId = null
  let dragMoved = false
  let lockPending = false
  let hadLock = false
  const unlocked = () => document.pointerLockElement !== canvas

  function clear() {
    keys.clear()
    jump = false
    if (dragId !== null && canvas.hasPointerCapture(dragId)) canvas.releasePointerCapture(dragId)
    dragId = null
  }

  function requestLock() {
    if (!active || !unlocked() || lockPending || !canvas.requestPointerLock) return
    lockPending = true
    try {
      canvas.requestPointerLock()?.catch(() => { lockPending = false })
    } catch {
      lockPending = false
    }
  }

  document.addEventListener('pointerlockchange', () => {
    lockPending = false
    if (!active && !unlocked()) {
      document.exitPointerLock()
      return
    }
    if (active && hadLock && unlocked()) onPause()
    hadLock = !unlocked()
  })
  document.addEventListener('pointerlockerror', () => { lockPending = false })
  window.addEventListener('keydown', event => {
    if (!active) return
    if (event.code === 'Escape') {
      event.preventDefault()
      onPause()
    }
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault()
      interact()
    }
    if (!movementKeys.has(event.code)) return
    event.preventDefault()
    keys.add(event.code)
    if (event.code === 'Space' && !event.repeat) jump = true
  })
  window.addEventListener('keyup', event => keys.delete(event.code))
  window.addEventListener('blur', () => { if (active) onPause() })
  document.addEventListener('visibilitychange', () => { if (active && document.hidden) onPause() })
  canvas.addEventListener('pointerdown', event => {
    if (!active || !unlocked() || event.button !== 0) return
    dragId = event.pointerId
    dragMoved = false
    canvas.setPointerCapture(dragId)
  })
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId === dragId && !dragMoved) requestLock()
  })
  canvas.addEventListener('lostpointercapture', () => { dragId = null })
  document.addEventListener('pointermove', event => {
    if (!active || (unlocked() && event.pointerId !== dragId)) return
    if (event.pointerId === dragId && (event.movementX || event.movementY)) dragMoved = true
    player.look(event.movementX, event.movementY)
  })
  return {
    keys,
    takeJump() {
      const requested = jump
      jump = false
      return requested
    },
    enable(capture = true) {
      active = true
      if (capture) requestLock()
    },
    disable() {
      active = false
      hadLock = false
      clear()
      if (!unlocked()) document.exitPointerLock()
    },
  }
}
