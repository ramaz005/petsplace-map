import { Check, Heart, MapPin, Search, X } from 'lucide-react'
import { Chip } from '@/components/ui/chip'
import { DISTRICTS } from '@/lib/districts'
import type { CategoryFilter } from '@/lib/filters'
import { PLACES } from '@/data/places'
import { useActivePet, useMapStore } from '@/store/map-store'
import { CATEGORY_META } from './place-meta'

const CATEGORY_ORDER: CategoryFilter[] = [
  'all',
  'park',
  'event',
  'clinic',
  'petfriendly',
  'grooming',
  'pharmacy',
  'boarding',
  'training',
  'shop',
]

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
        placeholder={floating ? 'Площадки, кафе, 24/7' : 'Площадка без поводка, кафе, 24/7'}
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

export function DistrictSelect({ floating = false }: { floating?: boolean }) {
  const district = useMapStore((s) => s.filters.district)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <label
      className={`flex min-w-0 items-center gap-2 rounded-full px-3 text-ink ${
        floating ? 'glass hairline h-9 shadow-2' : 'h-10 bg-surface-2'
      }`}
    >
      <MapPin size={16} className="shrink-0 text-ink-3" aria-hidden />
      <span className="shrink-0 text-[13px] text-ink-2">Район</span>
      <select
        value={district}
        onChange={(event) => setFilter('district', event.target.value)}
        className="h-full min-w-0 flex-1 rounded-full bg-transparent text-[14px] font-medium focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <option value="">Вся Москва</option>
        {DISTRICTS.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

interface CategoryChipsProps {
  counts: Record<CategoryFilter, number>
  floating?: boolean
}

/** Метка категории — точка цвета пина: связывает чипс с картой без лишних иконок */
function Dot({ color }: { color: string }) {
  return (
    <span className="size-[7px] shrink-0 rounded-full" style={{ background: color }} aria-hidden />
  )
}

/** Категории, в которых есть хоть одно место: пустой чипс «Ветаптеки 0» только сбивает */
const AVAILABLE = new Set<CategoryFilter>(['all', ...PLACES.map((p) => p.category)])

export function CategoryChips({ counts, floating = false }: CategoryChipsProps) {
  const category = useMapStore((s) => s.filters.category)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <div
      role="group"
      aria-label="Категории мест"
      className={`no-scrollbar flex gap-1.5 overflow-x-auto ${floating ? '-mx-3 px-3 py-1' : 'fade-x -mx-5 px-5'}`}
    >
      {CATEGORY_ORDER.filter((key) => AVAILABLE.has(key)).map((key) => {
        const meta = key === 'all' ? null : CATEGORY_META[key]
        return (
          <Chip
            key={key}
            pressed={category === key}
            onClick={() => setFilter('category', key)}
            count={counts[key]}
            icon={meta ? <Dot color={meta.color} /> : undefined}
            floating={floating}
          >
            {meta?.label ?? 'Все'}
          </Chip>
        )
      })}
    </div>
  )
}

/** Включённый фильтр отмечаем галочкой — так видно состояние без цветных иконок */
const checkIcon = (on: boolean) =>
  on ? <Check size={14} strokeWidth={2} aria-hidden /> : undefined

export function ToggleChips() {
  const pet = useActivePet()
  const favoritesCount = useMapStore((s) => s.favorites.length)
  const filters = useMapStore((s) => s.filters)
  const setFilter = useMapStore((s) => s.setFilter)
  return (
    <div
      role="group"
      aria-label="Фильтры"
      className="no-scrollbar fade-x -mx-5 flex gap-1.5 overflow-x-auto px-5"
    >
      {filters.category === 'park' && (
        <>
          <Chip
            pressed={filters.fencedOnly}
            onClick={() => setFilter('fencedOnly', !filters.fencedOnly)}
            icon={checkIcon(filters.fencedOnly)}
          >
            Огорожена
          </Chip>
          <Chip
            pressed={filters.offLeashOnly}
            onClick={() => setFilter('offLeashOnly', !filters.offLeashOnly)}
            icon={checkIcon(filters.offLeashOnly)}
          >
            Можно без поводка
          </Chip>
        </>
      )}
      <Chip
        pressed={filters.favoritesOnly}
        onClick={() => setFilter('favoritesOnly', !filters.favoritesOnly)}
        count={favoritesCount}
        icon={
          checkIcon(filters.favoritesOnly) ?? (
            <Heart size={13} strokeWidth={2} className="text-sos" aria-hidden />
          )
        }
      >
        Избранное
      </Chip>
      <Chip
        pressed={filters.fitsPet}
        onClick={() => setFilter('fitsPet', !filters.fitsPet)}
        icon={checkIcon(filters.fitsPet)}
      >
        Подходит {pet.nameDative}
      </Chip>
      <Chip
        pressed={filters.openNow}
        onClick={() => setFilter('openNow', !filters.openNow)}
        icon={checkIcon(filters.openNow)}
      >
        Открыто сейчас
      </Chip>
      <Chip
        pressed={filters.verifiedOnly}
        onClick={() => setFilter('verifiedOnly', !filters.verifiedOnly)}
        icon={checkIcon(filters.verifiedOnly)}
      >
        Только проверенные
      </Chip>
      <Chip
        pressed={filters.partnersOnly}
        onClick={() => setFilter('partnersOnly', !filters.partnersOnly)}
        icon={checkIcon(filters.partnersOnly) ?? <Dot color="var(--color-partner)" />}
      >
        Партнёры
      </Chip>
    </div>
  )
}
