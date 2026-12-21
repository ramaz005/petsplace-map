import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useMapStore } from '@/store/map-store'
import { MapView } from './map-view'
import { configureMaplibreWorker } from './maplibre-worker'

vi.mock('./maplibre-worker', () => ({ configureMaplibreWorker: vi.fn() }))

it('после сбоя запускает новую попытку без сброса фильтров и выбранного места', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const configure = vi.mocked(configureMaplibreWorker)
  configure.mockRejectedValueOnce(new Error('Worker unavailable'))
  configure.mockImplementationOnce(() => new Promise<void>(() => {}))
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  useMapStore.getState().setFilter('category', 'park')
  useMapStore.getState().setFilter('fencedOnly', true)
  useMapStore.getState().setFilter('query', 'Марьинская')
  useMapStore.getState().select('selected-place')
  const filters = useMapStore.getState().filters

  try {
    await act(async () => {
      root.render(<MapView results={[]} isDesktop bottomInset={0} topInset={0} hideFabs />)
    })
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Подложка карты не загрузилась',
    )
    const retry = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Повторить загрузку',
    )
    expect(retry).toBeDefined()

    await act(async () => retry?.click())

    expect(configure).toHaveBeenCalledTimes(2)
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Загружаем карту')
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(useMapStore.getState().filters).toBe(filters)
    expect(useMapStore.getState().selectedId).toBe('selected-place')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    useMapStore.setState(useMapStore.getInitialState())
    vi.unstubAllGlobals()
  }
})
