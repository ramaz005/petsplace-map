import { describe, expect, it } from 'vitest'
import { DEMO_USER_LOCATION, PETS } from '@/data/places'
import { FIXTURE_PLACES as PLACES } from '@/test/fixture-places'
import { recommendPlaces } from './recommend'

const [bim, musya] = PETS
if (!bim || !musya) throw new Error('В демо-данных нужны Бим и Муся')

describe('recommendPlaces', () => {
  it('активному лабрадору советует площадки без поводка и не советует зону для мелких', () => {
    const recs = recommendPlaces(PLACES, bim, [], DEMO_USER_LOCATION)
    expect(recs).toHaveLength(3)
    expect(recs[0]?.place.park?.offLeash).toBe(true)
    expect(recs.some((r) => r.place.park?.zone === 'small')).toBe(false)
  })

  it('кошке не советует площадки и места только для собак', () => {
    const recs = recommendPlaces(PLACES, musya, [], DEMO_USER_LOCATION)
    expect(recs.length).toBeGreaterThan(0)
    expect(recs.every((r) => r.place.category !== 'park')).toBe(true)
    expect(recs.every((r) => r.place.petRules?.pets !== 'dogs')).toBe(true)
  })

  it('учитывает избранное и не советует уже сохранённое', () => {
    const recs = recommendPlaces(PLACES, musya, ['pf-carrier'], DEMO_USER_LOCATION)
    expect(recs.some((r) => r.place.id === 'pf-carrier')).toBe(false)
    expect(recs.some((r) => r.reason.includes('из избранного'))).toBe(true)
  })

  it('у каждого совета есть понятная причина', () => {
    for (const pet of PETS) {
      for (const rec of recommendPlaces(PLACES, pet, [], DEMO_USER_LOCATION)) {
        expect(rec.reason.length).toBeGreaterThan(5)
      }
    }
  })
})
