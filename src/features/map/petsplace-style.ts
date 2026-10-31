import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl'
import cyr400 from '@fontsource/onest/files/onest-cyrillic-400-normal.woff2?url'
import cyr600 from '@fontsource/onest/files/onest-cyrillic-600-normal.woff2?url'
import lat400 from '@fontsource/onest/files/onest-latin-400-normal.woff2?url'
import lat600 from '@fontsource/onest/files/onest-latin-600-normal.woff2?url'

/**
 * Собственный стиль карты PetsPlace поверх схемы OpenMapTiles.
 *
 * Фирменный ход: город приглушён до тёплой бумаги, цвет есть только у зелени —
 * там, где гуляют с питомцем. POI подложки не рисуем: на карте только места PetsPlace.
 *
 * Тайлы — OpenFreeMap (бесплатно, без ключа). Для прода в РФ тот же стиль
 * подключается к своему серверу тайлов: меняется только TILEJSON_URL.
 */
export const TILEJSON_URL = 'https://tiles.openfreemap.org/planet'
const GLYPHS_URL = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'

export type MapTheme = 'light' | 'dark'

const CYRILLIC = ['U+0301', 'U+0400-045F', 'U+0490-0491', 'U+04B0-04B1', 'U+2116']
const LATIN = ['U+0000-00FF', 'U+0131', 'U+0152-0153', 'U+2000-206F', 'U+20AC', 'U+2122', 'U+2212']

/** Подписи на карте тем же шрифтом, что и интерфейс: Onest, без отдельного сервера глифов */
export const FONT_REGULAR = 'PetsPlace Regular'
export const FONT_SEMIBOLD = 'PetsPlace SemiBold'

interface Palette {
  land: string
  residential: string
  industrial: string
  grass: string
  wood: string
  pitch: string
  water: string
  waterLine: string
  building: string
  buildingEdge: string
  buildingShadow: string
  road: string
  roadMajor: string
  roadCasing: string
  path: string
  rail: string
  label: string
  labelMajor: string
  labelHalo: string
  parkLabel: string
  waterLabel: string
  placeLabel: string
}

// MapLibre не понимает oklch(): цвета посчитаны из OKLCH-токенов дизайн-системы и записаны в sRGB
const PALETTES: Record<MapTheme, Palette> = {
  light: {
    land: '#f5f3ee',
    residential: '#f2f0eb',
    industrial: '#f0eeea',
    grass: '#d5e9c3',
    wood: '#c8e3bb',
    pitch: '#c9e6c0',
    water: '#bddae6',
    waterLine: '#a6cbda',
    building: '#e9e7e3',
    buildingEdge: '#dcd9d3',
    buildingShadow: 'rgba(212, 208, 202, 0.55)',
    road: '#ffffff',
    roadMajor: '#ffffff',
    roadCasing: '#d9d5cf',
    path: '#bebfb1',
    rail: '#b9b7b2',
    label: '#64635d',
    labelMajor: '#43433c',
    labelHalo: '#f6f5f0',
    parkLabel: '#3f602a',
    waterLabel: '#3d6a7f',
    placeLabel: '#73726b',
  },
  dark: {
    land: '#181a16',
    residential: '#1a1d19',
    industrial: '#1b1b18',
    grass: '#212f1a',
    wood: '#25341d',
    pitch: '#21321b',
    water: '#14252f',
    waterLine: '#1d3644',
    building: '#262522',
    buildingEdge: '#2e2e2b',
    buildingShadow: 'rgba(12, 11, 9, 0.6)',
    road: '#373732',
    roadMajor: '#43423e',
    roadCasing: '#131411',
    path: '#424b3a',
    rail: '#3e3d3a',
    label: '#a09f98',
    labelMajor: '#c5c4bd',
    labelHalo: '#181a16',
    parkLabel: '#9abf73',
    waterLabel: '#85abbe',
    placeLabel: '#8d8c86',
  },
}

const classIn = (...classes: string[]): ExpressionSpecification => [
  'match',
  ['get', 'class'],
  classes,
  true,
  false,
]
const notTunnel: ExpressionSpecification = ['!=', ['get', 'brunnel'], 'tunnel']
const all = (...filters: ExpressionSpecification[]): FilterSpecification => ['all', ...filters]

/** Ширина линии по зуму: экспоненциальная кривая, как у дорог в бумажных атласах */
const width = (stops: [number, number][]): DataDrivenPropertyValueSpecification<number> =>
  ['interpolate', ['exponential', 1.6], ['zoom'], ...stops.flat()] as ExpressionSpecification

const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:ru'], ['get', 'name']]

const ROAD_CLASSES = {
  major: ['motorway', 'trunk', 'primary', 'secondary'],
  tertiary: ['tertiary'],
  minor: ['minor'],
  service: ['service', 'track'],
}

const ROAD_WIDTH = {
  major: [
    [11, 0.8],
    [13, 2.2],
    [15, 6],
    [17, 16],
    [19, 44],
  ] as [number, number][],
  tertiary: [
    [12, 0.6],
    [13, 1.4],
    [15, 4.6],
    [17, 12],
    [19, 34],
  ] as [number, number][],
  minor: [
    [13, 0.4],
    [14, 1],
    [15, 2.6],
    [17, 8],
    [19, 24],
  ] as [number, number][],
  service: [
    [14, 0.4],
    [15, 1.1],
    [17, 4],
    [19, 12],
  ] as [number, number][],
}
const casing = (stops: [number, number][], extra: number) =>
  width(stops.map(([z, w]) => [z, z < 14 ? w + extra * 0.4 : w + extra]))

export function createMapStyle(theme: MapTheme): StyleSpecification {
  const c = PALETTES[theme]
  const roadLayers = (Object.keys(ROAD_CLASSES) as (keyof typeof ROAD_CLASSES)[]).flatMap(
    (key): LayerSpecification[] => [
      {
        id: `road-${key}-casing`,
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: key === 'major' ? 11 : 13,
        filter: all(classIn(...ROAD_CLASSES[key]), notTunnel),
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.roadCasing, 'line-width': casing(ROAD_WIDTH[key], 1.5) },
      },
    ],
  )
  const roadFills = (Object.keys(ROAD_CLASSES) as (keyof typeof ROAD_CLASSES)[])
    .reverse()
    .map((key): LayerSpecification => ({
      id: `road-${key}`,
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      minzoom: key === 'major' ? 11 : 13,
      filter: all(classIn(...ROAD_CLASSES[key]), notTunnel),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': key === 'major' ? c.roadMajor : c.road,
        'line-width': width(ROAD_WIDTH[key]),
      },
    }))

  return {
    version: 8,
    name: `PetsPlace ${theme}`,
    glyphs: GLYPHS_URL,
    'font-faces': {
      [FONT_REGULAR]: [
        { url: cyr400, 'unicode-range': CYRILLIC },
        { url: lat400, 'unicode-range': LATIN },
      ],
      [FONT_SEMIBOLD]: [
        { url: cyr600, 'unicode-range': CYRILLIC },
        { url: lat600, 'unicode-range': LATIN },
      ],
    },
    sources: {
      omt: { type: 'vector', url: TILEJSON_URL },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': c.land } },
      {
        id: 'landuse-residential',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landuse',
        filter: classIn('residential', 'suburb', 'quarter', 'neighbourhood'),
        paint: { 'fill-color': c.residential },
      },
      {
        id: 'landuse-industrial',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landuse',
        filter: classIn('industrial', 'commercial', 'retail', 'garages', 'railway', 'construction'),
        paint: { 'fill-color': c.industrial },
      },
      {
        id: 'landcover-grass',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landcover',
        filter: classIn('grass', 'farmland', 'wetland'),
        paint: { 'fill-color': c.grass },
      },
      {
        id: 'landcover-wood',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landcover',
        filter: classIn('wood', 'forest'),
        paint: { 'fill-color': c.wood },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'omt',
        'source-layer': 'park',
        paint: { 'fill-color': c.grass, 'fill-opacity': 0.9 },
      },
      {
        id: 'landuse-pitch',
        type: 'fill',
        source: 'omt',
        'source-layer': 'landuse',
        filter: classIn('pitch', 'playground', 'stadium', 'cemetery'),
        paint: { 'fill-color': c.pitch },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'omt',
        'source-layer': 'water',
        filter: all(notTunnel, ['!=', ['get', 'class'], 'swimming_pool']),
        paint: { 'fill-color': c.water, 'fill-antialias': true },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'omt',
        'source-layer': 'waterway',
        filter: notTunnel,
        paint: {
          'line-color': c.waterLine,
          'line-width': width([
            [12, 0.6],
            [16, 2.5],
            [19, 6],
          ]),
        },
      },
      // Мягкая «тень» зданий: та же форма со сдвигом вниз-вправо даёт объём без 3D
      {
        id: 'building-shadow',
        type: 'fill',
        source: 'omt',
        'source-layer': 'building',
        minzoom: 14.5,
        paint: {
          'fill-color': c.buildingShadow,
          'fill-translate': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15,
            ['literal', [0.8, 1]],
            18,
            ['literal', [2.5, 3]],
          ],
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, 1],
        },
      },
      {
        id: 'building',
        type: 'fill',
        source: 'omt',
        'source-layer': 'building',
        minzoom: 13,
        paint: {
          'fill-color': c.building,
          'fill-outline-color': c.buildingEdge,
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1],
        },
      },
      {
        id: 'path',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 14.5,
        filter: all(classIn('path'), notTunnel),
        layout: { 'line-cap': 'round' },
        paint: {
          'line-color': c.path,
          'line-width': width([
            [15, 0.7],
            [18, 1.6],
          ]),
          'line-dasharray': [1.5, 2],
        },
      },
      ...roadLayers,
      ...roadFills,
      {
        id: 'rail',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 12,
        filter: all(classIn('rail', 'transit'), notTunnel),
        paint: {
          'line-color': c.rail,
          'line-width': width([
            [12, 0.6],
            [16, 1.6],
            [19, 3],
          ]),
        },
      },
      {
        id: 'rail-hatch',
        type: 'line',
        source: 'omt',
        'source-layer': 'transportation',
        minzoom: 14,
        filter: all(classIn('rail'), notTunnel),
        paint: {
          'line-color': c.rail,
          'line-width': width([
            [14, 3],
            [18, 7],
          ]),
          'line-dasharray': [0.15, 3],
        },
      },
      {
        id: 'water-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'water_name',
        minzoom: 13.5,
        layout: {
          'text-field': NAME,
          'text-font': [FONT_REGULAR],
          'text-size': 12,
          'text-letter-spacing': 0.02,
          'text-max-width': 8,
        },
        paint: {
          'text-color': c.waterLabel,
          'text-halo-color': c.labelHalo,
          'text-halo-width': 1.2,
        },
      },
      {
        id: 'street-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'transportation_name',
        minzoom: 13.5,
        filter: classIn('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'),
        layout: {
          'symbol-placement': 'line',
          'text-field': NAME,
          'text-font': [FONT_REGULAR],
          'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 16, 12, 18, 14],
          'text-letter-spacing': 0.015,
          'text-max-angle': 28,
          'symbol-spacing': 320,
          'text-padding': 6,
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'class'],
            ['primary', 'secondary', 'trunk'],
            c.labelMajor,
            c.label,
          ],
          'text-halo-color': c.labelHalo,
          'text-halo-width': 1.6,
          'text-halo-blur': 0.5,
        },
      },
      {
        id: 'park-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'poi',
        minzoom: 14,
        filter: classIn('park'),
        layout: {
          'text-field': NAME,
          'text-font': [FONT_SEMIBOLD],
          'text-size': 12.5,
          'text-max-width': 8,
          'text-letter-spacing': 0.01,
        },
        paint: {
          'text-color': c.parkLabel,
          'text-halo-color': c.labelHalo,
          'text-halo-width': 1.4,
        },
      },
      {
        id: 'place-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        // Районы подписывает слой границ (admin-areas.ts) по официальным названиям,
        // здесь — только кварталы и микрорайоны вблизи
        minzoom: 14.5,
        maxzoom: 16.5,
        filter: classIn('quarter', 'neighbourhood'),
        layout: {
          'text-field': NAME,
          'text-font': [FONT_SEMIBOLD],
          'text-size': 11,
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.16,
          'text-max-width': 9,
        },
        paint: {
          'text-color': c.placeLabel,
          'text-halo-color': c.labelHalo,
          'text-halo-width': 1.4,
        },
      },
    ],
  }
}
