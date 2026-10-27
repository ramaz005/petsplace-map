import type { LngLat, Pet, Place, PlaceCategory } from '@/data/types'
import { distanceMeters } from './geo'
import { matchesQuery } from './search'
import { isOpenAt } from './time'

export type CategoryFilter = 'all' | PlaceCategory

/** Услуга, по которой работает подбор клиник из напоминания о прививке */
export const VACCINATION_SERVICE = 'Вакцинация'

export interface PlaceFilters {
  category: CategoryFilter
  query: string
  openNow: boolean
  partnersOnly: boolean
  fitsPet: boolean
  favoritesOnly: boolean
  /** Только места с этой услугой. Пользователь не выбирает её сам: ставит режим «к прививке» */
  service: string | null
}

export const DEFAULT_FILTERS: PlaceFilters = {
  category: 'all',
  query: '',
  openNow: false,
  partnersOnly: false,
  fitsPet: false,
  favoritesOnly: false,
  service: null,
}

export interface PetFit {
  fits: boolean
  reason?: string
}

/** Самая крупная собака, которую реально держать на руках или в переноске */
const CARRIER_MAX_KG = 8

/** Подходит ли место конкретному питомцу из профиля PetsPlace */
export function petFit(place: Place, pet: Pet): PetFit {
  if (place.category === 'park' && pet.kind !== 'dog') {
    return { fits: false, reason: 'Площадка для собак' }
  }
  const rules = place.petRules
  if (!rules) return { fits: true }
  if (rules.pets === 'dogs' && pet.kind !== 'dog') {
    return { fits: false, reason: 'Пускают только с собаками' }
  }
  if (rules.pets === 'cats' && pet.kind !== 'cat') {
    return { fits: false, reason: 'Пускают только с кошками' }
  }
  if (rules.maxWeightKg !== undefined && pet.weightKg > rules.maxWeightKg) {
    return { fits: false, reason: `Питомцы до ${rules.maxWeightKg} кг` }
  }
  if (rules.access === 'carrier' && pet.weightKg > CARRIER_MAX_KG) {
    return { fits: false, reason: 'Только на руках или в переноске' }
  }
  return { fits: true }
}

export interface FilterContext {
  pet: Pet
  /** Минуты от полуночи по Москве */
  minutes: number
  origin: LngLat
  /** id мест в избранном пользователя */
  favorites?: readonly string[]
}

export interface PlaceResult {
  place: Place
  distance: number
  fit: PetFit
  isOpen: boolean
}

/** Оказывает ли место нужную услугу */
export function hasService(place: Place, service: string): boolean {
  return place.services?.includes(service) ?? false
}

/**
 * Фильтр и сортировка списка.
 * Порядок — только по расстоянию: если позицию можно купить, пользователь перестаёт верить списку.
 * Поэтому партнёрство не двигает место выше. Партнёр отличается отметкой и оффером в карточке.
 */
export function filterPlaces(
  places: readonly Place[],
  filters: PlaceFilters,
  ctx: FilterContext,
): PlaceResult[] {
  const results: PlaceResult[] = []
  for (const place of places) {
    if (filters.category !== 'all' && place.category !== filters.category) continue
    if (filters.service && !hasService(place, filters.service)) continue
    if (!matchesQuery(place, filters.query)) continue
    if (filters.partnersOnly && !place.partner) continue
    if (filters.favoritesOnly && !ctx.favorites?.includes(place.id)) continue
    // У события часы действуют только в дни проведения: в будни «Открыто сейчас» его не показывает
    const isOpen = !place.event && isOpenAt(place.hours, ctx.minutes)
    if (filters.openNow && !isOpen) continue
    const fit = petFit(place, ctx.pet)
    if (filters.fitsPet && !fit.fits) continue
    results.push({ place, distance: distanceMeters(ctx.origin, place), fit, isOpen })
  }
  return results.sort((a, b) => a.distance - b.distance)
}

/**
 * Сколько мест в каждой категории при остальных фильтрах — для счётчиков на чипсах.
 * Фильтр по услуге действует только в текущей категории: переход в другую выключает подбор
 * к прививке, поэтому чипс показывает то число, которое человек увидит после нажатия.
 */
export function countByCategory(
  places: readonly Place[],
  filters: PlaceFilters,
  ctx: FilterContext,
): Record<CategoryFilter, number> {
  const counts: Record<CategoryFilter, number> = {
    all: 0,
    clinic: 0,
    petfriendly: 0,
    park: 0,
    shop: 0,
    event: 0,
    grooming: 0,
    pharmacy: 0,
    boarding: 0,
    training: 0,
  }
  for (const { place } of filterPlaces(
    places,
    { ...filters, category: 'all', service: null },
    ctx,
  )) {
    counts.all += 1
    counts[place.category] += 1
  }
  if (filters.service && filters.category !== 'all') {
    counts[filters.category] = filterPlaces(places, filters, ctx).length
  }
  return counts
}

/** Ближайшая круглосуточная клиника — для кнопки «24/7» */
export function nearestAlwaysOpenClinic(
  places: readonly Place[],
  origin: LngLat,
): Place | undefined {
  return places
    .filter((p) => p.category === 'clinic' && p.hours.kind === 'always')
    .sort((a, b) => distanceMeters(origin, a) - distanceMeters(origin, b))[0]
}

/** Сколько клиник с услугой в радиусе — нейтральная подсказка в напоминании, без рекламы */
export function countClinicsWithService(
  places: readonly Place[],
  origin: LngLat,
  service: string,
  radiusM: number,
): number {
  return places.filter(
    (p) =>
      p.category === 'clinic' && hasService(p, service) && distanceMeters(origin, p) <= radiusM,
  ).length
}
