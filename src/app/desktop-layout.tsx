import { Logo } from '@/components/ui/logo'
import { MapView } from '@/features/map/map-view'
import { PetSwitcher } from '@/features/pets/pet-switcher'
import { usePlaceResults } from '@/features/places/use-place-results'
import { useMapStore } from '@/store/map-store'
import { PanelContent } from './panel-content'

/** Десктоп: карта на весь экран, панель парит над ней слева */
export function DesktopLayout() {
  const { results, counts, minutes } = usePlaceResults()
  // Новый ключ при выборе места — панель прокручивается к началу карточки
  const contentKey = useMapStore(
    (s) => s.selectedId ?? s.selectedLostId ?? s.selectedHazardId ?? 'list',
  )
  return (
    <div className="relative h-dvh overflow-hidden">
      <MapView results={results} isDesktop bottomInset={0} topInset={0} hideFabs={false} />
      <aside className="absolute top-4 bottom-4 left-4 z-20 flex w-[400px] flex-col overflow-hidden rounded-xl bg-surface shadow-3 hairline">
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <Logo />
          <PetSwitcher />
        </header>
        <div key={contentKey} className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-5">
          <PanelContent results={results} counts={counts} minutes={minutes} variant="desktop" />
        </div>
      </aside>
    </div>
  )
}
