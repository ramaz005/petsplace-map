import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { HAZARD_META } from '@/data/hazards'
import type { Hazard } from '@/data/types'
import { circlePolygon, isHazardActive } from '@/lib/hazards'
import type { RouteLine } from '@/lib/route'

/** Наши слои кладём под подписи улиц, чтобы названия оставались читаемыми */
const BEFORE_LAYER = 'street-label'

type Collection = Parameters<GeoJSONSource['setData']>[0]

function upsert(map: MapLibreMap, id: string, data: Collection) {
  const source = map.getSource<GeoJSONSource>(id)
  if (source) source.setData(data)
  else map.addSource(id, { type: 'geojson', data })
}

/**
 * Зоны опасностей и линия прогулки поверх подложки.
 * Идемпотентно: вызываем и при изменении данных, и после смены стиля (тема день/ночь).
 */
export function syncOverlays(map: MapLibreMap, route: RouteLine | null, hazards: Hazard[]) {
  const before = map.getLayer(BEFORE_LAYER) ? BEFORE_LAYER : undefined

  upsert(map, 'pp-hazards', {
    type: 'FeatureCollection',
    features: hazards.filter(isHazardActive).map((h) => ({
      type: 'Feature',
      properties: { color: HAZARD_META[h.kind].color },
      geometry: { type: 'Polygon', coordinates: [circlePolygon(h, h.radiusM)] },
    })),
  })
  if (!map.getLayer('pp-hazard-fill')) {
    map.addLayer(
      {
        id: 'pp-hazard-fill',
        type: 'fill',
        source: 'pp-hazards',
        paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.13 },
      },
      before,
    )
    map.addLayer(
      {
        id: 'pp-hazard-line',
        type: 'line',
        source: 'pp-hazards',
        paint: { 'line-color': ['get', 'color'], 'line-width': 1.5, 'line-dasharray': [2, 2] },
      },
      before,
    )
  }

  upsert(map, 'pp-walk', {
    type: 'FeatureCollection',
    features: route
      ? [
          {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: route.coordinates },
          },
        ]
      : [],
  })
  if (!map.getLayer('pp-walk-line')) {
    map.addLayer(
      {
        id: 'pp-walk-casing',
        type: 'line',
        source: 'pp-walk',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.9 },
      },
      before,
    )
    map.addLayer(
      {
        id: 'pp-walk-line',
        type: 'line',
        source: 'pp-walk',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#5e9a12', 'line-width': 5 },
      },
      before,
    )
  }
  // Схема по прямой — пунктиром, чтобы не выдавать её за настоящий путь по улицам
  map.setPaintProperty(
    'pp-walk-line',
    'line-dasharray',
    route?.byStreets === false ? [1.2, 1.4] : [1, 0],
  )
}
