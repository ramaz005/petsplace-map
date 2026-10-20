import { Clock, LayoutGrid, PawPrint, Search, Star, X } from 'lucide-react'
import { Chip } from '@/components/ui/chip'
import type { CategoryFilter } from '@/lib/filters'
import { useActivePet, useMapStore } from '@/store/map-store'
import { CATEGORY_META } from './place-meta'

const CATEGORY_ORDER: CategoryFilter[] = ['all', 'clinic', 'petfriendly', 'park', 'shop']

export function SearchField() {
  const query = useMapStore((s) => s.filters.query)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <label className="relative block">
      <span className="sr-only">Поиск по местам</span>
      <Search
        size={18}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-grey"
        aria-hidden
      />
      <input
        type="search"
        value={query}
        onChange={(event) => setFilter('query', event.target.value)}
        placeholder="Поиск по местам"
        className="h-11 w-full rounded-full border border-line bg-surface pr-10 pl-10 text-[15px] outline-none placeholder:text-grey-light focus:border-brand focus:ring-4 focus:ring-brand/15 [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => setFilter('query', '')}
          aria-label="Очистить поиск"
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-grey hover:bg-paper"
        >
          <X size={15} aria-hidden />
        </button>
      )}
    </label>
  )
}

export function CategoryChips({ counts }: { counts: Record<CategoryFilter, number> }) {
  const category = useMapStore((s) => s.filters.category)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <div
      role="group"
      aria-label="Категории мест"
      className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"
    >
      {CATEGORY_ORDER.map((key) => {
        const meta = key === 'all' ? null : CATEGORY_META[key]
        const Icon = meta?.icon ?? LayoutGrid
        return (
          <Chip
            key={key}
            pressed={category === key}
            onClick={() => setFilter('category', key)}
            count={counts[key]}
            icon={<Icon size={15} aria-hidden />}
          >
            {meta?.label ?? 'Все'}
          </Chip>
        )
      })}
    </div>
  )
}

export function ToggleChips() {
  const pet = useActivePet()
  const filters = useMapStore((s) => s.filters)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <div
      role="group"
      aria-label="Фильтры"
      className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"
    >
      <Chip
        pressed={filters.fitsPet}
        onClick={() => setFilter('fitsPet', !filters.fitsPet)}
        icon={<PawPrint size={15} aria-hidden />}
      >
        Подходит {pet.nameDative}
      </Chip>
      <Chip
        pressed={filters.openNow}
        onClick={() => setFilter('openNow', !filters.openNow)}
        icon={<Clock size={15} aria-hidden />}
      >
        Открыто сейчас
      </Chip>
      <Chip
        pressed={filters.partnersOnly}
        onClick={() => setFilter('partnersOnly', !filters.partnersOnly)}
        icon={<Star size={15} aria-hidden />}
      >
        Партнёры
      </Chip>
    </div>
  )
}
