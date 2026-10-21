import { HAZARD_META } from '@/data/hazards'
import type { Hazard, LngLat } from '@/data/types'
import { distanceMeters } from './geo'

/** Отметка устарела, если её давно никто не подтверждал */
export function isHazardActive(hazard: Hazard): boolean {
  return hazard.hoursAgo <= HAZARD_META[hazard.kind].ttlHours
}

/** Опасности, в зону которых попадает точка (с запасом margin, м), ближние первыми */
export function hazardsNear(point: LngLat, hazards: readonly Hazard[], margin = 0) {
  return hazards
    .filter(isHazardActive)
    .map((hazard) => ({ hazard, distance: distanceMeters(point, hazard) }))
    .filter(({ hazard, distance }) => distance <= hazard.radiusM + margin)
    .sort((a, b) => a.distance - b.distance)
}

/** Круг радиусом r метров как полигон GeoJSON — для заливки зоны на карте */
export function circlePolygon(center: LngLat, radiusM: number, steps = 48): [number, number][] {
  const latR = radiusM / 110_540
  const lonR = radiusM / (111_320 * Math.cos((center.lat * Math.PI) / 180))
  const ring: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI
    ring.push([center.lon + lonR * Math.cos(a), center.lat + latR * Math.sin(a)])
  }
  return ring
}

export function formatHoursAgo(hours: number): string {
  if (hours < 1) return 'только что'
  if (hours < 24) return `${hours}\u00a0ч назад`
  const days = Math.round(hours / 24)
  return days === 1 ? 'вчера' : `${days}\u00a0дн. назад`
}
