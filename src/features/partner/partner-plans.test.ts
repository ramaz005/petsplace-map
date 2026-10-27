import { describe, expect, it } from 'vitest'
import type { PlaceCategory } from '@/data/types'
import { partnerGroup, plansFor } from './partner-plans'

const ALL_CATEGORIES: PlaceCategory[] = [
  'clinic',
  'petfriendly',
  'park',
  'shop',
  'event',
  'grooming',
  'pharmacy',
  'boarding',
  'training',
]

describe('тарифы партнёров', () => {
  it('грумеры, кинологи и передержки — исполнители, клиники отдельно, остальные — заведения', () => {
    expect(partnerGroup('clinic')).toBe('clinic')
    expect(partnerGroup('grooming')).toBe('executor')
    expect(partnerGroup('training')).toBe('executor')
    expect(partnerGroup('boarding')).toBe('executor')
    expect(partnerGroup('petfriendly')).toBe('venue')
    expect(partnerGroup('shop')).toBe('venue')
  })

  it('у каждого типа есть бесплатный базовый тариф первым', () => {
    for (const category of ALL_CATEGORIES) {
      expect(plansFor(category)[0]).toMatchObject({ id: 'base', price: '0 ₽' })
    }
  })
})
