import type { LngLat, Pet, Place, PlaceCategory } from '@/data/types'
import { distanceMeters } from './geo'
import { isPaused, isVerified } from './level'
import { matchesQuery } from './search'
import { isOpenAt } from './time'

export type CategoryFilter = 'all' | PlaceCategory

/** Услуга, по которой работает подбор клиник из напоминания о прививке */
export const VACCINATION_SERVICE = 'Вакцинация'

export interface PlaceFilters {
  category: CategoryFilter
  district: string
  query: string
  fencedOnly: boolean
  offLeashOnly: boolean
  openNow: boolean
  partnersOnly: boolean
  fitsPet: boolean
  favoritesOnly: boolean
  /** Только проверенные звонком или на месте: уровни 2–3 */
  verifiedOnly: boolean
  /** Только места с этой услугой. Пользователь не выбирает её сам: ставит режим «к прививке» */
  service: string | null
}

export const DEFAULT_FILTERS: PlaceFilters = {
  category: 'all',
  district: '',
  query: '',
  fencedOnly: false,
  offLeashOnly: false,
  openNow: false,
  partnersOnly: false,
  fitsPet: false,
  favoritesOnly: false,
  verifiedOnly: false,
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
  /** День недели по Москве, 0 — понедельник. Не задан — сегодняшний */
  weekday?: number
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

/** Оказывает ли место нужную услугу — только если это указано в карточке */
export function hasService(place: Place, service: string): boolean {
  return place.services?.includes(service) ?? false
}

/**
 * Может ли клиника оказать услугу: указана в карточке или список услуг ещё не заполнен.
 * У клиник из OpenStreetMap услуг нет, но прививки делают почти все — не прячем их из подбора.
 */
export function mayOfferService(place: Place, service: string): boolean {
  if (place.services?.length) return place.services.includes(service)
  return place.category === 'clinic'
}

/** Фильтр и сортировка списка по расстоянию */
export function filterPlaces(
  places: readonly Place[],
  filters: PlaceFilters,
  ctx: FilterContext,
): PlaceResult[] {
  const parkFiltersActive =
    filters.category === 'park' && (filters.fencedOnly || filters.offLeashOnly)
  const results: PlaceResult[] = []
  for (const place of places) {
    if (filters.category !== 'all' && place.category !== filters.category) continue
    if (filters.district && (place.district !== filters.district || place.source === 'demo')) continue
    if (parkFiltersActive && place.source === 'demo') continue
    if (parkFiltersActive && filters.fencedOnly && place.park?.fenced !== true) continue
    if (parkFiltersActive && filters.offLeashOnly && place.park?.offLeash !== true) continue
    if (filters.service && !mayOfferService(place, filters.service)) continue
    if (!matchesQuery(place, filters.query)) continue
    if (filters.partnersOnly && !place.partner) continue
    if (filters.favoritesOnly && !ctx.favorites?.includes(place.id)) continue
    if (filters.verifiedOnly && !isVerified(place)) continue
    // Временно закрытое — не в подборе к прививке
    if (filters.service && isPaused(place)) continue
    // У события часы действуют только в дни проведения: в будни «Открыто сейчас» его не показывает
    const isOpen =
      !place.event && !isPaused(place) && isOpenAt(place.hours, ctx.minutes, ctx.weekday)
    if (filters.openNow && !isOpen) continue
    const fit = petFit(place, ctx.pet)
    if (filters.fitsPet && !fit.fits) continue
    // «Подходит питомцу» про заведение можно утверждать, только если условия проверены звонком
    if (filters.fitsPet && place.category === 'petfriendly' && !isVerified(place)) continue
    results.push({ place, distance: distanceMeters(ctx.origin, place), fit, isOpen })
  }
  // К прививке: сначала проверенные клиники, где услуга подтверждена, потом остальные по расстоянию
  if (filters.service) {
    const service = filters.service
    const confirmed = (p: Place) => isVerified(p) && hasService(p, service)
    return results.sort(
      (a, b) => Number(confirmed(b.place)) - Number(confirmed(a.place)) || a.distance - b.distance,
    )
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
  if (filters.category === 'park' && (filters.fencedOnly || filters.offLeashOnly)) {
    counts.park = filterPlaces(places, filters, ctx).length
  }
  if (filters.service && filters.category !== 'all') {
    counts[filters.category] = filterPlaces(places, filters, ctx).length
  }
  return counts
}

/**
 * Ближайшая круглосуточная клиника — для кнопки «24/7». Сначала среди проверенных звонком или на месте;
 * если таких нет, — из открытых данных, и интерфейс просит позвонить перед выездом
 */
export function nearestAlwaysOpenClinic(
  places: readonly Place[],
  origin: LngLat,
): Place | undefined {
  const candidates = places
    .filter((p) => p.category === 'clinic' && p.hours.kind === 'always' && !isPaused(p))
    .sort((a, b) => distanceMeters(origin, a) - distanceMeters(origin, b))
  return candidates.find(isVerified) ?? candidates[0]
}

/** Сколько клиник в радиусе могут оказать услугу — подсказка в напоминании о прививке */
export function countClinicsWithService(
  places: readonly Place[],
  origin: LngLat,
  service: string,
  radiusM: number,
): number {
  return places.filter(
    (p) =>
      p.category === 'clinic' &&
      !isPaused(p) &&
      mayOfferService(p, service) &&
      distanceMeters(origin, p) <= radiusM,
  ).length
}
