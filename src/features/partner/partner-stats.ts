/** Демо-статистика партнёра: детерминированная по id, чтобы цифры не прыгали между показами */
export interface DayStat {
  date: Date
  views: number
  opens: number
}

export interface PartnerStats {
  days: DayStat[]
  totals: {
    views: number
    opens: number
    routes: number
    calls: number
    promo: number
    bookings: number
  }
  /** Изменение к предыдущим 14 дням, % */
  deltas: { views: number; opens: number; bookings: number }
}

function seeded(seed: string) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

export function partnerStats(placeId: string, today = new Date()): PartnerStats {
  const rand = seeded(placeId)
  const days: DayStat[] = []
  for (let i = 13; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    const weekend = date.getDay() === 0 || date.getDay() === 6
    // Плавный рост после подключения к карте и всплеск в выходные
    const views = Math.round((620 + (13 - i) * 18) * (weekend ? 1.35 : 1) * (0.88 + rand() * 0.24))
    days.push({ date, views, opens: Math.round(views * (0.14 + rand() * 0.04)) })
  }
  const views = days.reduce((s, d) => s + d.views, 0)
  const opens = days.reduce((s, d) => s + d.opens, 0)
  const routes = Math.round(opens * 0.21)
  const calls = Math.round(opens * 0.06)
  const promo = Math.round(opens * 0.17)
  return {
    days,
    totals: { views, opens, routes, calls, promo, bookings: Math.round((calls + promo) * 0.32) },
    deltas: { views: 18, opens: 24, bookings: 31 },
  }
}
