import type { OpeningHours } from '@/data/types'

const MINUTES_IN_DAY = 24 * 60

/** Минуты от полуночи по Москве — карта для московской аудитории, часовой пояс пользователя не важен */
export function moscowMinutesNow(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
  return hour * 60 + minute
}

export function isOpenAt(hours: OpeningHours, minutes: number): boolean {
  if (hours.kind === 'always') return true
  const { open, close } = hours
  // Заведение работает через полночь, например 18:00–02:00
  if (close <= open) return minutes >= open || minutes < close
  return minutes >= open && minutes < close
}

export function formatClock(minutes: number): string {
  const normalized = ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

export interface OpenStatus {
  isOpen: boolean
  label: string
}

export function openStatus(hours: OpeningHours, minutes: number): OpenStatus {
  if (hours.kind === 'always') return { isOpen: true, label: 'Круглосуточно' }
  const isOpen = isOpenAt(hours, minutes)
  const closeLabel = hours.close === MINUTES_IN_DAY ? '24:00' : formatClock(hours.close)
  return isOpen
    ? { isOpen, label: `Открыто до ${closeLabel}` }
    : { isOpen, label: `Закрыто · откроется в ${formatClock(hours.open)}` }
}

export function formatHours(hours: OpeningHours): string {
  if (hours.kind === 'always') return 'Круглосуточно'
  const closeLabel = hours.close === MINUTES_IN_DAY ? '24:00' : formatClock(hours.close)
  return `Ежедневно ${formatClock(hours.open)}–${closeLabel}`
}
