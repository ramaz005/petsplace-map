import { describe, expect, it } from 'vitest'
import { FIXTURE_PLACES as PLACES } from '@/test/fixture-places'
import { matchesQuery } from './search'

const find = (query: string) => PLACES.filter((p) => matchesQuery(p, query)).map((p) => p.id)
const parks = PLACES.filter((p) => p.category === 'park').map((p) => p.id)

describe('умный поиск', () => {
  it('«площадка» находит все площадки, даже без этого слова в названии', () => {
    expect(find('площадка')).toEqual(parks)
    expect(find('площадки')).toEqual(parks)
    expect(find('где погулять с собакой')).toEqual(parks)
  })

  it('понимает начало слова при наборе и опечатку', () => {
    expect(find('площ')).toEqual(parks)
    expect(find('плащадка')).toEqual(parks)
  })

  it('сочетает смысл и признаки: «площадка без поводка», «кафе с террасой»', () => {
    const offLeash = find('площадка без поводка')
    expect(offLeash.length).toBeGreaterThan(0)
    expect(offLeash.every((id) => PLACES.find((p) => p.id === id)?.park?.offLeash)).toBe(true)
    expect(find('кафе с террасой')).toEqual(['pf-terrace', 'pf-sad'])
  })

  it('«круглосуточно» и «24/7» находят места без перерыва', () => {
    for (const q of ['круглосуточно', '24/7']) {
      expect(find(q).every((id) => PLACES.find((p) => p.id === id)?.hours.kind === 'always')).toBe(
        true,
      )
    }
  })

  it('по-прежнему ищет по названию, услугам и адресу', () => {
    expect(find('теплый нос')).toEqual(['clinic-teplyi-nos'])
    expect(find('чипирование')).toContain('clinic-drug')
    expect(find('Аргуновская')).toContain('shop-korm')
    expect(find('выставка')).toEqual(['event-expo'])
  })

  it('новые категории находятся по смыслу', () => {
    const cat = (q: string) =>
      new Set(find(q).map((id) => PLACES.find((p) => p.id === id)?.category))
    expect(cat('подстричь собаку')).toEqual(new Set(['grooming']))
    expect(cat('ветаптека')).toEqual(new Set(['pharmacy']))
    expect(cat('передержка на отпуск')).toEqual(new Set(['boarding']))
    expect(cat('дрессировка')).toEqual(new Set(['training']))
  })

  it('пустой запрос и служебные слова не фильтруют', () => {
    expect(find('')).toHaveLength(PLACES.length)
    expect(find('рядом')).toHaveLength(PLACES.length)
  })
})
