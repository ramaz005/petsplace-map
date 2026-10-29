import { describe, expect, it } from 'vitest'
import { formatHours, isOpenAt, openStatus } from './time'

const daily = (open: number, close: number) => ({
  kind: 'daily' as const,
  open: open * 60,
  close: close * 60,
})

describe('isOpenAt', () => {
  it('обычные часы', () => {
    expect(isOpenAt(daily(9, 21), 8 * 60 + 59)).toBe(false)
    expect(isOpenAt(daily(9, 21), 9 * 60)).toBe(true)
    expect(isOpenAt(daily(9, 21), 21 * 60)).toBe(false)
  })

  it('работа через полночь', () => {
    expect(isOpenAt(daily(18, 2), 23 * 60)).toBe(true)
    expect(isOpenAt(daily(18, 2), 60)).toBe(true)
    expect(isOpenAt(daily(18, 2), 3 * 60)).toBe(false)
  })

  it('до 24:00', () => {
    expect(isOpenAt(daily(12, 24), 23 * 60 + 59)).toBe(true)
    expect(openStatus(daily(12, 24), 13 * 60).label).toBe('Открыто до 24:00')
  })
})

describe('часы по дням недели', () => {
  // Пн–Пт 9:00–20:00, сб 10:00–18:00, вс выходной
  const weekly = {
    kind: 'weekly' as const,
    days: [
      ...Array.from({ length: 5 }, () => [[9 * 60, 20 * 60] as [number, number]]),
      [[10 * 60, 18 * 60] as [number, number]],
      [],
    ],
  }

  it('учитывает день недели', () => {
    expect(isOpenAt(weekly, 19 * 60, 0)).toBe(true)
    expect(isOpenAt(weekly, 19 * 60, 5)).toBe(false)
    expect(isOpenAt(weekly, 12 * 60, 6)).toBe(false)
  })

  it('подсказывает ближайшее открытие', () => {
    expect(openStatus(weekly, 8 * 60, 2).label).toBe('Закрыто · откроется в 9:00')
    expect(openStatus(weekly, 19 * 60, 5).label).toBe('Закрыто · откроется в пн в 9:00')
    expect(openStatus(weekly, 21 * 60, 4).label).toBe('Закрыто · откроется завтра в 10:00')
  })

  it('склеивает одинаковые дни в строку', () => {
    expect(formatHours(weekly)).toBe('Пн–пт 9:00–20:00, сб 10:00–18:00, вс выходной')
  })

  it('часы не указаны: не утверждаем, что открыто', () => {
    const status = openStatus({ kind: 'unknown' }, 12 * 60, 0)
    expect(status).toMatchObject({ isOpen: false, known: false, label: 'Часы не указаны' })
    expect(isOpenAt({ kind: 'unknown' }, 12 * 60, 0)).toBe(false)
  })
})
