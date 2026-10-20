import { Logo } from '@/components/ui/logo'
import { MapView } from '@/features/map/map-view'
import { PetSwitcher } from '@/features/pets/pet-switcher'
import { usePlaceResults } from '@/features/places/use-place-results'
import { useMapStore } from '@/store/map-store'
import { PanelContent } from './panel-content'

export function DesktopLayout() {
  const { results, counts, minutes } = usePlaceResults()
  // Новый ключ при выборе места — панель прокручивается к началу карточки
  const contentKey = useMapStore((s) => s.selectedId ?? s.selectedLostId ?? 'list')
  return (
    <div className="grid h-dvh grid-cols-[420px_1fr]">
      <aside className="flex min-h-0 flex-col border-r border-line bg-surface">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <Logo />
          <PetSwitcher />
        </header>
        <div key={contentKey} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <PanelContent results={results} counts={counts} minutes={minutes} variant="desktop" />
        </div>
      </aside>
      <main className="relative min-w-0">
        <MapView results={results} isDesktop bottomInset={0} topInset={0} hideFabs={false} />
      </main>
    </div>
  )
}
