import { useEffect, useState } from 'react'
import { moscowMinutesNow } from './time'

/** Текущее время в Москве в минутах; обновляется раз в минуту, чтобы «Открыто сейчас» не устаревало */
export function useMoscowMinutes(): number {
  const [minutes, setMinutes] = useState(() => moscowMinutesNow())
  useEffect(() => {
    const timer = window.setInterval(() => setMinutes(moscowMinutesNow()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return minutes
}
