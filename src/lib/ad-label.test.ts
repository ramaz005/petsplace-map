import { describe, expect, it } from 'vitest'
import type { Place } from '@/data/types'
import { adLabel } from './ad-label'

const base: Place = {
  id: 'test',
  name: 'Клиника «Тест»',
  category: 'clinic',
  subtype: 'clinic',
  lat: 55.8,
  lon: 37.6,
  address: 'Тестовая ул., 1',
  hours: { kind: 'always' },
  verifiedAt: '2026-10-01',
}

const offer = { title: '−10 %', promoCode: 'TEST10', bookingUrl: 'https://example.com' }

describe('adLabel', () => {
  it('у места без партнёрства маркировки нет', () => {
    expect(adLabel(base)).toBeNull()
  })

  it('без указанного рекламодателя берёт название места', () => {
    expect(adLabel({ ...base, partner: offer })).toBe('Реклама · Клиника «Тест»')
  })

  it('добавляет рекламодателя и erid, когда они есть', () => {
    expect(
      adLabel({ ...base, partner: { ...offer, advertiser: 'ООО «Тест»', erid: '2Vtzqx' } }),
    ).toBe('Реклама · ООО «Тест» · erid: 2Vtzqx')
  })
})
