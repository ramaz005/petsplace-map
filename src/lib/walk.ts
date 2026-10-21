import type { Hazard, LngLat, Pet, Place } from '@/data/types'
import { distanceMeters } from './geo'
import { hazardsNear } from './hazards'

/** Темп с собакой и запас на изгибы улиц относительно прямой */
const WALK_M_PER_MIN = 70
const STREET_FACTOR = 1.3
/** Время игры на площадке в каждой остановке */
const PLAY_MIN = 8

export interface WalkPlan {
  stops: Place[]
  distanceM: number
  minutes: number
  /** Площадки, которые обошли из-за отметок об опасности */
  avoided: { place: Place; hazard: Hazard }[]
}

function loopMeters(origin: LngLat, stops: Place[]): number {
  const points = [origin, ...stops, origin]
  let sum = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a && b) sum += distanceMeters(a, b)
  }
  return sum * STREET_FACTOR
}

/**
 * Круговая прогулка на заданное время через 1–2 площадки.
 * Площадки рядом с отметками об опасности не берём — и говорим об этом пользователю.
 */
export function planWalk(
  places: readonly Place[],
  pet: Pet,
  origin: LngLat,
  minutes: number,
  hazards: readonly Hazard[],
): WalkPlan | null {
  const avoided: WalkPlan['avoided'] = []
  const parks = places.filter((p) => {
    if (p.category !== 'park' || !p.park) return false
    if (pet.size === 'large' && p.park.zone === 'small') return false
    const near = hazardsNear(p, hazards, 50)[0]
    if (near) {
      avoided.push({ place: p, hazard: near.hazard })
      return false
    }
    return true
  })

  const options: Place[][] = parks.map((p) => [p])
  for (const a of parks) for (const b of parks) if (a !== b) options.push([a, b])

  let best: { stops: Place[]; distanceM: number; minutes: number; score: number } | null = null
  for (const stops of options) {
    const distanceM = loopMeters(origin, stops)
    const total = Math.round(distanceM / WALK_M_PER_MIN + PLAY_MIN * stops.length)
    // Ближе к нужному времени — лучше; активной собаке — площадки без поводка и со снарядами
    let score = Math.abs(total - minutes)
    for (const s of stops) {
      if (pet.energy === 'high' && s.park?.offLeash) score -= 2
      if (pet.energy === 'high' && s.park?.agility) score -= 1
    }
    if (!best || score < best.score) best = { stops, distanceM, minutes: total, score }
  }
  if (!best || best.minutes > minutes * 1.6) return null
  return { stops: best.stops, distanceM: best.distanceM, minutes: best.minutes, avoided }
}

export interface Weather {
  temperature: number
  feelsLike: number
  /** Код погоды WMO: 0 ясно, 61 дождь, 71 снег, 95 гроза */
  code: number
  windMs: number
  /** Данные не из сервиса, а демонстрационные */
  isDemo: boolean
}

export function describeWeather(code: number): string {
  if (code === 0) return 'ясно'
  if (code <= 3) return 'облачно'
  if (code <= 48) return 'туман'
  if (code <= 67 || (code >= 80 && code <= 82)) return 'дождь'
  if (code <= 77 || code === 85 || code === 86) return 'снег'
  return 'гроза'
}

export interface WalkAdvice {
  text: string
  tone: 'ok' | 'warn' | 'stop'
  /** Рекомендуемая длительность, мин */
  maxMinutes: number
}

/** Совет к прогулке по погоде и профилю питомца */
export function walkAdvice(weather: Weather, pet: Pet, month: number): WalkAdvice {
  const { feelsLike: t, code } = weather
  const kind = describeWeather(code)
  if (kind === 'гроза') return { text: 'Гроза: лучше переждать дома', tone: 'stop', maxMinutes: 10 }
  if (t >= 27) {
    return {
      text: `Жара: гуляйте до 10:00 или после 20:00, возьмите воду${pet.size === 'large' ? ', без активных игр' : ''}`,
      tone: 'warn',
      maxMinutes: 20,
    }
  }
  if (t <= -15)
    return { text: 'Сильный мороз: короткий круг, защитите лапы', tone: 'warn', maxMinutes: 20 }
  const winter = month >= 11 || month <= 3
  if (t <= 1 && (kind === 'снег' || winter)) {
    return {
      text: 'На тротуарах реагенты: помойте лапы после прогулки',
      tone: 'warn',
      maxMinutes: 40,
    }
  }
  if (kind === 'дождь')
    return { text: 'Дождь: короткий круг, потом вытереть лапы', tone: 'warn', maxMinutes: 20 }
  if (t >= 22) return { text: 'Тепло: держите воду под рукой', tone: 'ok', maxMinutes: 40 }
  return {
    text:
      pet.energy === 'high'
        ? 'Отличная погода для длинной прогулки'
        : 'Хорошая погода для прогулки',
    tone: 'ok',
    maxMinutes: 60,
  }
}
