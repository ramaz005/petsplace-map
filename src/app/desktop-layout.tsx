import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Logo } from '@/components/ui/logo'
import { MapView } from '@/features/map/map-view'
import { PetSwitcher } from '@/features/pets/pet-switcher'
import { usePlaceResults } from '@/features/places/use-place-results'
import { PLACES_WORD, plural } from '@/lib/plural'
import { useMapStore } from '@/store/map-store'
import { PanelContent } from './panel-content'

/** Десктоп: карта на весь экран, панель парит над ней слева и сворачивается */
export function DesktopLayout() {
  const { results, counts, minutes } = usePlaceResults()
  const collapsed = useMapStore((s) => s.panelCollapsed)
  const setCollapsed = useMapStore((s) => s.setPanelCollapsed)
  // Новый ключ при выборе места — панель прокручивается к началу карточки
  const contentKey = useMapStore(
    (s) => s.selectedId ?? s.selectedLostId ?? s.selectedHazardId ?? 'list',
  )
  return (
    <div className="relative h-dvh overflow-hidden">
      <MapView results={results} isDesktop bottomInset={0} topInset={0} hideFabs={false} />

      {/* Панель уезжает влево, а не размонтируется: прокрутка и состояние сохраняются */}
      <aside
        aria-hidden={collapsed}
        inert={collapsed}
        className={`absolute top-4 bottom-4 left-4 z-20 flex w-[400px] flex-col overflow-hidden rounded-xl bg-surface shadow-3 hairline transition-[translate,opacity] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none ${
          collapsed ? 'pointer-events-none -translate-x-[calc(100%+24px)] opacity-0' : ''
        }`}
      >
        <header className="flex h-[68px] shrink-0 items-center gap-2 border-b border-line/70 pr-3 pl-5">
          <Logo />
          <div className="ml-auto flex items-center gap-0.5">
            <PetSwitcher showMeta={false} />
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Свернуть панель"
              title="Свернуть панель"
              className="press grid size-9 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink"
            >
              <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </header>
        <div
          key={contentKey}
          className="panel-scroll min-h-0 flex-1 overflow-y-auto pt-4 pr-3 pb-5 pl-5 [scrollbar-gutter:stable]"
        >
          <PanelContent results={results} counts={counts} minutes={minutes} variant="desktop" />
        </div>
      </aside>

      {/* Свёрнутое состояние: компактная плашка, чтобы панель было легко вернуть */}
      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="press glass hairline absolute top-4 left-4 z-20 inline-flex h-14 animate-pop items-center gap-3 rounded-full pr-5 pl-3 shadow-3"
        >
          <Logo compact asLink={false} />
          <span className="nums text-left leading-tight">
            <span className="block text-[14px] font-semibold">Показать список</span>
            <span className="block text-[12px] text-ink-3">
              {results.length} {plural(results.length, PLACES_WORD)} рядом
            </span>
          </span>
          <PanelLeftOpen size={18} strokeWidth={1.75} className="text-ink-2" aria-hidden />
        </button>
      )}
    </div>
  )
}
