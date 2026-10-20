import { Cat, Dog, Star } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { LostPet, Place } from '@/data/types'
import { CATEGORY_META } from '@/features/places/place-meta'

interface PlacePinProps {
  place: Place
  selected: boolean
  hovered: boolean
  dimmed: boolean
  onSelect: () => void
  onHover: (hovered: boolean) => void
}

export function PlacePin({ place, selected, hovered, dimmed, onSelect, onHover }: PlacePinProps) {
  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  return (
    <div className="relative flex flex-col items-center">
      {(selected || hovered) && (
        <span className="pointer-events-none absolute bottom-[calc(100%+14px)] max-w-[220px] truncate rounded-full bg-ink px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-white shadow-float">
          {place.name}
        </span>
      )}
      <button
        type="button"
        className="pin"
        style={{ '--pin-color': meta.color } as CSSProperties}
        data-selected={selected}
        data-hovered={hovered}
        data-dimmed={dimmed}
        aria-label={`${place.name}. ${meta.label}${place.partner ? '. Партнёр PetsPlace' : ''}`}
        aria-pressed={selected}
        onClick={onSelect}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
      >
        <Icon size={17} color="#fff" strokeWidth={2.4} aria-hidden />
        {place.partner && (
          <span className="pin-star">
            <Star size={9} color="#fff" fill="#fff" aria-hidden />
          </span>
        )}
      </button>
    </div>
  )
}

interface LostPinProps {
  pet: LostPet
  selected: boolean
  onSelect: () => void
}

export function LostPin({ pet, selected, onSelect }: LostPinProps) {
  const Icon = pet.kind === 'dog' ? Dog : Cat
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Ищут питомца: ${pet.name}, ${pet.hoursAgo} ч назад`}
      aria-pressed={selected}
      className="relative grid size-10 cursor-pointer place-items-center"
    >
      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-sos/50" aria-hidden />
      <span
        className={`relative grid size-9 place-items-center rounded-full border-[2.5px] border-white bg-sos shadow-float transition-transform ${
          selected ? 'scale-125' : ''
        }`}
      >
        <Icon size={17} color="#fff" strokeWidth={2.4} aria-hidden />
      </span>
    </button>
  )
}

export function UserDot() {
  return (
    <span className="relative grid size-6 place-items-center" aria-label="Вы здесь" role="img">
      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand/60" aria-hidden />
      <span className="relative size-4 rounded-full border-[3px] border-white bg-ink shadow-float" />
    </span>
  )
}
