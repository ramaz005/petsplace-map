import type { OpeningHours, TimeSpan } from '@/data/types'

const MINUTES_IN_DAY = 24 * 60
const WEEKDAY_SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const WEEKDAY_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function moscowParts(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
}

/** Минуты от полуночи по Москве — карта для московской аудитории, часовой пояс пользователя не важен */
export function moscowMinutesNow(date: Date = new Date()): number {
  const parts = moscowParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
  return hour * 60 + minute
}

/** День недели по Москве: 0 — понедельник, 6 — воскресенье */
export function moscowWeekdayNow(date: Date = new Date()): number {
  const weekday = moscowParts(date).find((p) => p.type === 'weekday')?.value ?? 'Mon'
  return Math.max(0, WEEKDAY_EN.indexOf(weekday))
}

function inSpan([open, close]: TimeSpan, minutes: number): boolean {
  // Заведение работает через полночь, например 18:00–02:00
  if (close <= open) return minutes >= open || minutes < close
  return minutes >= open && minutes < close
}

/** Интервалы работы в конкретный день недели */
function spansOn(hours: OpeningHours, weekday: number): TimeSpan[] {
  switch (hours.kind) {
    case 'always':
      return [[0, MINUTES_IN_DAY]]
    case 'daily':
      return [[hours.open, hours.close]]
    case 'weekly':
      return hours.days[weekday] ?? []
    case 'unknown':
      return []
  }
}

export function isOpenAt(
  hours: OpeningHours,
  minutes: number,
  weekday: number = moscowWeekdayNow(),
): boolean {
  if (hours.kind === 'always') return true
  return spansOn(hours, weekday).some((span) => inSpan(span, minutes))
}

export function formatClock(minutes: number): string {
  const normalized = ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

const closeClock = (close: number) => (close === MINUTES_IN_DAY ? '24:00' : formatClock(close))

export interface OpenStatus {
  isOpen: boolean
  label: string
  /** false — часов нет в источнике, статус не утверждаем */
  known: boolean
}

export function openStatus(
  hours: OpeningHours,
  minutes: number,
  weekday: number = moscowWeekdayNow(),
): OpenStatus {
  if (hours.kind === 'always') return { isOpen: true, label: 'Круглосуточно', known: true }
  if (hours.kind === 'unknown') return { isOpen: false, label: 'Часы не указаны', known: false }

  const current = spansOn(hours, weekday).find((span) => inSpan(span, minutes))
  if (current) return { isOpen: true, label: `Открыто до ${closeClock(current[1])}`, known: true }

  // Ближайшее открытие: сегодня позже или в один из следующих дней
  const later = spansOn(hours, weekday)
    .filter(([open]) => open > minutes)
    .sort((a, b) => a[0] - b[0])[0]
  if (later) {
    return { isOpen: false, label: `Закрыто · откроется в ${formatClock(later[0])}`, known: true }
  }
  for (let shift = 1; shift <= 7; shift += 1) {
    const day = (weekday + shift) % 7
    const first = [...spansOn(hours, day)].sort((a, b) => a[0] - b[0])[0]
    if (!first) continue
    const when = shift === 1 ? 'завтра' : `в ${WEEKDAY_SHORT[day]}`
    return {
      isOpen: false,
      label: `Закрыто · откроется ${when} в ${formatClock(first[0])}`,
      known: true,
    }
  }
  return { isOpen: false, label: 'Закрыто', known: true }
}

function formatSpans(spans: TimeSpan[]): string {
  if (spans.length === 0) return 'выходной'
  return spans.map(([open, close]) => `${formatClock(open)}–${closeClock(close)}`).join(', ')
}

/** «Пн–Пт 9:00–20:00, сб 10:00–18:00, вс выходной»: соседние дни с одинаковыми часами склеиваем */
export function formatHours(hours: OpeningHours): string {
  if (hours.kind === 'always') return 'Круглосуточно'
  if (hours.kind === 'unknown') return 'Часы не указаны'
  if (hours.kind === 'daily') return `Ежедневно ${formatSpans([[hours.open, hours.close]])}`

  const groups: { from: number; to: number; text: string }[] = []
  hours.days.forEach((spans, day) => {
    const text = formatSpans(spans)
    const last = groups.at(-1)
    if (last && last.text === text) last.to = day
    else groups.push({ from: day, to: day, text })
  })
  return groups
    .map(({ from, to, text }) => {
      const days = from === to ? WEEKDAY_SHORT[from] : `${WEEKDAY_SHORT[from]}–${WEEKDAY_SHORT[to]}`
      return `${days} ${text}`
    })
    .join(', ')
    .replace(/^./, (c) => c.toUpperCase())
}
