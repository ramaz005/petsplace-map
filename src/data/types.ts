// Модель данных карты. В проде эти же поля приходят из таблицы мест (вкладка «Места»).

export type PlaceCategory = 'clinic' | 'petfriendly' | 'park' | 'shop'

export type PlaceSubtype =
  'clinic' | 'cafe' | 'restaurant' | 'store' | 'hotel' | 'park' | 'dog-park' | 'pet-shop'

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

export interface PartnerOffer {
  title: string
  promoCode: string
  bookingUrl: string
}

export interface ParkInfo {
  fenced: boolean
  offLeash: boolean
  agility: boolean
  /** Сколько собак сейчас на площадке по чек-инам */
  dogsNow: number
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
