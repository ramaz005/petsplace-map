import { describe, expect, it } from 'vitest'
import { DAYS, plural } from './plural'

describe('plural', () => {
  it.each([
    [1, 'день'],
    [3, 'дня'],
    [5, 'дней'],
    [11, 'дней'],
    [21, 'день'],
    [24, 'дня'],
  ])('%i → %s', (n, expected) => {
    expect(plural(n, DAYS)).toBe(expected)
  })
})
