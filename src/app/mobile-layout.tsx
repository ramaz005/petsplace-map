import { useRef, useSyncExternalStore } from 'react'
import { Logo } from '@/components/ui/logo'
import { MapView } from '@/features/map/map-view'
import { PetSwitcher } from '@/features/pets/pet-switcher'
import { CategoryChips, SearchField } from '@/features/places/filters-bar'
import { usePlaceResults } from '@/features/places/use-place-results'
import { useMapStore, type SheetState } from '@/store/map-store'
import { PanelContent } from './panel-content'

/** Высота шапки с поиском и чипсами на телефоне, px */
const TOP_BAR_HEIGHT = 116
const PEEK_HEIGHT = 228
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

const ORDER: SheetState[] = ['peek', 'half', 'full']

export function MobileLayout() {
  const { results, counts, minutes } = usePlaceResults()
  const sheet = useMapStore((s) => s.sheet)
  const setSheet = useMapStore((s) => s.setSheet)
  const viewportHeight = useViewportHeight()
  const dragStartY = useRef<number | null>(null)
  // Новый ключ при выборе места — список прокрутки сбрасывается к началу карточки
  const contentKey = useMapStore((s) => s.selectedId ?? s.selectedLostId ?? 'list')

  const heights: Record<SheetState, number> = {
    peek: PEEK_HEIGHT,
    half: Math.round(viewportHeight * 0.52),
    full: viewportHeight - TOP_BAR_HEIGHT + 8,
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
        hideFabs={sheet !== 'peek'}
      />

      <div className="absolute inset-x-0 top-0 z-20 flex flex-col gap-2.5 bg-gradient-to-b from-paper via-paper/90 to-transparent px-4 pt-[max(12px,env(safe-area-inset-top))] pb-4">
        <div className="flex items-center gap-2">
          <Logo compact />
          <div className="min-w-0 flex-1">
            <SearchField />
          </div>
          <PetSwitcher compact />
        </div>
        <CategoryChips counts={counts} />
      </div>

      <section
        aria-label="Список мест"
        className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[28px] bg-surface shadow-sheet transition-[height] duration-300 ease-out"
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
          <span className="h-1.5 w-11 rounded-full bg-line" />
        </button>
        <div
          key={contentKey}
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(16px,env(safe-area-inset-bottom))]"
        >
          <PanelContent results={results} counts={counts} minutes={minutes} variant="mobile" />
        </div>
      </section>
    </div>
  )
}
