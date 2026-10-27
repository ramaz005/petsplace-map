// Модель данных карты. В проде эти же поля приходят из таблицы мест (вкладка «Места»).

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

/** Часы работы: минуты от полуночи по Москве. close может быть 1440 (до 24:00). */
export type OpeningHours = { kind: 'always' } | { kind: 'daily'; open: number; close: number }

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

export interface ParkInfo {
  fenced: boolean
  offLeash: boolean
  agility: boolean
  /** Сколько собак сейчас на площадке по чек-инам */
  dogsNow: number
  /** Для кого зона: от неё зависят советы по размеру собаки */
  zone: 'all' | 'small' | 'large' | 'split'
  /** Освещение вечером */
  lit: boolean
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
  rating?: number
  reviews?: number
  petRules?: PetRules
  partner?: PartnerOffer
  event?: EventInfo
  park?: ParkInfo
  services?: string[]
  /** Дата последней проверки модератором, ISO */
  verifiedAt: string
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
}
