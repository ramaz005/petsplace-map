// Модель данных карты. Места приходят из OpenStreetMap (osm-places.ts) и из примеров (places.ts).

export type PlaceCategory =
  | 'clinic'
  | 'petfriendly'
  | 'park'
  | 'shop'
  | 'event'
  | 'grooming'
  | 'pharmacy'
  | 'boarding'
  | 'training'

export type PlaceSubtype =
  | 'clinic'
  | 'cafe'
  | 'restaurant'
  | 'store'
  | 'hotel'
  | 'park'
  | 'dog-park'
  | 'pet-shop'
  | 'exhibition'
  | 'grooming'
  | 'vet-pharmacy'
  | 'boarding'
  | 'training'

/** Интервал работы: минуты от полуночи по Москве. close может быть 1440 (до 24:00) */
export type TimeSpan = [open: number, close: number]

/**
 * Часы работы. weekly — по дням недели с понедельника, у выходного дня пустой список.
 * unknown — в источнике часов нет: «открыто сейчас» про такое место не утверждаем.
 */
export type OpeningHours =
  | { kind: 'always' }
  | { kind: 'daily'; open: number; close: number }
  | { kind: 'weekly'; days: TimeSpan[][] }
  | { kind: 'unknown' }

/** Откуда место: настоящее из OpenStreetMap или пример для показа возможностей карты */
export type PlaceSource = 'osm' | 'demo'

/**
 * Уровень проверки: 0 — из открытых данных, 1 — сверено по сайту, 2 — проверено звонком,
 * 3 — проверено на месте. На карте уровень виден по заливке пина
 */
export type VerificationLevel = 0 | 1 | 2 | 3

/**
 * Работает ли место. paused — подтвердили, что временно закрыто.
 * checking — пришли сообщения о закрытии, уточняем; место не скрываем
 */
export type PlaceStatus = 'open' | 'paused' | 'checking'

export type PetKind = 'dog' | 'cat'

export interface PetRules {
  /** Кого пускают */
  pets: 'dogs' | 'cats' | 'all'
  /** Где можно быть с питомцем */
  access: 'inside' | 'terrace' | 'carrier'
  /** Ограничение по весу, кг */
  maxWeightKg?: number
  waterBowl?: boolean
}

/**
 * Оффер партнёра — это реклама: по закону о рекламе её маркируют словом «Реклама»,
 * рекламодателем и токеном erid от оператора рекламных данных (ОРД)
 */
export interface PartnerOffer {
  title: string
  promoCode: string
  bookingUrl: string
  /** Рекламодатель в маркировке. Нет — берём название места */
  advertiser?: string
  /** Токен ОРД. В демо его нет: выдаётся при регистрации креатива */
  erid?: string
}

/** Условия площадки. Поле не заполнено — значит, пока неизвестно, и карта о нём молчит */
export interface ParkInfo {
  fenced?: boolean
  offLeash?: boolean
  agility?: boolean
  /** Сколько собак сейчас на площадке по чек-инам */
  dogsNow?: number
  /** Для кого зона: от неё зависят советы по размеру собаки */
  zone?: 'all' | 'small' | 'large' | 'split'
  /** Освещение вечером */
  lit?: boolean
}

/** Событие на карте: выставка, фестиваль. Часы работы — только в дни события */
export interface EventInfo {
  dateLabel: string
  ticket: string
  program: string[]
  registrationUrl: string
}

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  subtype: PlaceSubtype
  lat: number
  lon: number
  address: string
  hours: OpeningHours
  phone?: string
  website?: string
  rating?: number
  reviews?: number
  petRules?: PetRules
  partner?: PartnerOffer
  event?: EventInfo
  park?: ParkInfo
  services?: string[]
  source: PlaceSource
  /** Объект в OpenStreetMap, например node/123 */
  osmId?: string
  /** Район Москвы: «Останкинский район», «район Марьино» */
  district?: string
  /** Административный округ */
  okrug?: string
  /** Уровень проверки. Не задан — из открытых данных у мест OSM, «проверено» у примеров */
  level?: VerificationLevel
  /** Не задан — работает */
  status?: PlaceStatus
  /** Дата проверки звонком или визитом, ISO. Нет — данные ещё не проверены */
  verifiedAt?: string
}

export interface Pet {
  id: string
  name: string
  /** «прививка Бима» */
  nameGenitive: string
  /** «подходит Биму» */
  nameDative: string
  /** «я здесь с Бимом» */
  nameInstrumental: string
  kind: PetKind
  breed: string
  weightKg: number
  ageLabel: string
  nextVaccine: { title: string; inDays: number }
  nextTreatment: { title: string; inDays: number }
  /** Профиль породы для советов: размер и сколько нужно двигаться */
  size: 'small' | 'medium' | 'large'
  energy: 'low' | 'medium' | 'high'
}

export interface LostPet {
  id: string
  name: string
  kind: PetKind
  description: string
  lat: number
  lon: number
  hoursAgo: number
  /** Пример объявления для показа: в интерфейсе с пометкой «Пример» */
  demo?: boolean
}

export interface LngLat {
  lat: number
  lon: number
}

export type HazardKind = 'poison' | 'glass' | 'ticks' | 'aggressive'

/** Опасность от пользователей: отрава, стекло, клещи, агрессивная собака */
export interface Hazard {
  id: string
  kind: HazardKind
  lat: number
  lon: number
  /** Радиус зоны, м */
  radiusM: number
  hoursAgo: number
  confirmations: number
  note: string
  /** Новая отметка ждёт проверки модератором */
  pending?: boolean
  /** Пример отметки для показа: в интерфейсе с пометкой «Пример» */
  demo?: boolean
}
