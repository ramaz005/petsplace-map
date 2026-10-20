import { create } from 'zustand'
import { PETS } from '@/data/places'
import type { Pet } from '@/data/types'
import { DEFAULT_FILTERS, type PlaceFilters } from '@/lib/filters'

export type Mode = 'browse' | 'vaccine'
export type SheetState = 'peek' | 'half' | 'full'
export type DialogKind = 'add-place' | 'report-lost' | null
export type ToastTone = 'success' | 'info' | 'sos'

export interface Toast {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

interface MapState {
  filters: PlaceFilters
  mode: Mode
  petId: string
  selectedId: string | null
  hoveredId: string | null
  selectedLostId: string | null
  showLost: boolean
  sheet: SheetState
  dialog: DialogKind
  /** Площадки, где пользователь отметился «Я здесь» */
  checkins: string[]
  favorites: string[]
  toasts: Toast[]
  /** Счётчик для команды карте «вернись ко мне» */
  recenterTick: number

  setFilter: <K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) => void
  resetFilters: () => void
  startVaccineMode: () => void
  exitVaccineMode: () => void
  setPet: (petId: string) => void
  select: (id: string | null) => void
  hover: (id: string | null) => void
  selectLost: (id: string | null) => void
  toggleLost: () => void
  setSheet: (sheet: SheetState) => void
  openDialog: (dialog: DialogKind) => void
  toggleCheckin: (placeId: string) => void
  toggleFavorite: (placeId: string) => void
  pushToast: (toast: Omit<Toast, 'id'>) => void
  dismissToast: (id: number) => void
  recenter: () => void
}

let toastSeq = 0

export const useMapStore = create<MapState>()((set) => ({
  filters: DEFAULT_FILTERS,
  mode: 'browse',
  petId: PETS[0]?.id ?? 'bim',
  selectedId: null,
  hoveredId: null,
  selectedLostId: null,
  showLost: true,
  sheet: 'peek',
  dialog: null,
  checkins: [],
  favorites: [],
  toasts: [],
  recenterTick: 0,

  setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
  resetFilters: () => set({ filters: DEFAULT_FILTERS, mode: 'browse' }),
  startVaccineMode: () =>
    set((s) => ({
      mode: 'vaccine',
      filters: { ...DEFAULT_FILTERS, category: 'clinic', query: s.filters.query },
      selectedId: null,
      sheet: 'half',
    })),
  exitVaccineMode: () => set({ mode: 'browse', filters: DEFAULT_FILTERS }),
  setPet: (petId) => set({ petId }),
  select: (id) =>
    set((s) => ({ selectedId: id, selectedLostId: null, sheet: id ? 'half' : s.sheet })),
  hover: (id) => set({ hoveredId: id }),
  selectLost: (id) => set({ selectedLostId: id, selectedId: null }),
  toggleLost: () => set((s) => ({ showLost: !s.showLost, selectedLostId: null })),
  setSheet: (sheet) => set({ sheet }),
  openDialog: (dialog) => set({ dialog }),
  toggleCheckin: (placeId) =>
    set((s) => ({
      checkins: s.checkins.includes(placeId)
        ? s.checkins.filter((id) => id !== placeId)
        : [...s.checkins, placeId],
    })),
  toggleFavorite: (placeId) =>
    set((s) => ({
      favorites: s.favorites.includes(placeId)
        ? s.favorites.filter((id) => id !== placeId)
        : [...s.favorites, placeId],
    })),
  pushToast: (toast) => set((s) => ({ toasts: [...s.toasts, { ...toast, id: ++toastSeq }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  recenter: () => set((s) => ({ recenterTick: s.recenterTick + 1 })),
}))

/** Текущий питомец из профиля */
export function useActivePet(): Pet {
  const petId = useMapStore((s) => s.petId)
  const pet = PETS.find((p) => p.id === petId) ?? PETS[0]
  if (!pet) throw new Error('В демо-данных нет питомцев')
  return pet
}
