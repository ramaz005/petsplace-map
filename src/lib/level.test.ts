import { describe, expect, it } from 'vitest'
import { DEMO_USER_LOCATION, PETS, PLACES } from '@/data/places'
import type { Pet, Place } from '@/data/types'
import {
  DEFAULT_FILTERS,
  filterPlaces,
  nearestAlwaysOpenClinic,
  VACCINATION_SERVICE,
} from './filters'
import { isPaused, isVerified, placeLevel } from './level'

const bim = PETS.find((p) => p.id === 'bim') as Pet
const ctx = { pet: bim, minutes: 12 * 60, origin: DEMO_USER_LOCATION }

const clinic = (id: string, overrides: Partial<Place>): Place => ({
  id,
  name: id,
  category: 'clinic',
  subtype: 'clinic',
  lat: DEMO_USER_LOCATION.lat,
  lon: DEMO_USER_LOCATION.lon,
  address: '',
  hours: { kind: 'always' },
  source: 'osm',
  ...overrides,
})

describe('уровни проверки', () => {
  it('места из OpenStreetMap — уровень 0, примеры — проверены, если уровень не задан', () => {
    expect(placeLevel(clinic('a', {}))).toBe(0)
    expect(placeLevel(clinic('b', { source: 'demo' }))).toBe(2)
    expect(placeLevel(clinic('c', { source: 'demo', level: 3 }))).toBe(3)
  })

  it('в примерах есть все уровни и временно закрытое место', () => {
    const demo = PLACES.filter((p) => p.source === 'demo')
    const levels = new Set(demo.map(placeLevel))
    expect([...levels].sort()).toEqual([1, 2, 3])
    expect(demo.some(isPaused)).toBe(true)
    expect(PLACES.filter((p) => p.source === 'osm').every((p) => placeLevel(p) === 0)).toBe(true)
  })

  it('«Только проверенные» оставляет уровни 2–3', () => {
    const results = filterPlaces(PLACES, { ...DEFAULT_FILTERS, verifiedOnly: true }, ctx)
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((r) => isVerified(r.place))).toBe(true)
  })

  it('временно закрытое место не открыто и не попадает в подбор к прививке', () => {
    const paused = clinic('p', {
      source: 'demo',
      status: 'paused',
      services: [VACCINATION_SERVICE],
    })
    const [open] = filterPlaces([paused], DEFAULT_FILTERS, ctx)
    expect(open?.isOpen).toBe(false)
    const vaccine = filterPlaces(
      [paused],
      { ...DEFAULT_FILTERS, category: 'clinic', service: VACCINATION_SERVICE },
      ctx,
    )
    expect(vaccine).toEqual([])
  })

  it('к прививке сначала проверенные клиники с подтверждённой услугой', () => {
    const near = clinic('near-unverified', {})
    const far = clinic('far-verified', {
      source: 'demo',
      services: [VACCINATION_SERVICE],
      lat: DEMO_USER_LOCATION.lat + 0.02,
    })
    const results = filterPlaces(
      [near, far],
      { ...DEFAULT_FILTERS, category: 'clinic', service: VACCINATION_SERVICE },
      ctx,
    )
    expect(results.map((r) => r.place.id)).toEqual(['far-verified', 'near-unverified'])
  })

  it('«24/7» ведёт в проверенную клинику, а без неё — в ближайшую из открытых данных', () => {
    const near = clinic('near-osm', {})
    const far = clinic('far-checked', { source: 'demo', lat: DEMO_USER_LOCATION.lat + 0.03 })
    expect(nearestAlwaysOpenClinic([near, far], DEMO_USER_LOCATION)?.id).toBe('far-checked')
    expect(nearestAlwaysOpenClinic([near], DEMO_USER_LOCATION)?.id).toBe('near-osm')
    const paused = clinic('paused', { source: 'demo', status: 'paused' })
    expect(nearestAlwaysOpenClinic([paused, near], DEMO_USER_LOCATION)?.id).toBe('near-osm')
  })
})
