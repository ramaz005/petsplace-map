import { CircleAlert, Droplet, Star, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { PlaceResult } from '@/lib/filters'
import { formatDistance, walkingMinutes } from '@/lib/geo'
import { DOGS, plural } from '@/lib/plural'
import { openStatus } from '@/lib/time'
import { useActivePet, useMapStore } from '@/store/map-store'
import { ACCESS_LABEL, CATEGORY_META, SUBTYPE_LABEL } from './place-meta'

interface PlaceCardProps {
  result: PlaceResult
  minutes: number
}

export function PlaceCard({ result, minutes }: PlaceCardProps) {
  const { place, distance, fit } = result
  const pet = useActivePet()
  const select = useMapStore((s) => s.select)
  const hover = useMapStore((s) => s.hover)
  const hovered = useMapStore((s) => s.hoveredId === place.id)
  const checkedIn = useMapStore((s) => s.checkins.includes(place.id))
  const meta = CATEGORY_META[place.category]
  const Icon = meta.icon
  const status = openStatus(place.hours, minutes)
  const dogsNow = place.park ? place.park.dogsNow + (checkedIn ? 1 : 0) : 0

  return (
    <li>
      <button
        type="button"
        onClick={() => select(place.id)}
        onMouseEnter={() => hover(place.id)}
        onMouseLeave={() => hover(null)}
        className={`flex w-full gap-3 rounded-2xl p-3 text-left transition-colors ${
          hovered ? 'bg-paper' : 'hover:bg-paper'
        }`}
      >
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl text-white"
          style={{ background: meta.color }}
        >
          <Icon size={21} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[15px] font-semibold">{place.name}</span>
            {place.partner && (
              <Badge tone="partner" icon={<Star size={11} fill="currentColor" aria-hidden />}>
                Партнёр
              </Badge>
            )}
          </span>
          <span className="mt-0.5 block text-[13px] text-grey">
            {SUBTYPE_LABEL[place.subtype]} · {formatDistance(distance)} · {walkingMinutes(distance)}{' '}
            мин пешком
          </span>
          <span
            className={`mt-0.5 block text-[13px] font-medium ${
              status.isOpen ? 'text-brand-dark' : 'text-grey'
            }`}
          >
            {status.label}
          </span>
          <span className="mt-2 flex flex-wrap gap-1.5">
            {place.partner && <Badge tone="partner">{place.partner.title}</Badge>}
            {!fit.fits && (
              <Badge tone="sos" icon={<CircleAlert size={12} aria-hidden />}>
                Не для {pet.nameGenitive}: {fit.reason?.toLowerCase()}
              </Badge>
            )}
            {place.petRules && fit.fits && <Badge>{ACCESS_LABEL[place.petRules.access]}</Badge>}
            {place.petRules?.waterBowl && (
              <Badge icon={<Droplet size={12} aria-hidden />}>Миска воды</Badge>
            )}
            {place.park && (
              <Badge tone="amber" icon={<Users size={12} aria-hidden />}>
                Сейчас {dogsNow} {plural(dogsNow, DOGS)}
              </Badge>
            )}
            {place.park?.offLeash && <Badge>Без поводка</Badge>}
          </span>
        </span>
      </button>
    </li>
  )
}
