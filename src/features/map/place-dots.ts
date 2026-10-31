import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { Place, PlaceCategory } from '@/data/types'
import { placeLevel } from '@/lib/level'

/** Слой точек для отдалённого масштаба: тысячи мест рисует сама карта, без DOM-маркеров */
export const PLACE_DOTS_LAYER = 'pp-place-dots'
const SOURCE = 'pp-place-dots'
/** Подписи улиц остаются поверх точек */
const BEFORE_LAYER = 'street-label'

/** Цвета категорий из index.css (--color-cat-*) в sRGB: MapLibre не понимает CSS-переменные */
const CATEGORY_HEX: Record<PlaceCategory, string> = {
  clinic: '#3377be',
  petfriendly: '#42873c',
  park: '#b17f21',
  shop: '#7c58b3',
  event: '#008b8b',
  grooming: '#b94f87',
  pharmacy: '#0081a5',
  boarding: '#9c613f',
  training: '#525d7a',
}

/** Фон карточек в светлой и тёмной теме (--color-surface) */
const SURFACE_HEX = { light: '#ffffff', dark: '#1f211d' } as const

type Collection = Parameters<GeoJSONSource['setData']>[0]

function toCollection(places: readonly Place[]): Collection {
  return {
    type: 'FeatureCollection',
    features: places.map((p) => ({
      type: 'Feature',
      properties: { id: p.id, color: CATEGORY_HEX[p.category], level: placeLevel(p) },
      geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
    })),
  }
}

/**
 * Точки мест ниже порога зума: уровень 0 — пустой кружок в цвет категории, остальные — сплошные.
 * Идемпотентно: вызываем при смене фильтров и после смены стиля (тема день/ночь)
 */
export function syncPlaceDots(map: MapLibreMap, places: readonly Place[], theme: 'light' | 'dark') {
  const data = toCollection(places)
  const source = map.getSource<GeoJSONSource>(SOURCE)
  if (source) source.setData(data)
  else map.addSource(SOURCE, { type: 'geojson', data })

  const surface = SURFACE_HEX[theme]
  if (map.getLayer(PLACE_DOTS_LAYER)) {
    map.setPaintProperty(PLACE_DOTS_LAYER, 'circle-color', [
      'case',
      ['==', ['get', 'level'], 0],
      surface,
      ['get', 'color'],
    ])
    map.setPaintProperty(PLACE_DOTS_LAYER, 'circle-stroke-color', [
      'case',
      ['==', ['get', 'level'], 0],
      ['get', 'color'],
      surface,
    ])
    return
  }
  map.addLayer(
    {
      id: PLACE_DOTS_LAYER,
      type: 'circle',
      source: SOURCE,
      // Проверенные места — поверх непроверенных
      layout: { 'circle-sort-key': ['get', 'level'] },
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2.6, 12, 4, 14, 5.5],
        'circle-color': ['case', ['==', ['get', 'level'], 0], surface, ['get', 'color']],
        'circle-stroke-color': ['case', ['==', ['get', 'level'], 0], ['get', 'color'], surface],
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 13, 1.8],
      },
    },
    map.getLayer(BEFORE_LAYER) ? BEFORE_LAYER : undefined,
  )
}
