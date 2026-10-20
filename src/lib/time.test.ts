import { describe, expect, it } from 'vitest'
import { isOpenAt, openStatus } from './time'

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
