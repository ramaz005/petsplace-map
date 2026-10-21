import { HAZARD_META } from '@/data/hazards'
import type { Hazard } from '@/data/types'

const ALERT_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'

/**
 * Метки опасностей и остановок прогулки — обычные DOM-элементы, а не React:
 * их число меняется на лету, а портал для каждой новой метки сложнее и не нужен.
 *
 * Корень метки — пустая обёртка без своих transform/rotate/scale: MapLibre ставит
 * на корень transform: translate(...), а отдельные свойства rotate и scale
 * применяются поверх него и поворачивают само смещение. Из-за этого метки
 * «уплывали» по карте при зуме. Всё оформление живёт на внутреннем элементе.
 */
export function createHazardElement(hazard: Hazard, selected: boolean, onSelect: () => void) {
  const meta = HAZARD_META[hazard.kind]
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'hazard-pin'
  button.dataset.selected = String(selected)
  button.dataset.pending = String(Boolean(hazard.pending))
  button.style.setProperty('--hazard-color', meta.color)
  button.setAttribute('aria-label', `Опасность: ${meta.label}`)
  button.innerHTML = ALERT_SVG
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    onSelect()
  })
  const root = document.createElement('div')
  root.append(button)
  return root
}

export function createWalkStopElement(index: number, name: string) {
  const span = document.createElement('span')
  span.className = 'walk-stop'
  span.textContent = String(index)
  span.setAttribute('role', 'img')
  span.setAttribute('aria-label', `Остановка ${index}: ${name}`)
  return span
}
