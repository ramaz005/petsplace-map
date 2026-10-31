import type {
  FilterSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
  LayerSpecification,
} from 'maplibre-gl'
import { FONT_REGULAR, FONT_SEMIBOLD, type MapTheme } from './petsplace-style'

/**
 * Границы Москвы, округов и районов. Данные — public/data/moscow-admin.json из OpenStreetMap
 * (scripts/osm/build_admin.py), грузим один раз и держим в памяти: тема меняет стиль карты целиком
 */
const SOURCE = 'pp-admin'
const URL = '/data/moscow-admin.json'
/** Линии границ — под точками мест и подписями улиц */
const BELOW = ['pp-place-dots', 'street-label']

type Collection = Parameters<GeoJSONSource['setData']>[0]

let request: Promise<Collection> | null = null

export function loadAdminAreas(): Promise<Collection> {
  request ??= fetch(URL).then((response) => {
    if (!response.ok) throw new Error(`Границы не загрузились: ${response.status}`)
    return response.json() as Promise<Collection>
  })
  return request
}

// Цвета из палитры подложки и бренда (sRGB: MapLibre не понимает oklch)
const COLORS: Record<
  MapTheme,
  { land: string; ink: string; muted: string; halo: string; city: string; glow: string }
> = {
  light: {
    land: '#f5f3ee',
    ink: '#43433c',
    muted: '#73726b',
    halo: '#f6f5f0',
    city: '#2a4618',
    glow: '#80b31e',
  },
  dark: {
    land: '#181a16',
    ink: '#c5c4bd',
    muted: '#8d8c86',
    halo: '#181a16',
    city: '#a2d060',
    glow: '#80b31e',
  },
}

const kind = (value: string): FilterSpecification => ['==', ['get', 'kind'], value]

function layers(theme: MapTheme): LayerSpecification[] {
  const c = COLORS[theme]
  return [
    {
      // Всё за пределами Москвы приглушаем: граница города видна сразу
      id: 'pp-admin-mask',
      type: 'fill',
      source: SOURCE,
      filter: kind('mask'),
      paint: {
        'fill-color': c.land,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 12, 0.45, 15, 0.3],
      },
    },
    {
      id: 'pp-admin-district-line',
      type: 'line',
      source: SOURCE,
      filter: kind('district'),
      minzoom: 11,
      paint: {
        'line-color': c.ink,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.22, 13, 0.42],
        'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 15, 1.5],
        'line-dasharray': [2.5, 2],
      },
    },
    {
      id: 'pp-admin-okrug-line',
      type: 'line',
      source: SOURCE,
      filter: kind('okrug'),
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': c.ink,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.35, 13, 0.45],
        'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.9, 13, 1.8, 16, 2.4],
      },
    },
    {
      // Мягкое свечение вдоль границы города
      id: 'pp-admin-city-glow',
      type: 'line',
      source: SOURCE,
      filter: kind('city'),
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': c.glow,
        'line-opacity': 0.22,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 3, 9, 5, 14, 12],
        'line-blur': 3,
      },
    },
    {
      id: 'pp-admin-city-line',
      type: 'line',
      source: SOURCE,
      filter: kind('city'),
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': c.city,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 9, 1.6, 14, 3],
      },
    },
  ]
}

function labelLayers(theme: MapTheme): LayerSpecification[] {
  const c = COLORS[theme]
  return [
    {
      // Округа — издалека: аббревиатура крупно, полное название мельче
      id: 'pp-admin-okrug-label',
      type: 'symbol',
      source: SOURCE,
      filter: kind('okrug-label'),
      maxzoom: 11.5,
      layout: {
        'text-field': [
          'format',
          ['get', 'abbr'],
          { 'font-scale': 1 },
          '\n',
          {},
          ['get', 'name'],
          { 'font-scale': 0.6, 'text-font': ['literal', [FONT_REGULAR]] },
        ],
        'text-font': [FONT_SEMIBOLD],
        'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 9, 13, 11, 18],
        'text-letter-spacing': 0.04,
        'text-line-height': 1.1,
        'text-max-width': 12,
      },
      paint: {
        'text-color': c.ink,
        'text-opacity': 0.8,
        'text-halo-color': c.halo,
        'text-halo-width': 1.6,
      },
    },
    {
      // Районы — при приближении
      id: 'pp-admin-district-label',
      type: 'symbol',
      source: SOURCE,
      filter: kind('district-label'),
      minzoom: 11.5,
      maxzoom: 15.5,
      layout: {
        'text-field': ['get', 'name'],
        'text-font': [FONT_SEMIBOLD],
        'text-size': ['interpolate', ['linear'], ['zoom'], 11.5, 10.5, 14, 12],
        'text-transform': 'uppercase',
        'text-letter-spacing': 0.14,
        'text-max-width': 8,
      },
      paint: {
        'text-color': c.muted,
        'text-halo-color': c.halo,
        'text-halo-width': 1.4,
      },
    },
  ]
}

/** Идемпотентно: вызываем, когда данные пришли, и после каждой смены стиля (тема день/ночь) */
export function syncAdminAreas(map: MapLibreMap, data: Collection, theme: MapTheme) {
  if (!map.getSource(SOURCE)) map.addSource(SOURCE, { type: 'geojson', data })
  const before = BELOW.find((id) => map.getLayer(id))
  for (const layer of layers(theme)) {
    if (!map.getLayer(layer.id)) map.addLayer(layer, before)
  }
  // Подписи — поверх остальных слоёв: при наложении выигрывают названия округов и районов
  for (const layer of labelLayers(theme)) {
    if (!map.getLayer(layer.id)) map.addLayer(layer)
  }
}
