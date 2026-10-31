// Сгенерировано scripts/osm/build_moscow.py из выгрузки OpenStreetMap по границе Москвы. Руками не править.
// Данные © участники OpenStreetMap, лицензия ODbL: https://www.openstreetmap.org/copyright
import raw from './osm-places.json?raw'
import type { Place } from './types'

/** Дата выгрузки OpenStreetMap, из которой собраны места */
export const OSM_DATA_DATE = '2026-10-30'

/** Места по всей Москве: 1874 */
export const OSM_PLACES = JSON.parse(raw) as Place[]
