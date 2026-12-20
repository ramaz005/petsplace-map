import {
  BadgeCheck,
  CalendarCheck,
  Camera,
  CircleDashed,
  CirclePause,
  Database,
  Globe,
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
  Share2,
  ShieldCheck,
  Star,
  Syringe,
  TriangleAlert,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { DogIcon } from '@/components/icons/pp-icons'
import { Badge } from '@/components/ui/badge'
import { OSM_DATA_DATE } from '@/data/osm-places'
import type { Place } from '@/data/types'
import { HAZARD_META } from '@/data/hazards'
import { adLabel } from '@/lib/ad-label'
import { isVerified, LEVEL_LABEL, placeLevel, placeStatus } from '@/lib/level'
import { hasService, petFit, VACCINATION_SERVICE } from '@/lib/filters'
import { formatHoursAgo, hazardsNear } from '@/lib/hazards'
import { searchOrigin } from '@/lib/districts'
import { distanceMeters, formatDistance, formatTravel } from '@/lib/geo'
import { phoneHref, yandexRouteUrl } from '@/lib/links'
import { DAYS, DOGS, plural, REVIEWS } from '@/lib/plural'
import { formatHours, openStatus } from '@/lib/time'
import { useActivePet, useMapStore } from '@/store/map-store'
import { ACCESS_LABEL, CATEGORY_META, PETS_LABEL, SUBTYPE_LABEL } from './place-meta'

interface PlaceDetailsProps {
  place: Place
  minutes: number
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
/** «28 окт» для подписи уровня */
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
    .format(new Date(iso))
    .replace('.', '')

const LEVEL_ICON = [CircleDashed, Globe, Phone, Camera] as const

/** Подпись уровня проверки с датой: та же плотность цвета, что у пина на карте */
function LevelChip({ place }: { place: Place }) {
  const level = placeLevel(place)
  const Icon = LEVEL_ICON[level]
  return (
    <span className="level-chip" data-level={level}>
      <Icon size={13} strokeWidth={2} aria-hidden />
      {LEVEL_LABEL[level].full}
      {place.verifiedAt && level > 0 && ` · ${shortDate(place.verifiedAt)}`}
    </span>
  )
}

export function PlaceDetails({ place, minutes }: PlaceDetailsProps) {
  const select = useMapStore((s) => s.select)
  const mode = useMapStore((s) => s.mode)
  const isFavorite = useMapStore((s) => s.favorites.includes(place.id))
  const toggleFavorite = useMapStore((s) => s.toggleFavorite)
  const pushToast = useMapStore((s) => s.pushToast)
  const pet = useActivePet()

  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  const district = useMapStore((s) => s.filters.district)
  const selectedDistrict = mode === 'urgent' ? '' : district
  const distance = distanceMeters(searchOrigin(selectedDistrict), place)
  const status = openStatus(place.hours, minutes)
  const fit = petFit(place, pet)
  // Срочный режим: в карточке только адрес, часы и телефон
  const isUrgent = mode === 'urgent'
  // В подборе к прививке человек выбирает клинику по делу, акции ему здесь не показываем
  const hideOffers = isUrgent || mode === 'vaccine'
  const isDemo = place.source === 'demo'

  const share = async () => {
    const text = `${place.name}, ${place.address} — на карте PetsPlace`
    try {
      await navigator.clipboard.writeText(text)
      pushToast({ tone: 'success', title: 'Ссылка на место скопирована' })
    } catch {
      pushToast({ tone: 'info', title: 'Не удалось скопировать', description: text })
    }
  }

  return (
    <article className="animate-rise" aria-labelledby="place-title">
      <button
        type="button"
        onClick={() => select(null)}
        className="press -ml-2 inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
      >
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
        {mode === 'vaccine' ? 'К подбору клиник' : 'Все места'}
      </button>

      <header className="mt-3">
        <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
          <span
            className="grid size-7 place-items-center rounded-[9px]"
            style={{ background: meta.tint, color: meta.color }}
          >
            <Icon size={16} duotone strokeWidth={1.9} />
          </span>
          {SUBTYPE_LABEL[place.subtype]}
          {place.partner ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-partner-tint px-2.5 py-1 text-[12px] font-semibold text-partner-text">
              <Star size={12} fill="currentColor" strokeWidth={0} aria-hidden />
              {isDemo ? 'Пример партнёра' : 'Партнёр PetsPlace'}
            </span>
          ) : (
            isDemo && (
              <span className="ml-auto rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink-2">
                Пример карточки
              </span>
            )
          )}
        </p>
        <h2
          id="place-title"
          className="mt-3 text-[26px] leading-[1.12] font-semibold tracking-[-0.02em] text-balance"
        >
          {place.name}
        </h2>
        <p className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <LevelChip place={place} />
          {placeStatus(place) === 'checking' && (
            <span className="level-chip bg-amber-tint text-amber-text">
              <CircleAlert size={13} strokeWidth={2} aria-hidden />
              Уточняем, работает ли место
            </span>
          )}
          {placeStatus(place) === 'paused' && (
            <span className="level-chip bg-surface-2 text-ink-2">
              <CirclePause size={13} strokeWidth={2} aria-hidden />
              Временно не работает
            </span>
          )}
        </p>
        <p className="nums mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ink-2">
          {place.rating && (
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <Star
                size={14}
                className="text-[oklch(78%_0.16_80)]"
                fill="currentColor"
                strokeWidth={0}
                aria-hidden
              />
              {place.rating.toFixed(1).replace('.', ',')}
            </span>
          )}
          {place.reviews && (
            <span>
              {place.reviews} {plural(place.reviews, REVIEWS)}
            </span>
          )}
          {place.rating && (
            <span aria-hidden className="text-line">
              •
            </span>
          )}
          <span
            className={
              placeStatus(place) === 'paused'
                ? 'text-ink-3'
                : status.isOpen || place.event
                  ? 'font-medium text-brand-text'
                  : status.known
                    ? ''
                    : 'text-ink-3'
            }
          >
            {place.event?.dateLabel ??
              (placeStatus(place) === 'paused' ? 'Временно не работает' : status.label)}
          </span>
        </p>
      </header>

      {/* Ряд действий: главное — маршрут, остальное — круглые кнопки с подписью */}
      <div className={`mt-5 grid gap-2 ${place.phone ? 'grid-cols-4' : 'grid-cols-3'}`}>
        <a
          href={yandexRouteUrl(place)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Маршрут, ${formatTravel(distance)}`}
          className="press flex h-[68px] flex-col items-center justify-center gap-1 rounded-md bg-primary text-on-primary hover:bg-primary-hover"
        >
          <Navigation size={19} strokeWidth={1.9} aria-hidden />
          <span className="nums text-[12px] font-semibold">{formatTravel(distance)}</span>
        </a>
        {place.phone && (
          <ActionTile href={phoneHref(place.phone)} label="Позвонить">
            <Phone size={19} strokeWidth={1.75} aria-hidden />
          </ActionTile>
        )}
        <ActionTile
          label={isFavorite ? 'Сохранено' : 'Сохранить'}
          pressed={isFavorite}
          onClick={() => {
            toggleFavorite(place.id)
            if (!isFavorite) pushToast({ tone: 'success', title: 'Сохранили в избранное' })
          }}
        >
          <Heart
            size={19}
            strokeWidth={1.75}
            className={isFavorite ? 'text-sos' : ''}
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden
          />
        </ActionTile>
        <ActionTile label="Поделиться" onClick={share}>
          <Share2 size={19} strokeWidth={1.75} aria-hidden />
        </ActionTile>
      </div>

      <dl className="mt-5 divide-y divide-line/70 text-[14px]">
        <InfoRow icon={<MapPin size={17} strokeWidth={1.75} aria-hidden />} label="Адрес">
          {place.address}
          <span className="nums block text-ink-3">
            {place.district ? `${place.district} · ` : ''}
            {formatDistance(distance)} {selectedDistrict ? 'от точки района' : 'от стартовой точки'}
          </span>
        </InfoRow>
        <InfoRow icon={<Clock size={17} strokeWidth={1.75} aria-hidden />} label="Часы работы">
          {place.event
            ? formatHours(place.hours).replace('Ежедневно ', '')
            : formatHours(place.hours)}
          {place.phone && <span className="nums block text-ink-3">{place.phone}</span>}
        </InfoRow>
        {place.website && (
          <InfoRow icon={<Globe size={17} strokeWidth={1.75} aria-hidden />} label="Сайт">
            <a
              href={place.website}
              target="_blank"
              rel="noreferrer"
              className="break-all text-brand-text underline decoration-brand-text/30 underline-offset-[3px] hover:decoration-current"
            >
              {place.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
            </a>
          </InfoRow>
        )}
        <SourceRow place={place} />
      </dl>

      <div className="mt-4 flex flex-col gap-3">
        {isUrgent && <UrgentNote verified={isVerified(place)} />}
        <NearbyHazard place={place} />
        <PetFitBlock place={place} fits={fit.fits} reason={fit.reason} />
        {place.event && <EventBlock place={place} />}
        {place.partner && !hideOffers && <PartnerTicket place={place} />}
        {place.category === 'clinic' && <ClinicBlock place={place} showVaccineHint={!isUrgent} />}
        {place.category === 'park' && <ParkBlock place={place} />}
      </div>

      <button
        type="button"
        onClick={() =>
          pushToast({
            tone: 'info',
            title: 'Спасибо, проверим за 2 рабочих дня',
            description: 'Ответ придёт на почту из профиля',
          })
        }
        className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-ink-3 transition-colors hover:text-ink"
      >
        <Flag size={14} strokeWidth={1.75} aria-hidden />
        Сообщить об ошибке
      </button>
    </article>
  )
}

interface ActionTileProps {
  label: string
  href?: string
  pressed?: boolean
  onClick?: () => void
  children: ReactNode
}

/** Откуда данные: проверенные PetsPlace, OpenStreetMap или пример карточки */
function SourceRow({ place }: { place: Place }) {
  if (place.source !== 'demo' && place.verifiedAt) {
    return (
      <InfoRow icon={<BadgeCheck size={17} strokeWidth={1.75} aria-hidden />} label="Проверка">
        {LEVEL_LABEL[placeLevel(place)].full} {dateFormatter.format(new Date(place.verifiedAt))}
      </InfoRow>
    )
  }
  if (place.source === 'demo') {
    return (
      <InfoRow icon={<Database size={17} strokeWidth={1.75} aria-hidden />} label="Источник">
        Пример заполненной карточки
        <span className="block text-ink-3">
          Место и предложение вымышлены: так будет выглядеть карточка после проверки
        </span>
      </InfoRow>
    )
  }
  return (
    <InfoRow icon={<Database size={17} strokeWidth={1.75} aria-hidden />} label="Источник">
      OpenStreetMap, данные на {dateFormatter.format(new Date(OSM_DATA_DATE))}
      <span className="block text-ink-3">Часы и условия для питомцев уточняйте по телефону</span>
    </InfoRow>
  )
}

/** Плашка срочного режима. Непроверенный круглосуточный режим — повод позвонить до выезда */
function UrgentNote({ verified }: { verified: boolean }) {
  return (
    <p className="flex items-start gap-2.5 rounded-lg bg-sos-tint p-3.5 text-[14px] leading-snug">
      <ShieldCheck size={18} strokeWidth={1.9} className="shrink-0 text-sos-text" aria-hidden />
      <span>
        <b className="font-semibold text-sos-text">Срочная помощь</b>
        <span className="block text-[13px] text-ink-2">
          {verified
            ? 'Адрес, часы и телефон. Позвоните по дороге, чтобы клинику предупредили.'
            : 'Круглосуточный режим — из открытых данных, мы его ещё не проверили. Позвоните перед выездом.'}
        </span>
      </span>
    </p>
  )
}

/** Предупреждение в карточке места, если рядом есть отметка об опасности */
function NearbyHazard({ place }: { place: Place }) {
  const hazards = useMapStore((s) => s.hazards)
  const selectHazard = useMapStore((s) => s.selectHazard)
  const near = hazardsNear(place, hazards, 100)[0]
  if (!near) return null
  return (
    <button
      type="button"
      onClick={() => selectHazard(near.hazard.id)}
      className="press flex items-center gap-2.5 rounded-lg bg-sos-tint p-3.5 text-left text-[14px]"
    >
      <TriangleAlert size={18} strokeWidth={1.9} className="shrink-0 text-sos-text" aria-hidden />
      <span>
        <b className="font-semibold text-sos-text">
          В {formatDistance(near.distance)}: {HAZARD_META[near.hazard.kind].label.toLowerCase()}
        </b>
        <span className="block text-[12px] text-ink-2">
          {near.hazard.demo && 'Пример · '}
          {formatHoursAgo(near.hazard.hoursAgo)} · подтвердили {near.hazard.confirmations}
        </span>
      </span>
    </button>
  )
}

function ActionTile({ label, href, pressed, onClick, children }: ActionTileProps) {
  const className =
    'press flex h-[68px] flex-col items-center justify-center gap-1 rounded-md bg-surface-2 text-ink hover:bg-line/60'
  const content = (
    <>
      {children}
      <span className="text-[12px] font-medium text-ink-2">{label}</span>
    </>
  )
  if (href) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} className={className}>
      {content}
    </button>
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
    <div className="flex gap-3 py-3">
      <dt className="mt-0.5 shrink-0 text-ink-3">
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 flex-1 leading-snug">{children}</dd>
    </div>
  )
}

function PetFitBlock({ place, fits, reason }: { place: Place; fits: boolean; reason?: string }) {
  const pet = useActivePet()
  // Ветклиникам и зоомагазинам без правил блок «можно ли с питомцем» не нужен
  if (!place.petRules && !place.park) return null
  return (
    <section
      className={`rounded-lg p-4 ${fits ? 'bg-brand-tint' : 'bg-sos-tint'}`}
      aria-label={`Подходит ли ${pet.nameDative}`}
    >
      <p className="flex items-center gap-2.5 text-[15px] font-semibold">
        <span
          className={`grid size-7 shrink-0 place-items-center rounded-full ${
            fits ? 'bg-primary text-on-primary' : 'bg-sos text-white'
          }`}
        >
          {fits ? (
            <Check size={15} strokeWidth={2.4} aria-hidden />
          ) : (
            <CircleAlert size={15} strokeWidth={2.2} aria-hidden />
          )}
        </span>
        <span className={fits ? 'text-brand-text' : 'text-sos-text'}>
          {fits ? `Подходит ${pet.nameDative}` : `Не подходит ${pet.nameDative}`}
        </span>
      </p>
      {!fits && reason && <p className="mt-1.5 pl-[38px] text-[13px] text-sos-text">{reason}</p>}
      {place.petRules && (
        <div className="mt-3 flex flex-wrap gap-1.5 pl-[38px]">
          <Badge>{PETS_LABEL[place.petRules.pets]}</Badge>
          <Badge>{ACCESS_LABEL[place.petRules.access]}</Badge>
          {place.petRules.maxWeightKg && <Badge>До {place.petRules.maxWeightKg}&nbsp;кг</Badge>}
          {place.petRules.waterBowl && <Badge>Миска воды</Badge>}
        </div>
      )}
    </section>
  )
}

function ClinicBlock({ place, showVaccineHint }: { place: Place; showVaccineHint: boolean }) {
  const pet = useActivePet()
  const mode = useMapStore((s) => s.mode)
  const doesVaccination = hasService(place, VACCINATION_SERVICE)
  const servicesUnknown = !place.services?.length
  return (
    <section className="flex flex-col gap-3">
      {servicesUnknown && mode === 'vaccine' && (
        <p className="flex items-start gap-3 rounded-lg bg-surface-2 p-4 text-[14px] leading-snug">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-ink-2 ring-1 ring-line">
            <Syringe size={15} strokeWidth={1.9} aria-hidden />
          </span>
          <span>
            <b className="font-semibold">Уточните вакцину по телефону</b>
            <span className="mt-0.5 block text-ink-2">
              {pet.nextVaccine.title} для {pet.nameGenitive}: список услуг этой клиники пока не
              заполнен.
            </span>
          </span>
        </p>
      )}
      {doesVaccination && showVaccineHint && (
        <p className="flex items-start gap-3 rounded-lg bg-brand-tint p-4 text-[14px] leading-snug">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
            <Syringe size={15} strokeWidth={1.9} aria-hidden />
          </span>
          <span>
            <b className="font-semibold text-brand-text">
              Здесь можно сделать прививку {pet.nameDative}
            </b>
            <span className="mt-0.5 block text-ink-2">
              {pet.nextVaccine.title} — через {pet.nextVaccine.inDays}&nbsp;
              {plural(pet.nextVaccine.inDays, DAYS)}. Запись сразу попадёт в календарь PetsPlace.
            </span>
          </span>
        </p>
      )}
      {!servicesUnknown && (
        <div>
          <h3 className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
            Услуги
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {place.services?.map((service) => (
              <Badge key={service}>{service}</Badge>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/** Оффер партнёра в виде купона: перфорация отделяет предложение от промокода */
function PartnerTicket({ place }: { place: Place }) {
  const pushToast = useMapStore((s) => s.pushToast)
  const [copied, setCopied] = useState(false)
  if (!place.partner) return null
  const { title, promoCode, bookingUrl } = place.partner
  const marking = adLabel(place)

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
    <section className="relative overflow-hidden rounded-lg bg-partner-tint">
      <div className="p-4 pb-3.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-partner-text uppercase">
          <Star size={11} fill="currentColor" strokeWidth={0} aria-hidden />
          Предложение партнёра
        </p>
        <p className="mt-1.5 text-[18px] leading-snug font-semibold text-balance">{title}</p>
      </div>
      {/* Перфорация с вырезами по краям */}
      <div className="relative h-0 border-t border-dashed border-partner/35" aria-hidden>
        <span className="absolute -top-2 -left-2 size-4 rounded-full bg-surface" />
        <span className="absolute -top-2 -right-2 size-4 rounded-full bg-surface" />
      </div>
      <div className="flex gap-2 p-4 pt-3.5">
        <button
          type="button"
          onClick={copyCode}
          className="press inline-flex h-11 flex-1 items-center justify-between gap-2 rounded-md bg-surface px-3.5 font-mono text-[15px] font-semibold tracking-[0.12em] ring-1 ring-partner/25"
          aria-label={`Скопировать промокод ${promoCode}`}
        >
          {promoCode}
          {copied ? (
            <Check size={17} strokeWidth={2} className="text-brand-text" aria-hidden />
          ) : (
            <Copy size={16} strokeWidth={1.75} className="text-ink-3" aria-hidden />
          )}
        </button>
        <a
          href={bookingUrl}
          target="_blank"
          rel="noreferrer"
          className="press inline-flex h-11 items-center gap-2 rounded-md bg-ink px-4 text-[14px] font-semibold text-surface"
        >
          <CalendarCheck size={17} strokeWidth={1.75} aria-hidden />
          {place.category === 'clinic' ? 'Записаться' : 'Подробнее'}
        </a>
      </div>
      {marking && <p className="-mt-1 px-4 pb-3 text-[11px] text-ink-3">{marking}</p>}
    </section>
  )
}

/** Сколько собак показывать кружками до «+N» */
const AVATARS_SHOWN = 4
const AVATAR_TONES = [
  'oklch(90% 0.05 80)',
  'oklch(90% 0.04 140)',
  'oklch(90% 0.04 250)',
  'oklch(90% 0.04 30)',
]

const ZONE_LABEL: Record<NonNullable<NonNullable<Place['park']>['zone']>, string> = {
  all: 'Для собак любого размера',
  small: 'Для мелких пород',
  large: 'Для крупных собак',
  split: 'Зоны для мелких и крупных',
}

function EventBlock({ place }: { place: Place }) {
  if (!place.event) return null
  const { program, registrationUrl } = place.event
  return (
    <section className="rounded-lg p-4 ring-1 ring-line">
      <h3 className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
        Программа
      </h3>
      <ul className="mt-2 flex flex-col gap-1.5 text-[14px] leading-snug">
        {program.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[var(--color-cat-event)]" />
            {item}
          </li>
        ))}
      </ul>
      <a
        href={registrationUrl}
        target="_blank"
        rel="noreferrer"
        className="press mt-3.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ink text-[15px] font-semibold text-surface"
      >
        <CalendarCheck size={17} strokeWidth={1.75} aria-hidden />
        Зарегистрироваться
      </a>
    </section>
  )
}

function ParkBlock({ place }: { place: Place }) {
  const pet = useActivePet()
  const checkedIn = useMapStore((s) => s.checkins.includes(place.id))
  const toggleCheckin = useMapStore((s) => s.toggleCheckin)
  const pushToast = useMapStore((s) => s.pushToast)
  const park = place.park ?? {}
  const dogsNow = (park.dogsNow ?? 0) + (checkedIn ? 1 : 0)
  const shown = Math.min(dogsNow, AVATARS_SHOWN)
  const condition = (value: boolean | undefined, yes: string, no: string) =>
    value === undefined ? 'Нет сведений' : value ? yes : no
  const rows = [
    ['Ограждение', condition(park.fenced, 'Огорожена', 'Без ограждения')],
    ['Поводок', condition(park.offLeash, 'Можно без поводка', 'Только на поводке')],
    ['Освещение', condition(park.lit, 'Есть', 'Нет')],
  ]
  const badges = [park.agility && 'Снаряды аджилити', park.zone && ZONE_LABEL[park.zone]].filter(
    (badge): badge is string => Boolean(badge),
  )

  return (
    <section className="rounded-lg bg-amber-tint p-4">
      <div className="flex items-center gap-3">
        <span className="flex -space-x-2" aria-hidden>
          {dogsNow === 0 && (
            <span className="grid size-8 place-items-center rounded-full bg-surface text-amber-text ring-2 ring-amber-tint">
              <DogIcon size={17} strokeWidth={1.75} />
            </span>
          )}
          {Array.from({ length: shown }, (_, index) => (
            <span
              key={index}
              className="grid size-8 place-items-center rounded-full text-[oklch(35%_0.03_80)] ring-2 ring-amber-tint"
              style={{ background: AVATAR_TONES[index % AVATAR_TONES.length] }}
            >
              <DogIcon size={17} strokeWidth={1.75} />
            </span>
          ))}
          {dogsNow > shown && (
            <span className="nums grid size-8 place-items-center rounded-full bg-surface text-[12px] font-semibold text-amber-text ring-2 ring-amber-tint">
              +{dogsNow - shown}
            </span>
          )}
        </span>
        <span className="leading-tight">
          <span className="nums block text-[15px] font-semibold text-amber-text">
            {dogsNow > 0 ? `Сейчас ${dogsNow} ${plural(dogsNow, DOGS)}` : 'Пока никто не отметился'}
          </span>
          <span className="block text-[12px] text-amber-text/75">
            {dogsNow > 0 ? 'по отметкам за последний час' : 'отметьтесь — соседи увидят компанию'}
          </span>
        </span>
      </div>
      <dl className="mt-3 divide-y divide-amber-text/15 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 py-1.5">
            <dt className="text-amber-text">{label}</dt>
            <dd className="text-right font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {badges.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {badges.map((badge) => (
            <Badge key={badge}>{badge}</Badge>
          ))}
        </div>
      )}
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
          className={`press mt-3.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md text-[15px] font-semibold ${
            checkedIn ? 'bg-surface text-ink ring-1 ring-line' : 'bg-ink text-surface'
          }`}
        >
          {checkedIn ? `${pet.name} уже здесь · Отменить` : `Я здесь с ${pet.nameInstrumental}`}
        </button>
      )}
    </section>
  )
}
