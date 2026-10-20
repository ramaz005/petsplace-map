import {
  BadgeCheck,
  CalendarCheck,
  Check,
  ChevronLeft,
  CircleAlert,
  Clock,
  Copy,
  Flag,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Star,
  Syringe,
  Users,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { Place } from '@/data/types'
import { petFit } from '@/lib/filters'
import { distanceMeters, formatDistance, walkingMinutes } from '@/lib/geo'
import { phoneHref, yandexRouteUrl } from '@/lib/links'
import { DAYS, DOGS, plural, REVIEWS } from '@/lib/plural'
import { formatHours, openStatus } from '@/lib/time'
import { useActivePet, useMapStore } from '@/store/map-store'
import { ACCESS_LABEL, CATEGORY_META, PETS_LABEL, SUBTYPE_LABEL } from './place-meta'

interface PlaceDetailsProps {
  place: Place
  minutes: number
}

const verifiedFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })

export function PlaceDetails({ place, minutes }: PlaceDetailsProps) {
  const pet = useActivePet()
  const select = useMapStore((s) => s.select)
  const mode = useMapStore((s) => s.mode)
  const isFavorite = useMapStore((s) => s.favorites.includes(place.id))
  const toggleFavorite = useMapStore((s) => s.toggleFavorite)
  const pushToast = useMapStore((s) => s.pushToast)

  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  const distance = distanceMeters(DEMO_USER_LOCATION, place)
  const status = openStatus(place.hours, minutes)
  const fit = petFit(place, pet)

  return (
    <article className="animate-sheet-in" aria-labelledby="place-title">
      <button
        type="button"
        onClick={() => select(null)}
        className="mb-3 inline-flex h-9 items-center gap-1 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-ink-soft hover:bg-paper"
      >
        <ChevronLeft size={18} aria-hidden />
        {mode === 'vaccine' ? 'К подбору клиник' : 'Все места'}
      </button>

      {/* Обложка: в проде здесь фото места, в демо — фирменная плашка категории */}
      <div
        className="relative grid h-32 place-items-center overflow-hidden rounded-3xl text-white"
        style={{
          background: `linear-gradient(135deg, color-mix(in oklab, ${meta.color} 78%, white) 0%, ${meta.color} 100%)`,
        }}
      >
        <span className="absolute -bottom-8 -left-6 size-32 rounded-full bg-white/10" aria-hidden />
        <span className="absolute -top-10 right-6 size-24 rounded-full bg-white/10" aria-hidden />
        <Icon size={46} strokeWidth={1.6} aria-hidden />
        {place.partner && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-partner-text">
            <Star size={12} fill="currentColor" aria-hidden />
            Партнёр PetsPlace
          </span>
        )}
      </div>

      <header className="mt-4">
        <h2
          id="place-title"
          className="font-display text-[24px] leading-tight font-semibold tracking-tight"
        >
          {place.name}
        </h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[14px] text-grey">
          <span>{SUBTYPE_LABEL[place.subtype]}</span>
          {place.rating && (
            <span className="inline-flex items-center gap-1 text-ink">
              <Star size={14} className="text-[#f2a40b]" fill="currentColor" aria-hidden />
              {place.rating.toFixed(1).replace('.', ',')}
              <span className="text-grey">
                · {place.reviews} {plural(place.reviews ?? 0, REVIEWS)}
              </span>
            </span>
          )}
        </p>
      </header>

      <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
        <a
          href={yandexRouteUrl(place)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand text-[15px] font-semibold text-white hover:bg-brand-strong"
        >
          <Navigation size={18} aria-hidden />
          Маршрут · {walkingMinutes(distance)} мин
        </a>
        {place.phone && (
          <a
            href={phoneHref(place.phone)}
            aria-label={`Позвонить: ${place.phone}`}
            className="grid size-12 place-items-center rounded-2xl border border-line text-ink hover:bg-paper"
          >
            <Phone size={19} aria-hidden />
          </a>
        )}
        <button
          type="button"
          onClick={() => {
            toggleFavorite(place.id)
            if (!isFavorite) pushToast({ tone: 'success', title: 'Сохранили в избранное' })
          }}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Убрать из избранного' : 'Сохранить в избранное'}
          className="grid size-12 place-items-center rounded-2xl border border-line hover:bg-paper"
        >
          <Heart
            size={19}
            className={isFavorite ? 'text-sos' : 'text-ink'}
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden
          />
        </button>
      </div>

      <dl className="mt-5 flex flex-col gap-3 text-[14px]">
        <InfoRow icon={<MapPin size={17} aria-hidden />} label="Адрес">
          {place.address} · {formatDistance(distance)} от вас
        </InfoRow>
        <InfoRow icon={<Clock size={17} aria-hidden />} label="Часы работы">
          <span className={status.isOpen ? 'font-medium text-brand-dark' : 'text-grey'}>
            {status.label}
          </span>
          {place.hours.kind === 'daily' && (
            <span className="block text-grey">{formatHours(place.hours)}</span>
          )}
        </InfoRow>
        <InfoRow icon={<BadgeCheck size={17} aria-hidden />} label="Проверка">
          Проверено PetsPlace {verifiedFormatter.format(new Date(place.verifiedAt))}
        </InfoRow>
      </dl>

      <PetFitBlock place={place} fits={fit.fits} reason={fit.reason} />
      {place.category === 'clinic' && <ClinicBlock place={place} />}
      {place.partner && <PartnerOfferBlock place={place} />}
      {place.park && <ParkBlock place={place} />}

      <button
        type="button"
        onClick={() =>
          pushToast({
            tone: 'info',
            title: 'Спасибо, проверим за 2 рабочих дня',
            description: 'Ответ придёт на почту из профиля',
          })
        }
        className="mt-6 inline-flex items-center gap-2 text-[14px] font-medium text-grey hover:text-ink"
      >
        <Flag size={15} aria-hidden />
        Сообщить об ошибке
      </button>
    </article>
  )
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-3">
      <dt className="mt-0.5 shrink-0 text-grey">
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  )
}

function PetFitBlock({ place, fits, reason }: { place: Place; fits: boolean; reason?: string }) {
  const pet = useActivePet()
  // Ветклиникам и зоомагазинам без правил блок «можно ли с питомцем» не нужен
  if (!place.petRules && !place.park) return null
  return (
    <section
      className={`mt-5 rounded-2xl p-4 ${fits ? 'bg-brand-tint' : 'bg-sos-tint'}`}
      aria-label={`Подходит ли ${pet.nameDative}`}
    >
      <p
        className={`flex items-center gap-2 text-[15px] font-semibold ${
          fits ? 'text-brand-dark' : 'text-[#b4262b]'
        }`}
      >
        {fits ? <Check size={18} aria-hidden /> : <CircleAlert size={18} aria-hidden />}
        {fits
          ? `Подходит ${pet.nameDative}`
          : `Не подходит ${pet.nameDative}: ${reason?.toLowerCase()}`}
      </p>
      {place.petRules && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>{PETS_LABEL[place.petRules.pets]}</Badge>
          <Badge>{ACCESS_LABEL[place.petRules.access]}</Badge>
          {place.petRules.maxWeightKg && <Badge>До {place.petRules.maxWeightKg} кг</Badge>}
          {place.petRules.waterBowl && <Badge>Миска воды</Badge>}
        </div>
      )}
    </section>
  )
}

function ClinicBlock({ place }: { place: Place }) {
  const pet = useActivePet()
  const doesVaccination = place.services?.includes('Вакцинация') ?? false
  return (
    <section className="mt-5">
      {doesVaccination && (
        <p className="mb-3 flex items-start gap-2.5 rounded-2xl bg-brand-tint p-4 text-[14px] text-brand-dark">
          <Syringe size={18} className="mt-px shrink-0" aria-hidden />
          <span>
            <b className="font-semibold">Здесь можно сделать прививку {pet.nameDative}.</b>{' '}
            {pet.nextVaccine.title} — через {pet.nextVaccine.inDays}{' '}
            {plural(pet.nextVaccine.inDays, DAYS)}, запись попадёт в календарь PetsPlace.
          </span>
        </p>
      )}
      <h3 className="text-[13px] font-semibold tracking-[0.06em] text-grey uppercase">Услуги</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {place.services?.map((service) => (
          <Badge key={service}>{service}</Badge>
        ))}
      </div>
    </section>
  )
}

function PartnerOfferBlock({ place }: { place: Place }) {
  const pushToast = useMapStore((s) => s.pushToast)
  const [copied, setCopied] = useState(false)
  if (!place.partner) return null
  const { title, promoCode, bookingUrl } = place.partner

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(promoCode)
      setCopied(true)
      pushToast({ tone: 'success', title: `Промокод ${promoCode} скопирован` })
    } catch {
      pushToast({
        tone: 'info',
        title: `Промокод: ${promoCode}`,
        description: 'Назовите его на кассе',
      })
    }
  }

  return (
    <section className="mt-5 rounded-2xl border border-partner/30 bg-partner-tint p-4">
      <p className="text-[12px] font-semibold tracking-[0.06em] text-partner-text uppercase">
        Для пользователей PetsPlace
      </p>
      <p className="mt-1 font-display text-[18px] leading-snug font-semibold">{title}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex h-11 flex-1 items-center justify-between gap-2 rounded-xl border border-dashed border-partner/60 bg-surface px-3 font-mono text-[15px] font-semibold tracking-wider"
          aria-label={`Скопировать промокод ${promoCode}`}
        >
          {promoCode}
          {copied ? (
            <Check size={17} className="text-brand-dark" aria-hidden />
          ) : (
            <Copy size={17} className="text-grey" aria-hidden />
          )}
        </button>
        <a
          href={bookingUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-white hover:bg-ink-soft"
        >
          <CalendarCheck size={17} aria-hidden />
          {place.category === 'clinic' ? 'Записаться' : 'Подробнее'}
        </a>
      </div>
    </section>
  )
}

function ParkBlock({ place }: { place: Place }) {
  const pet = useActivePet()
  const checkedIn = useMapStore((s) => s.checkins.includes(place.id))
  const toggleCheckin = useMapStore((s) => s.toggleCheckin)
  const pushToast = useMapStore((s) => s.pushToast)
  if (!place.park) return null
  const dogsNow = place.park.dogsNow + (checkedIn ? 1 : 0)

  return (
    <section className="mt-5 rounded-2xl bg-amber-tint p-4">
      <p className="flex items-center gap-2 text-[15px] font-semibold text-amber-text">
        <Users size={18} aria-hidden />
        Сейчас на площадке {dogsNow} {plural(dogsNow, DOGS)}
      </p>
      <p className="mt-1 text-[13px] text-amber-text/80">По отметкам владельцев за последний час</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone="neutral">{place.park.fenced ? 'Огорожена' : 'Без ограждения'}</Badge>
        <Badge tone="neutral">
          {place.park.offLeash ? 'Можно без поводка' : 'Только на поводке'}
        </Badge>
        {place.park.agility && <Badge tone="neutral">Снаряды аджилити</Badge>}
      </div>
      {pet.kind === 'dog' && (
        <button
          type="button"
          onClick={() => {
            toggleCheckin(place.id)
            if (!checkedIn) {
              pushToast({
                tone: 'success',
                title: `Отметили: ${pet.name} на площадке`,
                description: 'Другие владельцы увидят, что здесь есть компания для игр',
              })
            }
          }}
          aria-pressed={checkedIn}
          className={`mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold ${
            checkedIn
              ? 'bg-surface text-ink ring-1 ring-line'
              : 'bg-ink text-white hover:bg-ink-soft'
          }`}
        >
          {checkedIn ? `${pet.name} уже здесь · Отменить` : `Я здесь с ${pet.nameInstrumental}`}
        </button>
      )}
    </section>
  )
}
