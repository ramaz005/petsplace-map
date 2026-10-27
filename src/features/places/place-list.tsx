import { Heart, SearchX } from 'lucide-react'
import type { PlaceResult } from '@/lib/filters'
import { PLACES_WORD, plural } from '@/lib/plural'
import { useMapStore } from '@/store/map-store'
import { PlaceCard } from './place-card'

interface PlaceListProps {
  results: PlaceResult[]
  minutes: number
}

export function PlaceList({ results, minutes }: PlaceListProps) {
  const mode = useMapStore((s) => s.mode)
  const resetFilters = useMapStore((s) => s.resetFilters)
  const favoritesOnly = useMapStore((s) => s.filters.favoritesOnly)
  const setFilter = useMapStore((s) => s.setFilter)

  // Пустое избранное — не «ошибка фильтров», а подсказка, как его наполнить
  if (results.length === 0 && favoritesOnly) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-2 px-6 py-10 text-center">
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-surface text-sos shadow-1">
          <Heart size={22} strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-[15px] font-semibold">В избранном пока пусто</p>
        <p className="max-w-[30ch] text-[13px] text-ink-2">
          Откройте место и нажмите «Сохранить» — оно появится здесь и в советах
        </p>
        <button
          type="button"
          onClick={() => setFilter('favoritesOnly', false)}
          className="press mt-2 h-10 rounded-full bg-ink px-4 text-[14px] font-semibold text-surface"
        >
          Показать все места
        </button>
      </div>
    )
  }

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg bg-surface-2 px-6 py-10 text-center">
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-surface text-ink-3 shadow-1">
          <SearchX size={22} strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-[15px] font-semibold">Под эти фильтры мест нет</p>
        <p className="max-w-[28ch] text-[13px] text-ink-2">
          Уберите часть фильтров — рядом есть ещё места
        </p>
        <button
          type="button"
          onClick={resetFilters}
          className="press mt-2 h-10 rounded-full bg-ink px-4 text-[14px] font-semibold text-surface"
        >
          Сбросить фильтры
        </button>
      </div>
    )
  }

  return (
    <div>
      <p className="nums mb-1 flex items-baseline justify-between px-0.5 text-[12px] font-semibold tracking-[0.1em] text-ink-3 uppercase">
        <span>
          {results.length} {plural(results.length, PLACES_WORD)}
        </span>
        <span className="font-medium tracking-normal normal-case">
          {mode === 'vaccine' ? 'Где прививают · ближе — выше' : 'Ближе — выше'}
        </span>
      </p>
      <ul className="-mx-3 flex flex-col">
        {results.map((result) => (
          <PlaceCard key={result.place.id} result={result} minutes={minutes} />
        ))}
      </ul>
    </div>
  )
}
