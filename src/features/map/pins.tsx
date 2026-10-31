import { Check, Star } from 'lucide-react'
import type { CSSProperties } from 'react'
import { PawIcon } from '@/components/icons/pp-icons'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { LostPet, Place } from '@/data/types'
import { CATEGORY_META } from '@/features/places/place-meta'
import { LEVEL_LABEL, placeLevel, placeStatus } from '@/lib/level'
import { distanceMeters, formatTravel } from '@/lib/geo'

/** Капля с хвостом: круг r=17 и острие, которое указывает точно в координату */
const PIN_PATH = 'M20 45.5 14.75 35.17A17 17 0 1 1 25.25 35.17Z'

interface PlacePinProps {
  place: Place
  selected: boolean
  hovered: boolean
  onSelect: () => void
  onHover: (hovered: boolean) => void
}

/**
 * Пин места: цвет — категория, плотность заливки — уровень проверки, галочка — проверено на месте.
 * Звезда партнёра — отдельно и на уровень не влияет. Временно закрытое место — серое
 */
export function PlacePin({ place, selected, hovered, onSelect, onHover }: PlacePinProps) {
  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  const level = placeLevel(place)
  const status = placeStatus(place)
  const travel = formatTravel(distanceMeters(DEMO_USER_LOCATION, place))
  return (
    <div className="relative">
      {(selected || hovered) && (
        <span className="pin-label">
          <span className="truncate text-[13px] font-semibold text-ink">{place.name}</span>
          <span className="nums shrink-0 text-[12px] text-ink-3">{travel}</span>
        </span>
      )}
      <button
        type="button"
        className="pin"
        style={{ '--pin-color': meta.color } as CSSProperties}
        data-selected={selected}
        data-hovered={hovered}
        data-level={level}
        data-status={status}
        aria-label={[
          place.name,
          meta.label,
          LEVEL_LABEL[level].full,
          status === 'paused' && 'Временно не работает',
          place.partner && 'Партнёр PetsPlace',
        ]
          .filter(Boolean)
          .join('. ')}
        aria-pressed={selected}
        onClick={onSelect}
        onPointerEnter={(event) => event.pointerType === 'mouse' && onHover(true)}
        onPointerLeave={() => onHover(false)}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
      >
        <svg className="pin-shape" viewBox="0 0 40 48" aria-hidden>
          <path d={PIN_PATH} />
        </svg>
        <Icon className="pin-glyph" size={18} strokeWidth={2} />
        {level === 3 && (
          <span className="pin-check">
            <Check size={9} strokeWidth={3.2} aria-hidden />
          </span>
        )}
        {place.partner && (
          <span className="pin-badge">
            <Star size={9} fill="currentColor" strokeWidth={0} aria-hidden />
          </span>
        )}
        <span className="pin-dot" aria-hidden />
      </button>
    </div>
  )
}

interface LostPinProps {
  pet: LostPet
  selected: boolean
  onSelect: () => void
}

/** Пропавший питомец: красная метка с двумя волнами — заметна, но не кричит */
export function LostPin({ pet, selected, onSelect }: LostPinProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Ищут питомца: ${pet.name}, ${pet.hoursAgo} ч назад`}
      aria-pressed={selected}
      className="lost-pin relative grid size-11 place-items-center"
    >
      <span className="absolute inset-1 animate-pulse-ring rounded-full bg-sos/45" aria-hidden />
      <span
        className="absolute inset-1 animate-pulse-ring rounded-full bg-sos/30 [animation-delay:1.2s]"
        aria-hidden
      />
      <span
        className={`relative grid size-9 place-items-center rounded-full bg-sos text-white shadow-2 ring-[2.5px] ring-[var(--pin-ring)] transition-transform duration-200 ${
          selected ? 'scale-125' : ''
        }`}
      >
        <PawIcon size={18} strokeWidth={2} />
      </span>
    </button>
  )
}

export function UserDot() {
  return (
    <span className="relative grid size-7 place-items-center" aria-label="Вы здесь" role="img">
      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand/45" aria-hidden />
      <span className="relative size-[18px] rounded-full bg-brand shadow-2 ring-[3px] ring-[var(--pin-ring)]" />
    </span>
  )
}

interface LegendPinProps {
  level: 0 | 1 | 2 | 3
  partner?: boolean
  paused?: boolean
}

/** Маленький пин клиники для легенды: те же классы, что у настоящих пинов */
export function LegendPin({ level, partner, paused }: LegendPinProps) {
  const meta = CATEGORY_META.clinic
  const Icon = meta.icon
  return (
    <span
      className="pin legend-pin"
      style={{ '--pin-color': meta.color } as CSSProperties}
      data-level={level}
      data-status={paused ? 'paused' : 'open'}
      aria-hidden
    >
      <svg className="pin-shape" viewBox="0 0 40 48">
        <path d={PIN_PATH} />
      </svg>
      <Icon className="pin-glyph" size={18} strokeWidth={2} />
      {level === 3 && (
        <span className="pin-check">
          <Check size={9} strokeWidth={3.2} />
        </span>
      )}
      {partner && (
        <span className="pin-badge">
          <Star size={9} fill="currentColor" strokeWidth={0} />
        </span>
      )}
    </span>
  )
}
