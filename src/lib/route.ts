import type { LngLat } from '@/data/types'

export interface RouteLine {
  coordinates: [number, number][]
  /** true — маршрут по улицам; false — запасная схема по прямой */
  byStreets: boolean
}

/**
 * Пешеходный маршрут через точки. Для прототипа — публичный OSRM (FOSSGIS, профиль foot),
 * в проде — свой OSRM или Valhalla в российском облаке. Без сети рисуем схему по прямой.
 */
export async function fetchFootRoute(points: LngLat[]): Promise<RouteLine> {
  const straight: RouteLine = { coordinates: points.map((p) => [p.lon, p.lat]), byStreets: false }
  const path = points.map((p) => `${p.lon},${p.lat}`).join(';')
  try {
    const response = await fetch(
      `https://routing.openstreetmap.de/routed-foot/route/v1/driving/${path}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(5000) },
    )
    if (!response.ok) return straight
    const data: unknown = await response.json()
    const coords = (data as { routes?: { geometry?: { coordinates?: unknown } }[] }).routes?.[0]
      ?.geometry?.coordinates
    if (!Array.isArray(coords) || coords.length < 2) return straight
    const valid = coords.filter(
      (c): c is [number, number] =>
        Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number',
    )
    return valid.length >= 2 ? { coordinates: valid, byStreets: true } : straight
  } catch {
    return straight
  }
}
