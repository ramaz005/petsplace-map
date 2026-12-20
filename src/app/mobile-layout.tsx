import { List } from 'lucide-react'
import { useRef, useSyncExternalStore } from 'react'
import { Logo } from '@/components/ui/logo'
import { MapView } from '@/features/map/map-view'
import { PetSwitcher } from '@/features/pets/pet-switcher'
import { CategoryChips, DistrictSelect, MobileParkFilters, SearchField } from '@/features/places/filters-bar'
import { usePlaceResults } from '@/features/places/use-place-results'
import { PLACES_WORD, plural } from '@/lib/plural'
import { useMapStore, type SheetState } from '@/store/map-store'
import { PanelContent } from './panel-content'

/** Высота плавающей шапки с поиском и чипсами, px */
const TOP_BAR_HEIGHT = 168
const PEEK_HEIGHT = 244
/** Свёрнутая шторка: только ручка и кнопка «Список» — карте весь экран */
const HIDDEN_HEIGHT = 72
const SWIPE_THRESHOLD = 40

function useViewportHeight(): number {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('resize', onChange)
      return () => window.removeEventListener('resize', onChange)
    },
    () => window.innerHeight,
    () => 800,
  )
}

const ORDER: SheetState[] = ['hidden', 'peek', 'half', 'full']

/** Телефон: карта на весь экран, поиск парит сверху, список — шторка снизу */
export function MobileLayout() {
  const { results, counts, minutes } = usePlaceResults()
  const category = useMapStore((s) => s.filters.category)
  const sheet = useMapStore((s) => s.sheet)
  const setSheet = useMapStore((s) => s.setSheet)
  const viewportHeight = useViewportHeight()
  const dragStartY = useRef<number | null>(null)
  // Новый ключ при выборе места — список прокрутки сбрасывается к началу карточки
  const contentKey = useMapStore(
    (s) => s.selectedId ?? s.selectedLostId ?? s.selectedHazardId ?? 'list',
  )

  const heights: Record<SheetState, number> = {
    hidden: HIDDEN_HEIGHT,
    peek: PEEK_HEIGHT,
    half: Math.round(viewportHeight * 0.54),
    full: viewportHeight - TOP_BAR_HEIGHT + 4,
  }
  const index = ORDER.indexOf(sheet)
  const step = (direction: 1 | -1) => {
    const next = ORDER[Math.min(ORDER.length - 1, Math.max(0, index + direction))]
    if (next) setSheet(next)
  }

  return (
    <div className="relative h-dvh overflow-hidden">
      <MapView
        results={results}
        isDesktop={false}
        topInset={TOP_BAR_HEIGHT}
        bottomInset={heights[sheet]}
        hideFabs={sheet === 'half' || sheet === 'full'}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="glass hairline pointer-events-auto relative z-10 flex h-14 items-center gap-1 rounded-full pr-1 pl-2.5 shadow-2">
          <span className="pl-1">
            <Logo compact />
          </span>
          <div className="min-w-0 flex-1">
            <SearchField floating />
          </div>
          <PetSwitcher compact />
        </div>
        <div className="pointer-events-auto">
          <CategoryChips counts={counts} floating />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="pointer-events-auto min-w-0">
            <DistrictSelect floating />
          </div>
          {category === 'park' && (
            <div className="pointer-events-auto shrink-0">
              <MobileParkFilters />
            </div>
          )}
        </div>
      </div>

      <section
        aria-label="Список мест"
        className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[28px] bg-surface shadow-sheet transition-[height] duration-[480ms] ease-[var(--spring-soft)] motion-reduce:transition-none"
        style={{ height: heights[sheet] }}
      >
        <button
          type="button"
          aria-label={sheet === 'full' ? 'Свернуть список' : 'Развернуть список'}
          onPointerDown={(event) => {
            dragStartY.current = event.clientY
          }}
          onPointerUp={(event) => {
            const start = dragStartY.current
            dragStartY.current = null
            if (start === null) return
            const delta = event.clientY - start
            if (delta < -SWIPE_THRESHOLD) step(1)
            else if (delta > SWIPE_THRESHOLD) step(-1)
            else setSheet(sheet === 'full' ? 'peek' : (ORDER[index + 1] ?? 'peek'))
          }}
          className="flex h-7 w-full shrink-0 touch-none items-center justify-center"
        >
          <span className="h-[5px] w-10 rounded-full bg-line" />
        </button>
        <div
          key={contentKey}
          className={`min-h-0 flex-1 overflow-y-auto px-5 ${
            sheet === 'hidden' ? 'pb-0' : 'pb-[max(16px,env(safe-area-inset-bottom))]'
          }`}
        >
          {sheet === 'hidden' ? (
            <button
              type="button"
              onClick={() => setSheet('peek')}
              className="press nums -mt-1 flex h-9 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-ink-2"
            >
              <List size={16} strokeWidth={1.9} aria-hidden />
              Список · {results.length} {plural(results.length, PLACES_WORD)} рядом
            </button>
          ) : (
            <PanelContent results={results} counts={counts} minutes={minutes} variant="mobile" />
          )}
        </div>
      </section>
    </div>
  )
}
