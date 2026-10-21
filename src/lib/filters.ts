import type { LngLat, Pet, Place, PlaceCategory } from '@/data/types'
import { distanceMeters } from './geo'
import { isOpenAt } from './time'

export type CategoryFilter = 'all' | PlaceCategory

export interface PlaceFilters {
  category: CategoryFilter
  query: string
  openNow: boolean
  partnersOnly: boolean
  fitsPet: boolean
}

export const DEFAULT_FILTERS: PlaceFilters = {
  category: 'all',
  query: '',
  openNow: false,
  partnersOnly: false,
  fitsPet: false,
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

const normalize = (value: string) => value.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е').trim()

function matchesQuery(place: Place, query: string): boolean {
  const q = normalize(query)
  if (!q) return true
  const haystack = normalize([place.name, place.address, ...(place.services ?? [])].join(' '))
  return haystack.includes(q)
}

export interface FilterContext {
  pet: Pet
  /** Минуты от полуночи по Москве */
  minutes: number
  origin: LngLat
  /** Режим «к прививке»: партнёры выше остальных */
  partnersFirst: boolean
}

export interface PlaceResult {
  place: Place
  distance: number
  fit: PetFit
  isOpen: boolean
}

export function filterPlaces(
  places: readonly Place[],
  filters: PlaceFilters,
  ctx: FilterContext,
): PlaceResult[] {
  const results: PlaceResult[] = []
  for (const place of places) {
    if (filters.category !== 'all' && place.category !== filters.category) continue
    if (!matchesQuery(place, filters.query)) continue
    if (filters.partnersOnly && !place.partner) continue
    // У события часы действуют только в дни проведения: в будни «Открыто сейчас» его не показывает
    const isOpen = !place.event && isOpenAt(place.hours, ctx.minutes)
    if (filters.openNow && !isOpen) continue
    const fit = petFit(place, ctx.pet)
    if (filters.fitsPet && !fit.fits) continue
    results.push({ place, distance: distanceMeters(ctx.origin, place), fit, isOpen })
  }
  return results.sort((a, b) => {
    if (ctx.partnersFirst) {
      const partnerDiff = Number(Boolean(b.place.partner)) - Number(Boolean(a.place.partner))
      if (partnerDiff !== 0) return partnerDiff
    }
    return a.distance - b.distance
  })
}

/** Сколько мест в каждой категории при остальных фильтрах — для счётчиков на чипсах */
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
  }
  for (const { place } of filterPlaces(places, { ...filters, category: 'all' }, ctx)) {
    counts.all += 1
    counts[place.category] += 1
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
