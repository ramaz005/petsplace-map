import type { Place, VerificationLevel } from '@/data/types'

/** Уровень проверки места: у мест из OpenStreetMap — 0, у примеров заполненных карточек — 2 */
export function placeLevel(place: Place): VerificationLevel {
  return place.level ?? (place.source === 'osm' ? 0 : 2)
}
