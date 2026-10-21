import { useEffect, useState } from 'react'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { Weather } from '@/lib/walk'
import { fetchWeather } from '@/lib/weather'

/**
 * Погода у точки пользователя. Один запрос при открытии карты: для подсказки к прогулке
 * обновление раз в сессию достаточно, библиотека запросов здесь была бы лишней.
 */
export function useWeather(): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchWeather(DEMO_USER_LOCATION, controller.signal).then((w) => {
      if (!controller.signal.aborted) setWeather(w)
    })
    return () => controller.abort()
  }, [])
  return weather
}
