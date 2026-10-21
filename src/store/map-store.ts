import { create } from 'zustand'
import { PETS } from '@/data/places'
import type { Pet } from '@/data/types'
import { DEFAULT_FILTERS, type PlaceFilters } from '@/lib/filters'

export type Mode = 'browse' | 'vaccine'
/** hidden — шторка свёрнута до полоски, карта на весь экран */
export type SheetState = 'hidden' | 'peek' | 'half' | 'full'
export type DialogKind = 'add-place' | 'report-lost' | null
export type ToastTone = 'success' | 'info' | 'sos'
export type Theme = 'light' | 'dark'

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
  /** Дневная или ночная карта: для вечерних прогулок */
  theme: Theme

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
  toggleTheme: () => void
}

let toastSeq = 0

const FAVORITES_KEY = 'petsplace:favorites'

/** Избранное переживает перезагрузку: на нём строятся советы. Хранилище может быть недоступно */
function loadFavorites(): string[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function saveFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids))
  } catch {
    /* приватный режим или запрет хранилища: избранное живёт до перезагрузки */
  }
}

/** Тема по умолчанию: из ?theme= в ссылке (удобно для показа), иначе из настроек системы */
function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  const fromUrl = new URLSearchParams(window.location.search).get('theme')
  if (fromUrl === 'dark' || fromUrl === 'light') return fromUrl
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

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
  favorites: typeof window === 'undefined' ? [] : loadFavorites(),
  toasts: [],
  recenterTick: 0,
  theme: initialTheme(),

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
  // Наведение сбрасываем: строка списка исчезает раньше, чем успевает прийти mouseleave
  select: (id) =>
    set((s) => ({
      selectedId: id,
      selectedLostId: null,
      hoveredId: null,
      sheet: id ? 'half' : s.sheet,
    })),
  hover: (id) => set({ hoveredId: id }),
  selectLost: (id) => set({ selectedLostId: id, selectedId: null, hoveredId: null }),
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
    set((s) => {
      const favorites = s.favorites.includes(placeId)
        ? s.favorites.filter((id) => id !== placeId)
        : [...s.favorites, placeId]
      saveFavorites(favorites)
      return { favorites }
    }),
  pushToast: (toast) => set((s) => ({ toasts: [...s.toasts, { ...toast, id: ++toastSeq }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  recenter: () => set((s) => ({ recenterTick: s.recenterTick + 1 })),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
}))

/** Текущий питомец из профиля */
export function useActivePet(): Pet {
  const petId = useMapStore((s) => s.petId)
  const pet = PETS.find((p) => p.id === petId) ?? PETS[0]
  if (!pet) throw new Error('В демо-данных нет питомцев')
  return pet
}
