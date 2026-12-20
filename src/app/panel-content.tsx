import { Plus } from 'lucide-react'
import { LOST_PETS, PLACES } from '@/data/places'
import { AddPlaceDialog } from '@/features/add-place/add-place-dialog'
import { HazardAlert } from '@/features/hazards/hazard-alert'
import { HazardDetails } from '@/features/hazards/hazard-details'
import { ReportHazardDialog } from '@/features/hazards/report-hazard-dialog'
import { LostDetails } from '@/features/lost/lost-details'
import { ReportLostDialog } from '@/features/lost/report-lost-dialog'
import { CategoryChips, DistrictSelect, SearchField, ToggleChips } from '@/features/places/filters-bar'
import { PlaceDetails } from '@/features/places/place-details'
import { PlaceList } from '@/features/places/place-list'
import { Recommendations } from '@/features/recommend/recommendations'
import { ReminderCard } from '@/features/reminder/reminder-card'
import { SeasonTip } from '@/features/reminder/season-tip'
import { WalkCard } from '@/features/walk/walk-card'
import type { CategoryFilter, PlaceResult } from '@/lib/filters'
import { useMapStore } from '@/store/map-store'

interface PanelContentProps {
  results: PlaceResult[]
  counts: Record<CategoryFilter, number>
  minutes: number
  variant: 'desktop' | 'mobile'
}

/** Содержимое боковой панели (десктоп) и шторки (телефон): одно и то же, разная упаковка */
export function PanelContent({ results, counts, minutes, variant }: PanelContentProps) {
  const selectedId = useMapStore((s) => s.selectedId)
  const selectedLostId = useMapStore((s) => s.selectedLostId)
  const openDialog = useMapStore((s) => s.openDialog)
  const mode = useMapStore((s) => s.mode)
  const district = useMapStore((s) => s.filters.district)
  const setView = useMapStore((s) => s.setView)
  const selectedHazard = useMapStore((s) => s.hazards.find((h) => h.id === s.selectedHazardId))
  const selectedPlace = PLACES.find((p) => p.id === selectedId)
  const selectedLost = LOST_PETS.find((p) => p.id === selectedLostId)

  if (selectedHazard) return <HazardDetails hazard={selectedHazard} />
  if (selectedLost) return <LostDetails pet={selectedLost} />
  if (selectedPlace) return <PlaceDetails place={selectedPlace} minutes={minutes} />

  return (
    <div className="flex flex-col gap-4">
      <HazardAlert />
      <ReminderCard />
      <SeasonTip />
      {mode === 'browse' && <WalkCard />}
      {mode === 'browse' && !district && <Recommendations />}
      {variant === 'desktop' && (
        <div className="mt-1 flex flex-col gap-3">
          <SearchField />
          <DistrictSelect />
          <CategoryChips counts={counts} />
        </div>
      )}
      <ToggleChips showParkFilters={variant === 'desktop'} />
      <PlaceList results={results} minutes={minutes} />
      {variant === 'mobile' && (
        <button
          type="button"
          onClick={() => openDialog('add-place')}
          className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-on-primary"
        >
          <Plus size={19} strokeWidth={2} aria-hidden />
          Добавить место
        </button>
      )}
      <button
        type="button"
        onClick={() => setView('partner')}
        className="self-start text-[13px] font-semibold text-brand-text hover:underline"
      >
        Для клиник и заведений: кабинет партнёра →
      </button>
      <p className="pb-1 text-[12px] leading-relaxed text-ink-3">
        Места и карта — © участники OpenStreetMap (ODbL), подложка OpenFreeMap. Места с пометкой
        «Пример», их акции, отметки об опасностях и объявления о пропаже вымышлены.
      </p>
    </div>
  )
}

/** Диалоги монтируются один раз на всё приложение */
export function AppDialogs() {
  return (
    <>
      <AddPlaceDialog />
      <ReportHazardDialog />
      <ReportLostDialog />
    </>
  )
}
