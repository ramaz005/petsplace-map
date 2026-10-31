import type { Place, PlaceStatus, VerificationLevel } from '@/data/types'

/** Уровень проверки места: у мест из OpenStreetMap — 0, у примеров заполненных карточек — 2 */
export function placeLevel(place: Place): VerificationLevel {
  return place.level ?? (place.source === 'osm' ? 0 : 2)
}

/** Проверено звонком или на месте: только такие места идут в срочные сценарии */
export function isVerified(place: Place): boolean {
  return placeLevel(place) >= 2
}

export function placeStatus(place: Place): PlaceStatus {
  return place.status ?? 'open'
}

/** Временно закрытое место не участвует в подборах и «Открыто сейчас» */
export function isPaused(place: Place): boolean {
  return placeStatus(place) === 'paused'
}

/** Подпись уровня: полная — в карточке места, короткая — в списке */
export const LEVEL_LABEL: Record<VerificationLevel, { full: string; short: string }> = {
  0: { full: 'Из открытых данных', short: 'Не проверено' },
  1: { full: 'Сверено по сайту', short: 'Сверено' },
  2: { full: 'Проверено звонком', short: 'Проверено' },
  3: { full: 'Проверено на месте', short: 'На месте' },
}
