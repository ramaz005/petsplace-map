import { CalendarDays, CircleAlert, Heart, Star, TicketPercent, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PlaceResult } from '@/lib/filters'
import { formatDistance, formatTravel, isWalkable } from '@/lib/geo'
import { DOGS, plural } from '@/lib/plural'
import { LEVEL_LABEL, placeLevel, placeStatus } from '@/lib/level'
import { openStatus } from '@/lib/time'
import { useActivePet, useMapStore } from '@/store/map-store'
import { ACCESS_LABEL, CATEGORY_META, SUBTYPE_LABEL } from './place-meta'

interface PlaceCardProps {
  result: PlaceResult
  minutes: number
}

/** Строка списка: одна главная мысль на место — оффер партнёра, предупреждение или «живые» данные */
export function PlaceCard({ result, minutes }: PlaceCardProps) {
  const { place, distance, fit } = result
  const pet = useActivePet()
  const select = useMapStore((s) => s.select)
  const hover = useMapStore((s) => s.hover)
  const hovered = useMapStore((s) => s.hoveredId === place.id)
  const checkedIn = useMapStore((s) => s.checkins.includes(place.id))
  const isFavorite = useMapStore((s) => s.favorites.includes(place.id))
  // В подборе к прививке и в срочном режиме акции партнёров не показываем
  const hideOffers = useMapStore((s) => s.mode !== 'browse')
  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  const status = openStatus(place.hours, minutes)
  const dogsNow = (place.park?.dogsNow ?? 0) + (checkedIn ? 1 : 0)
  const showSubtype = place.category === 'petfriendly' || place.category === 'park'
  const level = placeLevel(place)
  const work = placeStatus(place)
  // У события вместо «открыто/закрыто» — даты проведения
  const statusText =
    place.event?.dateLabel ??
    (work === 'paused'
      ? 'Временно не работает'
      : work === 'checking'
        ? 'Уточняем, работает ли'
        : status.label)
  const statusOk = place.event ? true : work === 'open' && status.isOpen
  const parkFacts = place.park
    ? [
        dogsNow > 0 && `Сейчас ${dogsNow} ${plural(dogsNow, DOGS)}`,
        place.park.fenced && 'огорожена',
        place.park.offLeash && 'можно без поводка',
      ].filter(Boolean)
    : []

  // suffix — пометка, которая не должна обрезаться вместе с длинным текстом
  let note: { tone: string; icon: ReactNode; text: string; suffix?: string } | null = null
  if (!fit.fits) {
    note = {
      tone: 'text-sos-text',
      icon: <CircleAlert size={14} strokeWidth={1.9} aria-hidden />,
      text: `Не для ${pet.nameGenitive}: ${fit.reason?.toLowerCase()}`,
    }
  } else if (place.event) {
    note = {
      tone: 'text-ink-2',
      icon: <CalendarDays size={14} strokeWidth={1.9} aria-hidden />,
      text: place.event.ticket,
    }
  } else if (place.partner && !hideOffers) {
    note = {
      tone: 'text-partner-text',
      icon: <TicketPercent size={14} strokeWidth={1.9} aria-hidden />,
      text: place.partner.title,
      // Оффер в списке — тоже реклама, поэтому маркируем и здесь
      suffix: 'реклама',
    }
  } else if (parkFacts.length > 0) {
    const text = parkFacts.join(' · ')
    note = {
      tone: 'text-amber-text',
      icon: <Users size={14} strokeWidth={1.9} aria-hidden />,
      text: text.charAt(0).toUpperCase() + text.slice(1),
    }
  } else if (place.petRules) {
    note = {
      tone: 'text-ink-2',
      icon: null,
      text: `${ACCESS_LABEL[place.petRules.access]}${place.petRules.waterBowl ? ' · миска воды' : ''}`,
    }
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => select(place.id)}
        onPointerEnter={(event) => event.pointerType === 'mouse' && hover(place.id)}
        onPointerLeave={() => hover(null)}
        className={`flex w-full items-start gap-3.5 rounded-md px-3 py-3 text-left transition-colors duration-150 ${
          hovered ? 'bg-surface-2' : 'hover:bg-surface-2'
        }`}
      >
        <span
          className="list-tile grid size-11 shrink-0 place-items-center rounded-[14px]"
          data-level={level}
          style={{ background: meta.tint, color: meta.color }}
        >
          <Icon size={22} duotone />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[15px] leading-snug font-semibold">{place.name}</span>
            {/* Уровень 0 виден по пунктирной плитке, проверенные подписаны словом */}
            {level > 0 && (
              <span className="level-chip level-chip-sm shrink-0" data-level={level}>
                {LEVEL_LABEL[level].short}
              </span>
            )}
            {isFavorite && (
              <Heart
                size={13}
                strokeWidth={0}
                fill="currentColor"
                className="shrink-0 text-sos"
                aria-label="В избранном"
              />
            )}
            {place.partner && !hideOffers && (
              <Star
                size={13}
                strokeWidth={0}
                fill="currentColor"
                className="shrink-0 text-partner"
                aria-label={place.source === 'demo' ? 'Пример партнёра' : 'Партнёр PetsPlace'}
              />
            )}
          </span>
          <span className="nums mt-0.5 block text-[13px] text-ink-3">
            {place.source === 'demo' && <span className="font-medium text-ink-2">Пример · </span>}
            {/* У клиник и зоомагазинов тип и так понятен по иконке */}
            {showSubtype && `${SUBTYPE_LABEL[place.subtype]} · `}
            {/* Далёкое место: километры уже стоят справа */}
            {isWalkable(distance) && `${formatDistance(distance)} · `}
            <span className={statusOk ? 'text-brand-text' : ''}>{statusText}</span>
          </span>
          {note && (
            <span
              className={`mt-1.5 flex items-center gap-1.5 text-[13px] font-medium ${note.tone}`}
            >
              {note.icon}
              <span className="truncate">{note.text}</span>
              {note.suffix && (
                <span className="shrink-0 text-[11px] font-normal text-ink-3">{note.suffix}</span>
              )}
            </span>
          )}
        </span>
        <span className="nums shrink-0 pt-0.5 text-right text-[13px] leading-tight text-ink-3">
          {formatTravel(distance)}
          {isWalkable(distance) && <span className="block text-[11px]">пешком</span>}
        </span>
      </button>
    </li>
  )
}
