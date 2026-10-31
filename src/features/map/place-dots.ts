import type {
  CircleLayerSpecification,
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from 'maplibre-gl'
import type { Place, PlaceCategory } from '@/data/types'
import { isPaused, placeLevel } from '@/lib/level'

/** Слой точек: тысячи мест рисует сама карта, без DOM-маркеров */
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

/** Фон карточек (--color-surface), текст (--color-ink) и серый «временно закрыто» по темам */
const THEME_HEX = {
  light: { surface: '#ffffff', ink: '#1b1e17', off: '#a5a8a1' },
  dark: { surface: '#1f211d', ink: '#eff0ea', off: '#6d706a' },
} as const

type Collection = Parameters<GeoJSONSource['setData']>[0]
type Paint = NonNullable<CircleLayerSpecification['paint']>

function toCollection(places: readonly Place[]): Collection {
  return {
    type: 'FeatureCollection',
    features: places.map((p) => ({
      type: 'Feature',
      properties: {
        id: p.id,
        color: CATEGORY_HEX[p.category],
        level: placeLevel(p),
        paused: isPaused(p),
      },
      geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
    })),
  }
}

/**
 * Уровень проверки — как у пинов: 0 — пустой кружок в цвет категории, 1 — светлая заливка,
 * 2 — сплошная, 3 — сплошная с тёмным ободком. Временно закрытое — серое
 */
function paint(theme: 'light' | 'dark'): Paint {
  const t = THEME_HEX[theme]
  const level: ExpressionSpecification = ['get', 'level']
  return {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.4, 10, 2.6, 12, 4, 14, 5.5],
    'circle-color': [
      'case',
      ['get', 'paused'],
      t.off,
      ['==', level, 0],
      t.surface,
      ['get', 'color'],
    ],
    'circle-opacity': ['case', ['==', level, 1], 0.35, 1],
    'circle-stroke-color': [
      'case',
      ['get', 'paused'],
      t.surface,
      ['<=', level, 1],
      ['get', 'color'],
      ['==', level, 3],
      t.ink,
      t.surface,
    ],
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 10, 1.2, 13, 1.8],
  }
}

/** Идемпотентно: вызываем при смене фильтров и после смены стиля (тема день/ночь) */
export function syncPlaceDots(map: MapLibreMap, places: readonly Place[], theme: 'light' | 'dark') {
  const data = toCollection(places)
  const source = map.getSource<GeoJSONSource>(SOURCE)
  if (source) source.setData(data)
  else map.addSource(SOURCE, { type: 'geojson', data })

  const styles = paint(theme)
  if (map.getLayer(PLACE_DOTS_LAYER)) {
    for (const key of Object.keys(styles) as (keyof Paint)[]) {
      map.setPaintProperty(PLACE_DOTS_LAYER, key, styles[key])
    }
    return
  }
  map.addLayer(
    {
      id: PLACE_DOTS_LAYER,
      type: 'circle',
      source: SOURCE,
      // Проверенные места — поверх непроверенных
      layout: { 'circle-sort-key': ['get', 'level'] },
      paint: styles,
    },
    map.getLayer(BEFORE_LAYER) ? BEFORE_LAYER : undefined,
  )
}
