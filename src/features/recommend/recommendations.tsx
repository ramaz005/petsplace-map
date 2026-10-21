import { Heart, Sparkles } from 'lucide-react'
import { DEMO_USER_LOCATION, PLACES } from '@/data/places'
import { CATEGORY_META } from '@/features/places/place-meta'
import { walkingMinutes } from '@/lib/geo'
import { recommendPlaces } from '@/lib/recommend'
import { useActivePet, useMapStore } from '@/store/map-store'

/** «Куда сходить»: советы по профилю породы и избранному, с причиной на каждой карточке */
export function Recommendations() {
  const pet = useActivePet()
  const favorites = useMapStore((s) => s.favorites)
  const select = useMapStore((s) => s.select)
  const hover = useMapStore((s) => s.hover)
  const recs = recommendPlaces(PLACES, pet, favorites, DEMO_USER_LOCATION)
  if (recs.length === 0) return null

  return (
    <section aria-labelledby="recs-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="recs-title" className="flex items-center gap-1.5 text-[15px] font-semibold">
          <Sparkles size={15} strokeWidth={1.9} className="text-brand-text" aria-hidden />
          Советуем для {pet.nameGenitive}
        </h2>
        <span className="flex items-center gap-1 text-[12px] text-ink-3">
          {favorites.length > 0 ? (
            <>
              <Heart size={11} strokeWidth={2} aria-hidden />
              {favorites.length} в избранном
            </>
          ) : (
            `по породе: ${pet.breed.toLowerCase()}`
          )}
        </span>
      </div>
      <ul className="no-scrollbar fade-x -mx-5 mt-2.5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 pb-1">
        {recs.map(({ place, reason, distance }) => {
          const meta = CATEGORY_META[place.category]
          return (
            <li key={place.id} className="w-[232px] shrink-0 snap-start">
              <button
                type="button"
                onClick={() => select(place.id)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && hover(place.id)}
                onPointerLeave={() => hover(null)}
                className="press flex h-full w-full flex-col gap-2 rounded-md bg-surface-2 p-3 text-left hover:bg-line/50"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-[10px]"
                    style={{ background: meta.tint, color: meta.color }}
                  >
                    <meta.icon size={17} duotone strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 truncate text-[14px] font-semibold">{place.name}</span>
                </span>
                <span className="line-clamp-2 text-[13px] leading-snug text-ink-2">{reason}</span>
                <span className="nums mt-auto text-[12px] text-ink-3">
                  {walkingMinutes(distance)} мин пешком
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
