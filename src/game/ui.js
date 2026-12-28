import { demoText } from '../story/dialogues.js'
import { mapItem } from '../story/missions.js'

export const el = id => document.getElementById(id)

export function renderMission(log, missions) {
  const step = log.current
  const mission = step?.mission ?? missions.at(-1)
  el('objective-title').textContent = step ? `Mission ${mission.id}` : 'Mission 03 complete'
  el('mission-name').textContent = mission.title
  el('objectives').replaceChildren(...mission.objectives.map((objective, index) => {
    const item = document.createElement('li')
    item.textContent = objective.text
    if (!step || index < step.index) item.dataset.state = 'done'
    if (step && index === step.index) item.setAttribute('aria-current', 'step')
    return item
  }))
  el('xp').textContent = `${log.xp} XP`
  const hasMap = log.has('item', mapItem.id)
  el('inventory').textContent = hasMap ? mapItem.english : 'Inventory · empty'
  el('inventory').setAttribute('aria-label', hasMap ? `Inventory: ${mapItem.english}` : 'Inventory is empty')
  el('collect').hidden = hasMap
  el('accept').hidden = !hasMap
  el('guidance').textContent = log.storageAvailable ? '' : 'Progress is only saved for this session.'
}

export function prepareCompletion() {
  el('completion-title').textContent = demoText[0]
  el('completion-details').replaceChildren(...demoText.slice(1).map(text => {
    const paragraph = document.createElement('p')
    paragraph.textContent = text
    return paragraph
  }))
}

export function cinematicView() {
  return {
    open(id, auto) {
      el('hud').hidden = true
      el('cinematic').hidden = false
      el('skip').hidden = id !== 'opening' && id !== 'audience'
      this.auto(auto)
      el('next').focus()
    },
    auto(enabled) { el('auto').setAttribute('aria-pressed', String(enabled)) },
    line(line, name, last) {
      const title = line.speaker === 'title'
      el('subtitle').hidden = title
      el('cinematic-title').hidden = !title
      el('speaker').textContent = name ?? ''
      el('speech').textContent = line.text
      el('next').firstChild.textContent = last ? 'Continue ' : 'Next '
    },
    close() {
      el('cinematic').hidden = true
      el('hud').hidden = false
    },
  }
}
