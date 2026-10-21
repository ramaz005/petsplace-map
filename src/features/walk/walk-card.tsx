import { CloudSun, Footprints, Loader2, Navigation, ShieldAlert, X } from 'lucide-react'
import { useState } from 'react'
import { DEMO_USER_LOCATION, PLACES } from '@/data/places'
import { HAZARD_META } from '@/data/hazards'
import { formatDistance } from '@/lib/geo'
import { fetchFootRoute } from '@/lib/route'
import { describeWeather, planWalk, walkAdvice } from '@/lib/walk'
import { useActivePet, useMapStore } from '@/store/map-store'
import { useWeather } from './use-weather'

const DURATIONS = [20, 40, 60] as const

/** «Прогулка на N минут»: круг через площадки с учётом погоды, породы и отметок об опасности */
export function WalkCard() {
  const pet = useActivePet()
  const hazards = useMapStore((s) => s.hazards)
  const walk = useMapStore((s) => s.walk)
  const setWalk = useMapStore((s) => s.setWalk)
  const select = useMapStore((s) => s.select)
  const pushToast = useMapStore((s) => s.pushToast)
  const weather = useWeather()
  const advice = weather ? walkAdvice(weather, pet, new Date().getMonth() + 1) : null
  const [minutes, setMinutes] = useState<(typeof DURATIONS)[number]>(40)
  const [loading, setLoading] = useState(false)

  // Кошкам прогулки по району не нужны — блок не показываем
  if (pet.kind !== 'dog') return null

  const build = async () => {
    const plan = planWalk(PLACES, pet, DEMO_USER_LOCATION, minutes, hazards)
    if (!plan) {
      pushToast({
        tone: 'info',
        title: 'Подходящих площадок рядом нет',
        description: 'Попробуйте другое время прогулки',
      })
      return
    }
    setLoading(true)
    const route = await fetchFootRoute([DEMO_USER_LOCATION, ...plan.stops, DEMO_USER_LOCATION])
    setLoading(false)
    setWalk({ plan, route })
  }

  const yandexUrl = walk
    ? `https://yandex.ru/maps/?rtt=pd&rtext=${[
        DEMO_USER_LOCATION,
        ...walk.plan.stops,
        DEMO_USER_LOCATION,
      ]
        .map((p) => `${p.lat},${p.lon}`)
        .join('~')}`
    : ''

  return (
    <section aria-labelledby="walk-title" className="rounded-lg p-4 ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <h2 id="walk-title" className="flex items-center gap-1.5 text-[15px] font-semibold">
          <Footprints size={16} strokeWidth={1.9} className="text-brand-text" aria-hidden />
          Прогулка с {pet.nameInstrumental}
        </h2>
        {weather && (
          <span
            className="nums flex items-center gap-1 text-[13px] text-ink-2"
            title={weather.isDemo ? 'Демо-погода: сервис недоступен' : undefined}
          >
            <CloudSun size={15} strokeWidth={1.75} aria-hidden />
            {weather.temperature > 0 ? '+' : ''}
            {weather.temperature}° · {describeWeather(weather.code)}
            {weather.isDemo && <span className="text-ink-3"> · демо</span>}
          </span>
        )}
      </div>
      {advice && (
        <p
          className={`mt-1.5 text-[13px] leading-snug ${advice.tone === 'ok' ? 'text-ink-2' : 'text-amber-text'}`}
        >
          {advice.text}
          {advice.maxMinutes < 60 && ` · лучше до ${advice.maxMinutes} мин`}
        </p>
      )}

      {walk ? (
        <div className="mt-3">
          <p className="nums text-[17px] font-semibold">
            {formatDistance(walk.plan.distanceM)} · {walk.plan.minutes} мин
          </p>
          <ol className="mt-2 flex flex-col gap-1">
            {walk.plan.stops.map((stop, index) => (
              <li key={stop.id}>
                <button
                  type="button"
                  onClick={() => select(stop.id)}
                  className="flex items-center gap-2 text-left text-[14px] hover:underline"
                >
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#5e9a12] text-[11px] font-bold text-white">
                    {index + 1}
                  </span>
                  {stop.name}
                </button>
              </li>
            ))}
          </ol>
          {walk.plan.avoided.length > 0 && (
            <p className="mt-2 flex gap-1.5 text-[12px] leading-snug text-sos-text">
              <ShieldAlert size={14} strokeWidth={1.9} className="mt-px shrink-0" aria-hidden />
              Обошли:{' '}
              {walk.plan.avoided
                .map((a) => `${a.place.name} (${HAZARD_META[a.hazard.kind].label.toLowerCase()})`)
                .join(', ')}
            </p>
          )}
          {!walk.route.byStreets && (
            <p className="mt-1.5 text-[12px] text-ink-3">
              Схема по прямой: сервис маршрутов недоступен
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <a
              href={yandexUrl}
              target="_blank"
              rel="noreferrer"
              className="press inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-semibold text-on-primary"
            >
              <Navigation size={16} strokeWidth={1.9} aria-hidden />
              Идти по маршруту
            </a>
            <button
              type="button"
              onClick={() => setWalk(null)}
              aria-label="Сбросить прогулку"
              className="press grid size-10 place-items-center rounded-full bg-surface-2 text-ink-2"
            >
              <X size={17} strokeWidth={1.9} aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <div
            role="radiogroup"
            aria-label="Длительность прогулки"
            className="flex flex-1 rounded-full bg-surface-2 p-1"
          >
            {DURATIONS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={minutes === value}
                onClick={() => setMinutes(value)}
                className={`nums h-8 flex-1 rounded-full text-[13px] font-semibold transition-colors ${
                  minutes === value ? 'bg-surface text-ink shadow-1' : 'text-ink-2'
                }`}
              >
                {value} мин
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={build}
            disabled={loading}
            className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[14px] font-semibold text-on-primary disabled:opacity-70"
          >
            {loading && <Loader2 size={15} className="animate-spin" aria-hidden />}
            Круг
          </button>
        </div>
      )}
    </section>
  )
}
