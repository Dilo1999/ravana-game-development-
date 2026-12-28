const storageKey = 'sigiriya.chapter01.v1'

export function inside(position, [minX, maxX, minZ, maxZ]) {
  return position.x >= minX && position.x <= maxX && position.z >= minZ && position.z <= maxZ
}

export function createMissionLog(missions, storage) {
  const steps = missions.flatMap(mission => mission.objectives.map((objective, index) => ({
    mission, objective, index,
  })))
  let progress = 0
  let introSeen = false
  let storageAvailable = true

  try {
    const saved = JSON.parse(storage.getItem(storageKey))
    if (saved && Number.isInteger(saved.progress) && saved.progress >= 0 && saved.progress <= steps.length) {
      progress = saved.progress
      introSeen = saved.introSeen === true || progress > 0
    }
  } catch {
    // A blocked or malformed save starts at the first objective.
  }

  function persist() {
    try {
      storage.setItem(storageKey, JSON.stringify({ progress, introSeen }))
      storageAvailable = true
    } catch {
      storageAvailable = false
    }
  }

  function has(type, id) {
    return steps.slice(0, progress).some(({ objective }) => objective[type] === id)
  }

  return {
    get introSeen() { return introSeen },
    get storageAvailable() { return storageAvailable },
    get current() { return steps[progress] ?? null },
    get xp() {
      return steps.slice(0, progress).reduce((xp, { mission, index }) =>
        index === mission.objectives.length - 1 ? xp + mission.xp : xp, 0)
    },
    has,
    finishIntro() {
      introSeen = true
      persist()
    },
    reset() {
      introSeen = false
      progress = 0
      persist()
    },
    record(type, value) {
      const step = steps[progress]
      if (!step || !step.objective[type]) return null
      const rule = step.objective[type]
      if (type === 'location' ? !inside(value, rule) : value !== rule) return null
      progress++
      persist()
      return { completed: steps[progress]?.mission !== step.mission ? step.mission : null }
    },
  }
}
