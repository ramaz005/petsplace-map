import type { Map as MapLibreMap } from 'maplibre-gl'

/**
 * Бесплатная векторная подложка OpenFreeMap (данные OpenStreetMap).
 * Для прода в РФ тайлы лучше раздавать со своего хранилища в российском облаке.
 */
export const BASEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'

const PALETTE = {
  background: '#f6f4ee',
  residential: '#f1eee6',
  green: '#dcebc6',
  water: '#cfe2ea',
  building: '#ebe6dc',
  road: '#ffffff',
  roadCasing: '#e4ded2',
  rail: '#d8d2c6',
  label: '#6b7078',
  labelStrong: '#3d4248',
  halo: '#ffffff',
} as const

function trySet(fn: () => void) {
  // У разных версий стиля разный набор свойств: молча пропускаем то, чего в слое нет
  try {
    fn()
  } catch {
    /* слой не поддерживает свойство — это нормально */
  }
}

/**
 * Перекрашивает подложку под палитру PetsPlace.
 * Работаем по типу и id слоёв, а не по точному списку: так тема переживёт обновление стиля.
 */
export function applyBrandTheme(map: MapLibreMap): void {
  const layers = map.getStyle().layers ?? []
  for (const layer of layers) {
    const id = layer.id.toLowerCase()

    if (layer.type === 'background') {
      trySet(() => map.setPaintProperty(layer.id, 'background-color', PALETTE.background))
      continue
    }

    if (layer.type === 'fill') {
      let color: string | null = null
      if (/ice|glacier/.test(id)) color = null
      else if (/water|ocean|lake|river/.test(id)) color = PALETTE.water
      else if (/park|wood|forest|grass|green|garden|cemetery|pitch|landcover/.test(id))
        color = PALETTE.green
      else if (/building/.test(id)) color = PALETTE.building
      else if (/residential|landuse/.test(id)) color = PALETTE.residential
      if (color) {
        const value = color
        trySet(() => map.setPaintProperty(layer.id, 'fill-color', value))
      }
      continue
    }

    if (layer.type === 'line') {
      if (/water|river|stream|canal/.test(id)) {
        trySet(() => map.setPaintProperty(layer.id, 'line-color', PALETTE.water))
      } else if (/rail|transit/.test(id)) {
        trySet(() => map.setPaintProperty(layer.id, 'line-color', PALETTE.rail))
      } else if (/casing|outline/.test(id)) {
        trySet(() => map.setPaintProperty(layer.id, 'line-color', PALETTE.roadCasing))
      } else if (/highway|road|street|path|tunnel|bridge|motorway|minor|major/.test(id)) {
        trySet(() => map.setPaintProperty(layer.id, 'line-color', PALETTE.road))
      }
      continue
    }

    if (layer.type === 'symbol') {
      // Иконки POI подложки убираем: на карте должны быть только места PetsPlace
      if (/poi/.test(id)) {
        trySet(() => map.setLayoutProperty(layer.id, 'visibility', 'none'))
        continue
      }
      const isPlace = /place|label_|city|town|village|suburb|neighbourhood|quarter/.test(id)
      trySet(() =>
        map.setPaintProperty(layer.id, 'text-color', isPlace ? PALETTE.labelStrong : PALETTE.label),
      )
      trySet(() => map.setPaintProperty(layer.id, 'text-halo-color', PALETTE.halo))
      const textField = map.getLayoutProperty(layer.id, 'text-field') as unknown
      if (textField && JSON.stringify(textField).includes('name')) {
        trySet(() =>
          // Русские подписи с запасным вариантом на исходное имя объекта
          map.setLayoutProperty(layer.id, 'text-field', [
            'coalesce',
            ['get', 'name:ru'],
            ['get', 'name'],
            ['get', 'name:latin'],
          ]),
        )
      }
    }
  }
}
