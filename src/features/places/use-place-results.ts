import { DEMO_USER_LOCATION, PLACES } from '@/data/places'
import { countByCategory, filterPlaces, type FilterContext } from '@/lib/filters'
import { useMoscowMinutes } from '@/lib/use-moscow-minutes'
import { useActivePet, useMapStore } from '@/store/map-store'

/** Отфильтрованные места и счётчики — общий источник для списка и карты */
export function usePlaceResults() {
  const filters = useMapStore((s) => s.filters)
  const mode = useMapStore((s) => s.mode)
  const favorites = useMapStore((s) => s.favorites)
  const pet = useActivePet()
  const minutes = useMoscowMinutes()

  const ctx: FilterContext = {
    pet,
    minutes,
    origin: DEMO_USER_LOCATION,
    partnersFirst: mode === 'vaccine',
    favorites,
  }

  return {
    results: filterPlaces(PLACES, filters, ctx),
    counts: countByCategory(PLACES, filters, ctx),
    minutes,
  }
}
