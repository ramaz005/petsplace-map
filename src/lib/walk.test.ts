import { describe, expect, it } from 'vitest'
import { DEMO_HAZARDS } from '@/data/hazards'
import { DEMO_USER_LOCATION, PETS } from '@/data/places'
import { FIXTURE_PLACES as PLACES } from '@/test/fixture-places'
import { hazardsNear } from './hazards'
import { planWalk, walkAdvice, type Weather } from './walk'

const [bim] = PETS
if (!bim) throw new Error('Нет Бима')
const weather = (feelsLike: number, code = 1): Weather => ({
  temperature: feelsLike,
  feelsLike,
  code,
  windMs: 2,
  isDemo: true,
})

describe('planWalk', () => {
  it('строит круг через площадки, близкий к нужному времени', () => {
    for (const minutes of [20, 40, 60]) {
      const plan = planWalk(PLACES, bim, DEMO_USER_LOCATION, minutes, [])
      expect(plan).not.toBeNull()
      expect(plan?.stops.every((s) => s.category === 'park')).toBe(true)
      expect(Math.abs((plan?.minutes ?? 0) - minutes)).toBeLessThanOrEqual(minutes * 0.5)
    }
  })

  it('обходит площадки рядом с отметками об опасности и сообщает об этом', () => {
    const plan = planWalk(PLACES, bim, DEMO_USER_LOCATION, 60, DEMO_HAZARDS)
    expect(plan?.avoided.length).toBeGreaterThan(0)
    for (const stop of plan?.stops ?? [])
      expect(hazardsNear(stop, DEMO_HAZARDS, 50)).toHaveLength(0)
  })

  it('не ведёт крупную собаку на площадку для мелких пород', () => {
    const plan = planWalk(PLACES, bim, DEMO_USER_LOCATION, 40, [])
    expect(plan?.stops.some((s) => s.park?.zone === 'small')).toBe(false)
  })
})

describe('walkAdvice', () => {
  it('жара, гроза, реагенты, хорошая погода', () => {
    expect(walkAdvice(weather(30), bim, 7).tone).toBe('warn')
    expect(walkAdvice(weather(15, 95), bim, 7).tone).toBe('stop')
    expect(walkAdvice(weather(-2, 71), bim, 1).text).toMatch(/реагенты/)
    expect(walkAdvice(weather(12), bim, 10).tone).toBe('ok')
  })
})
