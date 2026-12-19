import { describe, expect, it } from 'vitest'
import { DEMO_USER_LOCATION, PETS } from '@/data/places'
import { FIXTURE_PLACES as PLACES } from '@/test/fixture-places'
import type { Pet, Place } from '@/data/types'
import {
  countByCategory,
  countClinicsWithService,
  DEFAULT_FILTERS,
  filterPlaces,
  nearestAlwaysOpenClinic,
  petFit,
  VACCINATION_SERVICE,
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

  it('подбор к прививке: только клиники с вакцинацией, ближе — выше', () => {
    const results = filterPlaces(
      PLACES,
      { ...DEFAULT_FILTERS, category: 'clinic', service: VACCINATION_SERVICE },
      ctx(),
    )
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((r) => r.place.services?.includes(VACCINATION_SERVICE))).toBe(true)
    const distances = results.map((r) => r.distance)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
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

describe('выбор района', () => {
  it('ограничивает выдачу и счётчики, сохраняя поиск по названию', () => {
    const park: Place = {
      ...byId('park-gorky'),
      name: 'Площадка у парка',
      source: 'osm',
      district: 'район Хамовники',
    }
    const places: Place[] = [
      park,
      { ...park, id: 'outside', district: 'район Арбат' },
      { ...park, id: 'example', source: 'demo' },
      { ...park, id: 'unknown', district: undefined },
    ]
    const filters = { ...DEFAULT_FILTERS, district: 'район Хамовники', query: 'площадка' }
    expect(filterPlaces(places, filters, ctx()).map(({ place }) => place.id)).toEqual([park.id])
    expect(countByCategory(places, filters, ctx()).park).toBe(1)
    expect(filterPlaces(places, { ...filters, district: '' }, ctx())).toHaveLength(4)
  })
})

describe('условия площадок', () => {
  const park: Place = { ...byId('park-gorky'), source: 'osm' }
  const places: Place[] = [
    { ...park, id: 'both', park: { fenced: true, offLeash: true } },
    { ...park, id: 'fenced', park: { fenced: true, offLeash: false } },
    { ...park, id: 'off-leash', park: { offLeash: true } },
    { ...park, id: 'unknown', park: undefined },
    { ...park, id: 'demo', source: 'demo', park: { fenced: true, offLeash: true } },
    byId('clinic-drug'),
  ]
  const filters = { ...DEFAULT_FILTERS, category: 'park' as const }

  it('применяет каждый фильтр отдельно и пересекает условия при совместном выборе', () => {
    const ids = (options: Partial<typeof filters>) =>
      filterPlaces(places, { ...filters, ...options }, ctx()).map(({ place }) => place.id)
    expect(ids({ fencedOnly: true })).toEqual(['both', 'fenced'])
    expect(ids({ offLeashOnly: true })).toEqual(['both', 'off-leash'])
    expect(ids({ fencedOnly: true, offLeashOnly: true })).toEqual(['both'])
  })

  it('сужает счётчик площадок и оставляет соседние категории доступными', () => {
    const counts = countByCategory(places, { ...filters, fencedOnly: true }, ctx())
    expect(counts.park).toBe(2)
    expect(counts.clinic).toBe(1)
    expect(counts.all).toBe(places.length)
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

describe('countByCategory при подборе к прививке', () => {
  it('услуга сужает только текущую категорию, соседние чипсы считают без неё', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      category: 'clinic' as const,
      service: VACCINATION_SERVICE,
    }
    const counts = countByCategory(PLACES, filters, ctx())
    const parks = PLACES.filter((p) => p.category === 'park').length
    expect(counts.park).toBe(parks)
    expect(counts.clinic).toBe(filterPlaces(PLACES, filters, ctx()).length)
  })
})

describe('countClinicsWithService', () => {
  it('считает только клиники с услугой в радиусе', () => {
    const all = countClinicsWithService(PLACES, DEMO_USER_LOCATION, VACCINATION_SERVICE, 50_000)
    const expected = PLACES.filter(
      (p) => p.category === 'clinic' && p.services?.includes(VACCINATION_SERVICE),
    ).length
    expect(all).toBe(expected)
    expect(countClinicsWithService(PLACES, DEMO_USER_LOCATION, VACCINATION_SERVICE, 0)).toBe(0)
  })
})
