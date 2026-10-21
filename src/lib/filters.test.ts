import { describe, expect, it } from 'vitest'
import { DEMO_USER_LOCATION, PETS, PLACES } from '@/data/places'
import type { Pet } from '@/data/types'
import {
  DEFAULT_FILTERS,
  filterPlaces,
  nearestAlwaysOpenClinic,
  petFit,
  type FilterContext,
} from './filters'

const bim = PETS.find((p) => p.id === 'bim') as Pet
const musya = PETS.find((p) => p.id === 'musya') as Pet
const byId = (id: string) => {
  const place = PLACES.find((p) => p.id === id)
  if (!place) throw new Error(`Нет места ${id}`)
  return place
}

const ctx = (overrides: Partial<FilterContext> = {}): FilterContext => ({
  pet: bim,
  minutes: 12 * 60,
  origin: DEMO_USER_LOCATION,
  partnersFirst: false,
  ...overrides,
})

describe('petFit', () => {
  it('отсекает крупную собаку в отеле с лимитом 10 кг', () => {
    expect(petFit(byId('pf-hotel'), bim)).toEqual({ fits: false, reason: 'Питомцы до 10 кг' })
    expect(petFit(byId('pf-hotel'), musya).fits).toBe(true)
  })

  it('не пускает кошку туда, где только собаки, и на собачью площадку', () => {
    expect(petFit(byId('pf-gav'), musya).fits).toBe(false)
    expect(petFit(byId('park-gorky'), musya)).toEqual({ fits: false, reason: 'Площадка для собак' })
  })

  it('«только в переноске» не подходит лабрадору', () => {
    expect(petFit(byId('pf-carrier'), bim).fits).toBe(false)
  })

  it('клиникам правила не нужны — подходят всем', () => {
    expect(petFit(byId('clinic-drug'), musya).fits).toBe(true)
  })
})

describe('filterPlaces', () => {
  it('сортирует по расстоянию', () => {
    const results = filterPlaces(PLACES, DEFAULT_FILTERS, ctx())
    const distances = results.map((r) => r.distance)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
  })

  it('в режиме прививки ставит партнёров первыми', () => {
    const results = filterPlaces(
      PLACES,
      { ...DEFAULT_FILTERS, category: 'clinic' },
      ctx({ partnersFirst: true }),
    )
    const firstNonPartner = results.findIndex((r) => !r.place.partner)
    const lastPartner = results.map((r) => Boolean(r.place.partner)).lastIndexOf(true)
    expect(lastPartner).toBeLessThan(firstNonPartner)
  })

  it('«Открыто сейчас» в 3 ночи оставляет только круглосуточные', () => {
    const results = filterPlaces(
      PLACES,
      { ...DEFAULT_FILTERS, openNow: true },
      ctx({ minutes: 3 * 60 }),
    )
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((r) => r.place.hours.kind === 'always')).toBe(true)
  })

  it('ищет без учёта регистра и буквы «ё»', () => {
    const results = filterPlaces(PLACES, { ...DEFAULT_FILTERS, query: 'ТЕПЛЫЙ' }, ctx())
    expect(results.map((r) => r.place.id)).toEqual(['clinic-teplyi-nos'])
  })

  it('«Подходит питомцу» убирает неподходящие места', () => {
    const results = filterPlaces(PLACES, { ...DEFAULT_FILTERS, fitsPet: true }, ctx())
    expect(results.some((r) => r.place.id === 'pf-hotel')).toBe(false)
  })
})

describe('избранное', () => {
  it('«Избранное» оставляет только сохранённые места', () => {
    const results = filterPlaces(
      PLACES,
      { ...DEFAULT_FILTERS, favoritesOnly: true },
      ctx({ favorites: ['pf-miska', 'clinic-drug'] }),
    )
    expect(results.map((r) => r.place.id).sort()).toEqual(['clinic-drug', 'pf-miska'])
  })

  it('без сохранённых мест список пуст', () => {
    expect(filterPlaces(PLACES, { ...DEFAULT_FILTERS, favoritesOnly: true }, ctx())).toEqual([])
  })
})

describe('nearestAlwaysOpenClinic', () => {
  it('находит круглосуточную клинику', () => {
    expect(nearestAlwaysOpenClinic(PLACES, DEMO_USER_LOCATION)?.id).toBe('clinic-24')
  })
})
