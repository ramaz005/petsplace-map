import { describe, expect, it } from 'vitest'
import { distanceMeters } from '@/lib/geo'
import { nearestAlwaysOpenClinic } from '@/lib/filters'
import { OSM_PLACES } from './osm-places'
import { DEMO_USER_LOCATION, PLACES } from './places'

const real = PLACES.filter((p) => p.source === 'osm')
const demo = PLACES.filter((p) => p.source === 'demo')

describe('данные карты', () => {
  it('настоящие места из OpenStreetMap лежат вокруг точки показа', () => {
    expect(real.length).toBe(OSM_PLACES.length)
    expect(real.length).toBeGreaterThan(40)
    for (const place of real) {
      expect(place.osmId).toMatch(/^(node|way)\/\d+$/)
      expect(distanceMeters(DEMO_USER_LOCATION, place)).toBeLessThan(4000)
    }
  })

  it('у настоящих мест нет выдуманного: акций, рейтингов, отметок о проверке', () => {
    for (const place of real) {
      expect(place.partner, place.name).toBeUndefined()
      expect(place.rating, place.name).toBeUndefined()
      expect(place.reviews, place.name).toBeUndefined()
      expect(place.verifiedAt, place.name).toBeUndefined()
      expect(place.petRules, place.name).toBeUndefined()
    }
  })

  it('партнёры с акциями — только среди примеров', () => {
    const partners = PLACES.filter((p) => p.partner)
    expect(partners.length).toBeGreaterThan(0)
    expect(partners.every((p) => p.source === 'demo')).toBe(true)
    expect(demo.length).toBeLessThan(real.length / 4)
  })

  it('id мест не повторяются', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length)
  })

  it('кнопка «24/7» ведёт в настоящую круглосуточную клинику', () => {
    const clinic = nearestAlwaysOpenClinic(PLACES, DEMO_USER_LOCATION)
    expect(clinic?.source).toBe('osm')
  })
})
