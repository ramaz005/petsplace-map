import { create } from 'zustand'
import { DEMO_HAZARDS } from '@/data/hazards'
import type { RouteLine } from '@/lib/route'
import type { WalkPlan } from '@/lib/walk'
import { PETS } from '@/data/places'
import type { Hazard, Pet } from '@/data/types'
import { DEFAULT_FILTERS, VACCINATION_SERVICE, type PlaceFilters } from '@/lib/filters'

/**
 * browse — обычный просмотр;
 * vaccine — подбор клиники из напоминания о прививке;
 * urgent — срочная помощь (кнопка «24/7», отрава на прогулке): в карточке только адрес, часы и телефон
 */
export type Mode = 'browse' | 'vaccine' | 'urgent'
/** hidden — шторка свёрнута до полоски, карта на весь экран */
export type SheetState = 'hidden' | 'peek' | 'half' | 'full'
export type DialogKind = 'add-place' | 'report-lost' | 'report-hazard' | null
export type View = 'map' | 'partner'

/** Построенная прогулка: план и линия маршрута */
export interface WalkState {
  plan: WalkPlan
  route: RouteLine
}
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
  hazards: Hazard[]
  showHazards: boolean
  selectedHazardId: string | null
  /** Как пользователь отметился по каждой опасности: один голос на отметку */
  hazardVotes: Record<string, 'confirm' | 'gone'>
  walk: WalkState | null
  view: View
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
  /** Открыть клинику в срочном режиме: без офферов, только адрес, часы, телефон */
  openUrgent: (placeId: string) => void
  setPet: (petId: string) => void
  select: (id: string | null) => void
  hover: (id: string | null) => void
  selectLost: (id: string | null) => void
  toggleLost: () => void
  selectHazard: (id: string | null) => void
  toggleHazards: () => void
  addHazard: (hazard: Hazard) => void
  voteHazard: (id: string, vote: 'confirm' | 'gone') => void
  setWalk: (walk: WalkState | null) => void
  setView: (view: View) => void
  /** Десктоп: панель свёрнута, карта на весь экран */
  panelCollapsed: boolean
  setPanelCollapsed: (collapsed: boolean) => void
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
  hazards: DEMO_HAZARDS,
  showHazards: true,
  selectedHazardId: null,
  hazardVotes: {},
  walk: null,
  view:
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('view') === 'partner'
      ? 'partner'
      : 'map',

  // Ушли из клиник в другую категорию — подбор к прививке закончен: снимаем фильтр по услуге
  setFilter: (key, value) =>
    set((s) => {
      const filters = { ...s.filters, [key]: value }
      if (key === 'district') {
        return {
          filters,
          mode: s.mode === 'urgent' ? 'browse' : s.mode,
          selectedId: null,
          selectedLostId: null,
          selectedHazardId: null,
          hoveredId: null,
        }
      }
      if (key === 'category' && value !== 'park') {
        filters.fencedOnly = false
        filters.offLeashOnly = false
      }
      if (key === 'category' && s.mode === 'vaccine' && value !== 'clinic') {
        return { filters: { ...filters, service: null }, mode: 'browse' }
      }
      return { filters }
    }),
  resetFilters: () => set({ filters: DEFAULT_FILTERS, mode: 'browse' }),
  // Подбор к прививке: только клиники, где прививают
  startVaccineMode: () =>
    set((s) => ({
      mode: 'vaccine',
      filters: {
        ...DEFAULT_FILTERS,
        category: 'clinic',
        service: VACCINATION_SERVICE,
        query: s.filters.query,
      },
      selectedId: null,
      sheet: 'half',
    })),
  exitVaccineMode: () => set({ mode: 'browse', filters: DEFAULT_FILTERS }),
  openUrgent: (placeId) =>
    set((s) => ({
      mode: 'urgent',
      selectedId: placeId,
      selectedLostId: null,
      selectedHazardId: null,
      hoveredId: null,
      sheet: 'half',
      panelCollapsed: false,
      // Фильтры подбора к прививке в срочном сценарии не нужны
      filters: s.mode === 'vaccine' ? DEFAULT_FILTERS : s.filters,
    })),
  setPet: (petId) => set({ petId }),
  // Наведение сбрасываем: строка списка исчезает раньше, чем успевает прийти mouseleave.
  // Срочный режим живёт, пока открыта карточка: закрыли её — вернулись к обычному просмотру
  select: (id) =>
    set((s) => ({
      mode: s.mode === 'urgent' ? 'browse' : s.mode,
      selectedId: id,
      selectedLostId: null,
      selectedHazardId: null,
      hoveredId: null,
      sheet: id ? 'half' : s.sheet,
      panelCollapsed: id ? false : s.panelCollapsed,
    })),
  hover: (id) => set({ hoveredId: id }),
  selectLost: (id) =>
    set((s) => ({
      mode: s.mode === 'urgent' ? 'browse' : s.mode,
      selectedLostId: id,
      selectedId: null,
      selectedHazardId: null,
      hoveredId: null,
      panelCollapsed: id ? false : s.panelCollapsed,
    })),
  selectHazard: (id) =>
    set((s) => ({
      mode: s.mode === 'urgent' ? 'browse' : s.mode,
      selectedHazardId: id,
      selectedId: null,
      selectedLostId: null,
      hoveredId: null,
      sheet: id ? 'half' : s.sheet,
      panelCollapsed: id ? false : s.panelCollapsed,
    })),
  toggleHazards: () => set((s) => ({ showHazards: !s.showHazards, selectedHazardId: null })),
  addHazard: (hazard) => set((s) => ({ hazards: [hazard, ...s.hazards] })),
  voteHazard: (id, vote) =>
    set((s) => ({
      hazardVotes: { ...s.hazardVotes, [id]: vote },
      hazards: s.hazards.map((h) =>
        h.id === id && vote === 'confirm' ? { ...h, confirmations: h.confirmations + 1 } : h,
      ),
    })),
  setWalk: (walk) => set({ walk }),
  setView: (view) => set({ view }),
  panelCollapsed: false,
  setPanelCollapsed: (panelCollapsed) => set({ panelCollapsed }),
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
