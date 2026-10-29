import type { Hazard, HazardKind } from './types'

interface HazardMeta {
  label: string
  /** HEX, а не oklch: цвет уходит и в слой карты MapLibre */
  color: string
  /** Сколько часов отметка живёт без новых подтверждений */
  ttlHours: number
  /** Короткое название для переключателя опасностей */
  short: string
  tips: string[]
}

export const HAZARD_META: Record<HazardKind, HazardMeta> = {
  poison: {
    label: 'Отравленные приманки',
    color: '#d7314b',
    ttlHours: 72,
    short: 'Отрава',
    tips: [
      'Наденьте намордник и не давайте подбирать с земли',
      'Рвота, слюнотечение, дрожь, судороги — сразу в клинику 24/7',
      'Не вызывайте рвоту сами: при некоторых ядах это опасно',
    ],
  },
  glass: {
    label: 'Битое стекло',
    color: '#c98a12',
    ttlHours: 48,
    short: 'Стекло',
    tips: [
      'Обойдите участок или ведите собаку на коротком поводке',
      'Осмотрите лапы после прогулки',
    ],
  },
  ticks: {
    label: 'Много клещей',
    color: '#7a6a1f',
    ttlHours: 168,
    short: 'Клещи',
    tips: ['Обработайте питомца заранее', 'После прогулки осмотрите шею, уши и пах'],
  },
  aggressive: {
    label: 'Агрессивная собака без поводка',
    color: '#e0662e',
    ttlHours: 24,
    short: 'Собака',
    tips: ['Не подходите и не бегите', 'Возьмите питомца на короткий поводок и уходите спокойно'],
  },
}

// ПРИМЕРЫ: в проде отметки приходят от пользователей и проходят модерацию. В интерфейсе помечены «Пример»
export const DEMO_HAZARDS: Hazard[] = [
  {
    id: 'hz-poison-zvezdny',
    kind: 'poison',
    lat: 55.8127,
    lon: 37.6226,
    radiusM: 150,
    hoursAgo: 2,
    confirmations: 5,
    note: 'Куски колбасы с таблетками у скамеек',
    demo: true,
  },
  {
    id: 'hz-glass-skver',
    kind: 'glass',
    lat: 55.8148,
    lon: 37.6182,
    radiusM: 40,
    hoursAgo: 6,
    confirmations: 2,
    note: 'Разбитые бутылки у входа на площадку',
    demo: true,
  },
  {
    id: 'hz-dog-argunovskaya',
    kind: 'aggressive',
    lat: 55.8183,
    lon: 37.6209,
    radiusM: 100,
    hoursAgo: 3,
    confirmations: 3,
    note: 'Хаски без поводка и намордника бросается на собак по вечерам',
    demo: true,
  },
  {
    id: 'hz-ticks-park',
    kind: 'ticks',
    lat: 55.8236,
    lon: 37.6148,
    radiusM: 200,
    hoursAgo: 26,
    confirmations: 7,
    note: 'Высокая трава у пруда, сняли трёх клещей за неделю',
    demo: true,
  },
]
