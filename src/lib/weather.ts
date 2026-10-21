import type { LngLat } from '@/data/types'
import type { Weather } from './walk'

/** Если сервис погоды недоступен, показываем честно помеченные демо-данные, а не пустоту */
const DEMO_WEATHER: Weather = { temperature: 9, feelsLike: 6, code: 3, windMs: 4, isDemo: true }

/**
 * Open-Meteo: бесплатно и без ключа, подходит для прототипа.
 * В проде для РФ — Яндекс Погода API через свой бэкенд с кешем на 15 минут.
 */
export async function fetchWeather(point: LngLat, signal?: AbortSignal): Promise<Weather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${point.lat}&longitude=${point.lon}` +
    '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&wind_speed_unit=ms'
  try {
    const response = await fetch(url, { signal: signal ?? AbortSignal.timeout(5000) })
    if (!response.ok) return DEMO_WEATHER
    const data: unknown = await response.json()
    const current = (data as { current?: Record<string, unknown> }).current
    const num = (key: string) => (typeof current?.[key] === 'number' ? current[key] : null)
    const temperature = num('temperature_2m')
    if (temperature === null) return DEMO_WEATHER
    return {
      temperature: Math.round(temperature),
      feelsLike: Math.round(num('apparent_temperature') ?? temperature),
      code: num('weather_code') ?? 0,
      windMs: Math.round(num('wind_speed_10m') ?? 0),
      isDemo: false,
    }
  } catch {
    return DEMO_WEATHER
  }
}
