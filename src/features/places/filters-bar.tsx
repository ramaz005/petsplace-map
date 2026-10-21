import { Clock, LayoutGrid, Search, Star, X } from 'lucide-react'
import { PawIcon } from '@/components/icons/pp-icons'
import { Chip } from '@/components/ui/chip'
import type { CategoryFilter } from '@/lib/filters'
import { useActivePet, useMapStore } from '@/store/map-store'
import { CATEGORY_META } from './place-meta'

const CATEGORY_ORDER: CategoryFilter[] = ['all', 'park', 'event', 'clinic', 'petfriendly', 'shop']

export function SearchField({ floating = false }: { floating?: boolean }) {
  const query = useMapStore((s) => s.filters.query)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <label className="relative block">
      <span className="sr-only">Поиск по местам</span>
      <Search
        size={18}
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
        aria-hidden
      />
      <input
        type="search"
        value={query}
        onChange={(event) => setFilter('query', event.target.value)}
        placeholder={floating ? 'Поиск мест' : 'Клиники, кафе, площадки'}
        className={`h-11 w-full rounded-full pr-10 pl-10 text-[15px] text-ink outline-none placeholder:text-ink-3 focus-visible:ring-2 focus-visible:ring-brand/60 [&::-webkit-search-cancel-button]:hidden ${
          floating
            ? 'bg-transparent'
            : 'bg-surface-2 transition-colors focus:bg-surface focus:ring-1 focus:ring-line'
        }`}
      />
      {query && (
        <button
          type="button"
          onClick={() => setFilter('query', '')}
          aria-label="Очистить поиск"
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink"
        >
          <X size={15} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </label>
  )
}

interface CategoryChipsProps {
  counts: Record<CategoryFilter, number>
  floating?: boolean
}

export function CategoryChips({ counts, floating = false }: CategoryChipsProps) {
  const category = useMapStore((s) => s.filters.category)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <div
      role="group"
      aria-label="Категории мест"
      className={`no-scrollbar flex gap-2 overflow-x-auto ${floating ? '-mx-3 px-3 py-1' : 'fade-x -mx-5 px-5'}`}
    >
      {CATEGORY_ORDER.map((key) => {
        const meta = key === 'all' ? null : CATEGORY_META[key]
        const pressed = category === key
        const icon = meta ? (
          <meta.icon
            size={17}
            strokeWidth={1.9}
            style={{ color: pressed ? undefined : meta.color }}
          />
        ) : (
          <LayoutGrid size={16} strokeWidth={1.75} aria-hidden />
        )
        return (
          <Chip
            key={key}
            pressed={pressed}
            onClick={() => setFilter('category', key)}
            count={counts[key]}
            icon={icon}
            floating={floating}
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
      className="no-scrollbar fade-x -mx-5 flex gap-2 overflow-x-auto px-5"
    >
      <Chip
        pressed={filters.fitsPet}
        onClick={() => setFilter('fitsPet', !filters.fitsPet)}
        icon={<PawIcon size={16} strokeWidth={1.9} />}
      >
        Подходит {pet.nameDative}
      </Chip>
      <Chip
        pressed={filters.openNow}
        onClick={() => setFilter('openNow', !filters.openNow)}
        icon={<Clock size={15} strokeWidth={1.75} aria-hidden />}
      >
        Открыто
      </Chip>
      <Chip
        pressed={filters.partnersOnly}
        onClick={() => setFilter('partnersOnly', !filters.partnersOnly)}
        icon={
          <Star
            size={14}
            strokeWidth={0}
            fill="currentColor"
            className={filters.partnersOnly ? '' : 'text-partner'}
            aria-hidden
          />
        }
      >
        Партнёры
      </Chip>
    </div>
  )
}
