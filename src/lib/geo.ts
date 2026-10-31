import type { LngLat } from '@/data/types'

const EARTH_RADIUS_M = 6_371_000
/** Средняя скорость пешком с собакой, м/мин: чуть медленнее обычных 80 */
const WALK_SPEED_M_PER_MIN = 70

/** Расстояние по прямой (формула гаверсинусов), метры */
export function distanceMeters(a: LngLat, b: LngLat): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h))
}

/** Число и единица через неразрывный пробел: «530 м» не разорвётся на две строки */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10}\u00a0м`
  return `${(meters / 1000).toFixed(1).replace('.', ',')}\u00a0км`
}

export function walkingMinutes(meters: number): number {
  return Math.max(1, Math.round(meters / WALK_SPEED_M_PER_MIN))
}

/** Дальше часа пешком минуты ничего не говорят: на другом конце Москвы показываем километры */
export function isWalkable(meters: number): boolean {
  return walkingMinutes(meters) <= 60
}

/** «12 мин» для места рядом, «10,6 км» для далёкого */
export function formatTravel(meters: number): string {
  return isWalkable(meters) ? `${walkingMinutes(meters)}\u00a0мин` : formatDistance(meters)
}
