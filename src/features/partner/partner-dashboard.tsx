import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Logo } from '@/components/ui/logo'
import { DEMO_USER_LOCATION, PETS, PLACES } from '@/data/places'
import { PlaceCard } from '@/features/places/place-card'
import { petFit } from '@/lib/filters'
import { distanceMeters } from '@/lib/geo'
import { useMoscowMinutes } from '@/lib/use-moscow-minutes'
import { useMapStore } from '@/store/map-store'
import { NOT_FOR_SALE, plansFor } from './partner-plans'
import { partnerStats } from './partner-stats'

const PARTNERS = PLACES.filter((p) => p.partner)
const nf = new Intl.NumberFormat('ru-RU')
const df = new Intl.DateTimeFormat('ru-RU', { day: 'numeric' })

/** Кабинет партнёра: как клиника видит отдачу от карты и управляет предложением */
export function PartnerDashboard() {
  const setView = useMapStore((s) => s.setView)
  const pushToast = useMapStore((s) => s.pushToast)
  const minutes = useMoscowMinutes()
  const [placeId, setPlaceId] = useState(PARTNERS[0]?.id ?? '')
  const place = PARTNERS.find((p) => p.id === placeId) ?? PARTNERS[0]
  const [title, setTitle] = useState(place?.partner?.title ?? '')
  const [code, setCode] = useState(place?.partner?.promoCode ?? '')
  // Пусто — значит «тариф по умолчанию для этого типа заведения»
  const [plan, setPlan] = useState<string>('')
  if (!place?.partner) return null

  const stats = partnerStats(place.id)
  const t = stats.totals
  // Тарифы зависят от типа заведения: у клиники свои, у грумера свои.
  // У партнёра с оффером по умолчанию платный тариф: оффер и промокод входят именно в него
  const plans = plansFor(place.category)
  const defaultPlan = plans[1]?.id ?? 'base'
  const activePlan = plans.some((p) => p.id === plan) ? plan : defaultPlan
  const maxViews = Math.max(...stats.days.map((d) => d.views))
  const pet = PETS[0]
  const preview = {
    ...place,
    partner: { ...place.partner, title: title || place.partner.title, promoCode: code },
  }

  const switchPlace = (id: string) => {
    const next = PARTNERS.find((p) => p.id === id)
    setPlaceId(id)
    setTitle(next?.partner?.title ?? '')
    setCode(next?.partner?.promoCode ?? '')
  }

  const funnel = [
    ['Увидели на карте', t.views],
    ['Открыли карточку', t.opens],
    ['Маршрут, звонок или промокод', t.routes + t.calls + t.promo],
    ['Записались', t.bookings],
  ] as const

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-4 py-3 lg:px-6">
          <button
            type="button"
            onClick={() => setView('map')}
            className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-2 pr-4 pl-3 text-[14px] font-semibold"
          >
            <ArrowLeft size={16} strokeWidth={1.9} aria-hidden />
            Карта
          </button>
          <Logo compact />
          <span className="hidden text-[15px] font-semibold sm:inline">Кабинет партнёра</span>
          <select
            value={place.id}
            onChange={(e) => switchPlace(e.target.value)}
            aria-label="Заведение"
            className="ml-auto h-10 max-w-[220px] truncate rounded-full bg-surface px-4 text-[14px] font-medium ring-1 ring-line outline-none"
          >
            {PARTNERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1120px] gap-4 px-4 py-5 lg:grid-cols-[1fr_380px] lg:px-6">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{place.name}</h1>
            <span className="text-[13px] text-ink-3">14 дней · демо-данные</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Kpi label="Показы на карте" value={t.views} delta={stats.deltas.views} />
            <Kpi label="Открыли карточку" value={t.opens} delta={stats.deltas.opens} />
            <Kpi label="Записались" value={t.bookings} delta={stats.deltas.bookings} accent />
            <Kpi label="Построили маршрут" value={t.routes} />
            <Kpi label="Звонки" value={t.calls} />
            <Kpi label="Скопировали промокод" value={t.promo} />
          </div>

          <Card title="Показы по дням">
            <div
              className="flex h-40 items-end gap-1.5"
              role="img"
              aria-label="Показы за 14 дней растут"
            >
              {stats.days.map((d) => (
                <div
                  key={d.date.toISOString()}
                  className="flex h-full flex-1 flex-col justify-end gap-1"
                >
                  <div
                    className="rounded-t-[5px] bg-brand/80"
                    style={{ height: `${(d.views / maxViews) * 100}%` }}
                    title={`${nf.format(d.views)} показов`}
                  />
                  <span className="nums text-center text-[10px] text-ink-3">
                    {df.format(d.date)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Воронка">
            <div className="flex flex-col gap-2.5">
              {funnel.map(([label, value], i) => (
                <div key={label}>
                  <div className="nums flex justify-between text-[13px]">
                    <span className="text-ink-2">{label}</span>
                    <span className="font-semibold">
                      {nf.format(value)}
                      {i > 0 && (
                        <span className="ml-1.5 font-normal text-ink-3">
                          {((value / (funnel[i - 1]?.[1] ?? 1)) * 100).toFixed(1).replace('.', ',')}
                          &nbsp;%
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand-text)]"
                      style={{ width: `${Math.max(2, (value / t.views) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Предложение для пользователей PetsPlace">
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
              Текст оффера
              <input
                value={title}
                maxLength={60}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 rounded-md bg-surface-2 px-3 text-[15px] font-normal text-ink outline-none focus:ring-2 focus:ring-brand/70"
              />
            </label>
            <label className="mt-3 flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
              Промокод
              <input
                value={code}
                maxLength={16}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-ZА-Я0-9]/g, ''))}
                className="h-11 rounded-md bg-surface-2 px-3 font-mono text-[15px] tracking-[0.1em] text-ink outline-none focus:ring-2 focus:ring-brand/70"
              />
            </label>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
              Так увидят на карте
            </p>
            <ul className="pointer-events-none -mx-3 mt-1" aria-hidden>
              {pet && (
                <PlaceCard
                  result={{
                    place: preview,
                    distance: distanceMeters(DEMO_USER_LOCATION, preview),
                    fit: petFit(preview, pet),
                    isOpen: true,
                  }}
                  minutes={minutes}
                />
              )}
            </ul>
            <button
              type="button"
              disabled={!title.trim() || code.length < 4}
              onClick={() =>
                pushToast({
                  tone: 'success',
                  title: 'Отправлено на модерацию',
                  description: 'Обычно проверяем за 1 рабочий день',
                })
              }
              className="press mt-3 h-11 w-full rounded-full bg-primary text-[15px] font-semibold text-on-primary disabled:opacity-50"
            >
              Отправить на модерацию
            </button>
          </Card>

          <Card title="Продвижение">
            <div className="flex flex-col gap-2">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePlan === p.id}
                  onClick={() => setPlan(p.id)}
                  className={`press rounded-md p-3 text-left ring-1 transition-colors ${
                    activePlan === p.id
                      ? 'bg-brand-tint ring-brand/60'
                      : 'ring-line hover:bg-surface-2'
                  }`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                      {activePlan === p.id && (
                        <Check
                          size={15}
                          strokeWidth={2.2}
                          className="text-brand-text"
                          aria-hidden
                        />
                      )}
                      {p.title}
                    </span>
                    <span className="nums text-[13px] font-semibold text-ink-2">{p.price}</span>
                  </span>
                  <span className="mt-1 block text-[12px] text-ink-3">{p.perks.join(' · ')}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                pushToast({
                  tone: 'success',
                  title: 'Заявка у менеджера PetsPlace',
                  description: 'Свяжемся в течение дня',
                })
              }
              className="press mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-ink text-[15px] font-semibold text-surface"
            >
              Подключить
              <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden />
            </button>
            <p className="mt-2 text-[12px] leading-snug text-ink-2">{NOT_FOR_SALE}</p>
            <p className="mt-1 text-[11px] text-ink-3">Цены условные, для обсуждения</p>
          </Card>
        </div>
      </main>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-surface p-4 shadow-1 ring-1 ring-line lg:p-5">
      <h2 className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Kpi({
  label,
  value,
  delta,
  accent,
}: {
  label: string
  value: number
  delta?: number
  accent?: boolean
}) {
  return (
    <div className={`rounded-lg p-4 ring-1 ring-line ${accent ? 'bg-brand-tint' : 'bg-surface'}`}>
      <p className="text-[12px] text-ink-2">{label}</p>
      <p className="nums mt-1 text-[26px] leading-none font-semibold tracking-[-0.02em]">
        {nf.format(value)}
      </p>
      {delta !== undefined && (
        <p className="nums mt-1.5 text-[12px] font-semibold text-brand-text">
          +{delta}&nbsp;% к прошлым 14 дням
        </p>
      )}
    </div>
  )
}
