import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, VACCINATION_SERVICE } from '@/lib/filters'
import { useMapStore } from './map-store'

const initial = useMapStore.getState()

beforeEach(() => {
  useMapStore.setState(initial, true)
})

describe('срочный режим', () => {
  it('открывает клинику без рекламы и выходит при закрытии карточки', () => {
    useMapStore.getState().openUrgent('clinic-24')
    expect(useMapStore.getState()).toMatchObject({ mode: 'urgent', selectedId: 'clinic-24' })

    useMapStore.getState().select(null)
    expect(useMapStore.getState()).toMatchObject({ mode: 'browse', selectedId: null })
  })

  it('переход к другому месту выключает срочный режим', () => {
    useMapStore.getState().openUrgent('clinic-24')
    useMapStore.getState().select('clinic-drug')
    expect(useMapStore.getState().mode).toBe('browse')
  })

  it('из подбора к прививке сбрасывает фильтр по услуге', () => {
    useMapStore.getState().startVaccineMode()
    useMapStore.getState().openUrgent('clinic-24')
    expect(useMapStore.getState().filters).toEqual(DEFAULT_FILTERS)
  })
})

describe('подбор к прививке: выход', () => {
  it('переход в другую категорию выключает подбор и снимает фильтр по услуге', () => {
    useMapStore.getState().startVaccineMode()
    useMapStore.getState().setFilter('category', 'park')
    const { mode, filters } = useMapStore.getState()
    expect(mode).toBe('browse')
    expect(filters).toMatchObject({ category: 'park', service: null })
  })

  it('другие фильтры подбор не выключают', () => {
    useMapStore.getState().startVaccineMode()
    useMapStore.getState().setFilter('openNow', true)
    expect(useMapStore.getState().mode).toBe('vaccine')
  })
})

describe('подбор к прививке', () => {
  it('фильтрует клиники по услуге, а не по партнёрству', () => {
    useMapStore.getState().startVaccineMode()
    const { mode, filters } = useMapStore.getState()
    expect(mode).toBe('vaccine')
    expect(filters).toMatchObject({
      category: 'clinic',
      service: VACCINATION_SERVICE,
      partnersOnly: false,
    })
  })
})
