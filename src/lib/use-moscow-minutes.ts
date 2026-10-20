import { useEffect, useState } from 'react'
import { moscowMinutesNow } from './time'

/**
 * Время для показа заказчику: ?time=14:30 в ссылке фиксирует часы,
 * чтобы демо выглядело одинаково и днём, и поздно вечером.
 */
function demoMinutesFromUrl(): number | null {
  if (typeof window === 'undefined') return null
  const match = /^(\d{1,2}):(\d{2})$/.exec(
    new URLSearchParams(window.location.search).get('time') ?? '',
  )
  if (!match) return null
  const minutes = Number(match[1]) * 60 + Number(match[2])
  return minutes < 24 * 60 ? minutes : null
}

/** Текущее время в Москве в минутах; обновляется раз в минуту, чтобы «Открыто сейчас» не устаревало */
export function useMoscowMinutes(): number {
  const [minutes, setMinutes] = useState(() => demoMinutesFromUrl() ?? moscowMinutesNow())
  useEffect(() => {
    if (demoMinutesFromUrl() !== null) return
    const timer = window.setInterval(() => setMinutes(moscowMinutesNow()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return minutes
}
