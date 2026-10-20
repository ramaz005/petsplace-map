import { SearchX } from 'lucide-react'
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

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line px-6 py-10 text-center">
        <SearchX size={28} className="text-grey-light" aria-hidden />
        <p className="text-[15px] font-semibold">Под эти фильтры мест нет</p>
        <p className="text-[13px] text-grey">
          Попробуйте убрать часть фильтров или найти место по-другому
        </p>
        <button
          type="button"
          onClick={resetFilters}
          className="mt-1 h-10 rounded-full border border-line px-4 text-[14px] font-semibold hover:bg-paper"
        >
          Сбросить фильтры
        </button>
      </div>
    )
  }

  return (
    <div>
      <p className="mb-1 px-1 text-[13px] text-grey">
        {results.length} {plural(results.length, PLACES_WORD)} ·{' '}
        {mode === 'vaccine' ? 'партнёры первыми, дальше по расстоянию' : 'ближе к вам — выше'}
      </p>
      <ul className="-mx-3 flex flex-col">
        {results.map((result) => (
          <PlaceCard key={result.place.id} result={result} minutes={minutes} />
        ))}
      </ul>
    </div>
  )
}
