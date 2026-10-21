import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  type PaddingOptions,
  type PositionAnchor,
} from 'maplibre-gl'
import {
  Ambulance,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Plus,
  Siren,
  TriangleAlert,
  Sun,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DEMO_USER_LOCATION, LOST_PETS, PLACES } from '@/data/places'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { plural } from '@/lib/plural'
import { nearestAlwaysOpenClinic, type PlaceResult } from '@/lib/filters'
import { useMapStore } from '@/store/map-store'
import { configureMaplibreWorker } from './maplibre-worker'
import { createMapStyle } from './petsplace-style'
import { syncOverlays } from './overlays'
import { createHazardElement, createWalkStopElement } from './dom-markers'
import { LostPin, PlacePin, UserDot } from './pins'

/** Если стиль подложки не пришёл за это время, показываем сообщение, а не пустой экран */
const BASEMAP_TIMEOUT_MS = 12_000
/** Ниже этого зума пины превращаются в точки */
const FAR_ZOOM = 13.6
/** Ширина плавающей панели на десктопе вместе с отступами: карта центрируется правее неё */
export const DESKTOP_PANEL_INSET = 16 + 400 + 16

interface MarkerSlot {
  id: string
  element: HTMLElement
}

type BasemapState = 'loading' | 'ready' | 'error'

function createMarkerSlots() {
  const slot = (id: string): MarkerSlot => ({ id, element: document.createElement('div') })
  return {
    places: PLACES.map((p) => slot(p.id)),
    lost: LOST_PETS.map((p) => slot(p.id)),
    user: slot('user'),
  }
}

interface MapViewProps {
  results: PlaceResult[]
  isDesktop: boolean
  /** Сколько пикселей снизу занято шторкой на телефоне */
  bottomInset: number
  /** Сколько пикселей сверху занято поиском и чипсами на телефоне */
  topInset: number
  /** Шторка развёрнута: кнопки действий прячем */
  hideFabs: boolean
}

export function MapView({ results, isDesktop, bottomInset, topInset, hideFabs }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [basemap, setBasemap] = useState<BasemapState>('loading')
  // DOM-контейнеры маркеров создаём один раз; к карте их привязывает эффект ниже
  const [slots] = useState(createMarkerSlots)
  const placeMarkersRef = useRef(new Map<string, Marker>())

  const selectedId = useMapStore((s) => s.selectedId)
  const hoveredId = useMapStore((s) => s.hoveredId)
  const selectedLostId = useMapStore((s) => s.selectedLostId)
  const showLost = useMapStore((s) => s.showLost)
  const hazards = useMapStore((s) => s.hazards)
  const showHazards = useMapStore((s) => s.showHazards)
  const selectedHazardId = useMapStore((s) => s.selectedHazardId)
  const walk = useMapStore((s) => s.walk)
  const toggleHazards = useMapStore((s) => s.toggleHazards)
  // Актуальные данные слоёв: нужны и в обработчике смены стиля, который живёт дольше рендера
  const overlaysRef = useRef({ route: walk?.route ?? null, hazards: showHazards ? hazards : [] })
  const mode = useMapStore((s) => s.mode)
  const theme = useMapStore((s) => s.theme)
  const panelCollapsed = useMapStore((s) => s.panelCollapsed)
  const recenterTick = useMapStore((s) => s.recenterTick)
  const select = useMapStore((s) => s.select)
  const hover = useMapStore((s) => s.hover)
  const selectLost = useMapStore((s) => s.selectLost)
  const toggleLost = useMapStore((s) => s.toggleLost)
  const toggleTheme = useMapStore((s) => s.toggleTheme)
  const sheet = useMapStore((s) => s.sheet)
  const setSheet = useMapStore((s) => s.setSheet)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)

  // Видимая часть карты: правее панели на десктопе, между шапкой и шторкой на телефоне
  const viewPadding: PaddingOptions = isDesktop
    ? { left: panelCollapsed ? 0 : DESKTOP_PANEL_INSET, right: 0, top: 0, bottom: 0 }
    : { left: 0, right: 0, top: topInset, bottom: bottomInset }

  // 1. Создаём карту один раз
  useEffect(() => {
    let disposed = false
    let instance: MapLibreMap | null = null
    // Ошибка подложки — только если не пришёл сам стиль. Отдельные тайлы могут падать без последствий
    let styleArrived = false
    const timeout = window.setTimeout(() => {
      if (!styleArrived) setBasemap((state) => (state === 'loading' ? 'error' : state))
    }, BASEMAP_TIMEOUT_MS)

    configureMaplibreWorker()
      .then(() => {
        const container = containerRef.current
        if (disposed || !container) return
        const current = new MapLibreMap({
          container,
          style: createMapStyle(useMapStore.getState().theme),
          center: [DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat],
          zoom: 15.1,
          minZoom: 10,
          maxZoom: 18.5,
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        })
        instance = current
        // В режиме разработки карта доступна из консоли и автотестов скриншотов
        if (import.meta.env.DEV) Object.assign(window, { __petsplaceMap: current })
        current.touchZoomRotate.disableRotation()
        const syncZoomClass = () =>
          container.classList.toggle('zoom-far', current.getZoom() < FAR_ZOOM)
        syncZoomClass()
        current.on('zoom', syncZoomClass)
        current.on('style.load', () => {
          // Смена темы пересоздаёт стиль: возвращаем наши слои поверх новой подложки
          syncOverlays(current, overlaysRef.current.route, overlaysRef.current.hazards)
          styleArrived = true
          setBasemap('ready')
        })
        current.on('error', (event) => {
          if (import.meta.env.DEV) console.warn('[map]', event.error)
          if (!styleArrived) setBasemap('error')
        })
        current.on('click', (event) => {
          // Клик по маркеру всплывает до карты: его не считаем кликом «мимо»
          const target = event.originalEvent.target
          if (target instanceof Element && target.closest('.maplibregl-marker')) return
          useMapStore.getState().select(null)
          useMapStore.getState().selectLost(null)
          useMapStore.getState().selectHazard(null)
        })
        setMap(current)
      })
      .catch(() => setBasemap('error'))

    return () => {
      disposed = true
      window.clearTimeout(timeout)
      instance?.remove()
    }
  }, [])

  // 2. Тема: перерисовываем подложку, маркеры остаются на месте.
  // Стиль, с которым карта создана, не ставим повторно: иначе тайлы грузятся дважды
  const appliedThemeRef = useRef(useMapStore.getState().theme)
  useEffect(() => {
    if (!map || appliedThemeRef.current === theme) return
    appliedThemeRef.current = theme
    // Без diff: свои слои вернёт обработчик style.load, а diff удалил бы их молча
    map.setStyle(createMapStyle(theme), { diff: false })
  }, [map, theme])

  // 3. Центр карты — в видимой части: правее панели на десктопе, между шапкой и шторкой на телефоне.
  // Когда шторка меняет высоту, карта плавно досдвигается, а не прячет точку под списком
  const { left: padLeft, top: padTop, bottom: padBottom } = viewPadding
  useEffect(() => {
    if (!map) return
    map.easeTo({
      padding: { left: padLeft, right: 0, top: padTop, bottom: padBottom },
      duration: 350,
    })
  }, [map, padLeft, padTop, padBottom])

  // 4. Привязываем DOM-контейнеры маркеров к карте. Содержимое рисует React через порталы
  useEffect(() => {
    if (!map) return
    const attach = (
      slot: MarkerSlot,
      lon: number,
      lat: number,
      anchor: PositionAnchor,
      offsetY: number,
    ) =>
      new Marker({ element: slot.element, anchor, offset: [0, offsetY] })
        .setLngLat([lon, lat])
        .addTo(map)

    const placeMarkers = new Map<string, Marker>()
    slots.places.forEach((slot, index) => {
      const place = PLACES[index]
      // Острие капли на 1,25 px выше низа элемента: обводка
      if (place) placeMarkers.set(slot.id, attach(slot, place.lon, place.lat, 'bottom', 1))
    })
    const others = [
      ...slots.lost.flatMap((slot, index) => {
        const pet = LOST_PETS[index]
        return pet ? [attach(slot, pet.lon, pet.lat, 'center', 0)] : []
      }),
      attach(slots.user, DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat, 'center', 0),
    ]
    placeMarkersRef.current = placeMarkers
    return () => {
      placeMarkersRef.current = new Map()
      for (const marker of [...placeMarkers.values(), ...others]) marker.remove()
    }
  }, [map, slots])

  // 4б. Зоны опасностей и линия прогулки
  useEffect(() => {
    overlaysRef.current = { route: walk?.route ?? null, hazards: showHazards ? hazards : [] }
    if (!map || !map.getLayer('background')) return
    try {
      syncOverlays(map, overlaysRef.current.route, overlaysRef.current.hazards)
    } catch {
      /* стиль ещё грузится — слои добавит обработчик style.load */
    }
  }, [map, walk, hazards, showHazards])

  // 4в. Метки опасностей: их добавляют пользователи, поэтому пересоздаём при изменении списка
  useEffect(() => {
    if (!map || !showHazards) return
    const markers = hazards.map((hazard) =>
      new Marker({
        element: createHazardElement(hazard, hazard.id === selectedHazardId, () =>
          useMapStore.getState().selectHazard(hazard.id),
        ),
      })
        .setLngLat([hazard.lon, hazard.lat])
        .addTo(map),
    )
    return () => markers.forEach((m) => m.remove())
  }, [map, hazards, showHazards, selectedHazardId])

  // 4г. Остановки прогулки и камера на весь круг
  useEffect(() => {
    if (!map || !walk) return
    const markers = walk.plan.stops.map((stop, index) =>
      // Сдвиг через offset, а не CSS translate: так MapLibre учитывает его в позиции
      new Marker({
        element: createWalkStopElement(index + 1, stop.name),
        anchor: 'center',
        offset: [16, -42],
      })
        .setLngLat([stop.lon, stop.lat])
        .addTo(map),
    )
    const bounds = new LngLatBounds()
    for (const c of walk.route.coordinates) bounds.extend(c)
    map.fitBounds(bounds, { padding: isDesktop ? 90 : 50, maxZoom: 16, duration: 700 })
    return () => markers.forEach((m) => m.remove())
  }, [map, walk, isDesktop])

  // 5. Выбранный и наведённый маркер — поверх соседей
  useEffect(() => {
    for (const [id, marker] of placeMarkersRef.current) {
      if (id === selectedId) marker.addClassName('marker-top')
      else marker.removeClassName('marker-top')
      if (id === hoveredId) marker.addClassName('marker-hover')
      else marker.removeClassName('marker-hover')
    }
  }, [map, selectedId, hoveredId])

  // 6. Камера: к выбранному месту, в центр видимой части карты
  useEffect(() => {
    if (!map) return
    const target =
      PLACES.find((p) => p.id === selectedId) ??
      LOST_PETS.find((p) => p.id === selectedLostId) ??
      useMapStore.getState().hazards.find((h) => h.id === selectedHazardId)
    if (!target) return
    map.easeTo({
      center: [target.lon, target.lat],
      zoom: Math.max(map.getZoom(), 15.4),
      padding: { left: padLeft, right: 0, top: padTop, bottom: padBottom },
      duration: 650,
    })
  }, [map, selectedId, selectedLostId, selectedHazardId, padLeft, padTop, padBottom])

  useEffect(() => {
    if (!map || recenterTick === 0) return
    map.easeTo({
      center: [DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat],
      zoom: 15.2,
      padding: { left: padLeft, right: 0, top: padTop, bottom: padBottom },
      duration: 650,
    })
  }, [map, recenterTick, padLeft, padTop, padBottom])

  // 7. Режим «к прививке»: показываем ближайшие клиники и пользователя целиком
  // На телефоне видимая часть карты над шторкой маленькая: показываем две ближайшие клиники
  const topResultIds = results
    .slice(0, isDesktop ? 4 : 2)
    .map((r) => r.place.id)
    .join(',')
  useEffect(() => {
    if (!map || mode !== 'vaccine' || !topResultIds) return
    const bounds = new LngLatBounds()
    bounds.extend([DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat])
    for (const id of topResultIds.split(',')) {
      const place = PLACES.find((p) => p.id === id)
      if (place) bounds.extend([place.lon, place.lat])
    }
    // Отступы fitBounds добавляются к padding карты, где уже учтены панель, шапка и шторка.
    // Ставим padding сразу: анимация из эффекта 3 могла не успеть доехать до новой высоты шторки
    map.setPadding({ left: padLeft, right: 0, top: padTop, bottom: padBottom })
    map.fitBounds(bounds, {
      padding: isDesktop
        ? { top: 120, bottom: 110, left: 90, right: 130 }
        : { top: 60, bottom: 40, left: 40, right: 64 },
      maxZoom: 15.6,
      duration: 750,
    })
  }, [map, mode, topResultIds, padLeft, padTop, padBottom, isDesktop])

  const visibleIds = new Set(results.map((r) => r.place.id))

  const focusNearestEmergency = () => {
    const clinic = nearestAlwaysOpenClinic(PLACES, DEMO_USER_LOCATION)
    if (!clinic) return
    select(clinic.id)
    pushToast({
      tone: 'info',
      title: `Круглосуточно: ${clinic.name}`,
      description: `${formatDistance(distanceMeters(DEMO_USER_LOCATION, clinic))} от вас · ${clinic.phone ?? ''}`,
    })
  }

  const lostLabel = `Ищут ${LOST_PETS.length} ${plural(LOST_PETS.length, ['питомца', 'питомцев', 'питомцев'])} рядом`
  const controlsTop = isDesktop ? 16 : topInset + 4

  return (
    <div className="relative h-full w-full overflow-hidden bg-paper">
      {/* Только h-full: CSS MapLibre вне слоёв Tailwind и задаёт .maplibregl-map position: relative */}
      <div ref={containerRef} className="h-full w-full" aria-label="Карта мест для питомцев" />

      {basemap === 'loading' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="glass rounded-full px-4 py-2 text-[14px] text-ink-2 shadow-2">
            Загружаем карту…
          </span>
        </div>
      )}
      {basemap === 'error' && (
        <div
          role="alert"
          className="absolute z-10 w-[min(400px,calc(100%-24px))] rounded-lg bg-surface p-4 text-[14px] shadow-3"
          style={
            isDesktop
              ? { top: 16, left: DESKTOP_PANEL_INSET + 16 }
              : { top: controlsTop + 60, left: 12 }
          }
        >
          <p className="font-semibold">Подложка карты не загрузилась</p>
          <p className="mt-1 text-ink-2">
            Места и фильтры работают. Проверьте интернет или откройте демо по ссылке Vercel.
          </p>
        </div>
      )}

      {/* Порталы маркеров */}
      {slots.places.map((slot) => {
        const place = PLACES.find((p) => p.id === slot.id)
        if (!place || !visibleIds.has(place.id)) return null
        return createPortal(
          <PlacePin
            place={place}
            selected={selectedId === place.id}
            hovered={hoveredId === place.id}
            dimmed={mode === 'vaccine' && !place.partner && selectedId !== place.id}
            onSelect={() => select(place.id)}
            onHover={(isHovered) => hover(isHovered ? place.id : null)}
          />,
          slot.element,
          slot.id,
        )
      })}
      {showLost &&
        slots.lost.map((slot) => {
          const pet = LOST_PETS.find((p) => p.id === slot.id)
          if (!pet) return null
          return createPortal(
            <LostPin
              pet={pet}
              selected={selectedLostId === pet.id}
              onSelect={() => selectLost(pet.id)}
            />,
            slot.element,
            slot.id,
          )
        })}
      {createPortal(<UserDot />, slots.user.element)}

      {/* Правый верхний угол: пропавшие питомцы и управление картой */}
      <div
        className="absolute right-3 z-10 flex flex-col items-end gap-2 lg:right-4"
        style={{ top: controlsTop }}
      >
        <button
          type="button"
          onClick={toggleLost}
          aria-pressed={showLost}
          aria-label={`${lostLabel}. ${showLost ? 'Скрыть' : 'Показать'} на карте`}
          className={`press inline-flex h-10 items-center gap-2 rounded-full pr-4 pl-3 text-[14px] font-semibold shadow-2 ${
            showLost ? 'bg-sos text-white' : 'glass text-ink hairline'
          }`}
        >
          <Siren size={17} strokeWidth={1.75} aria-hidden />
          <span aria-hidden className="nums">
            {isDesktop ? lostLabel : LOST_PETS.length}
          </span>
        </button>
        <div className="glass hairline flex flex-col overflow-hidden rounded-md shadow-2">
          {isDesktop && (
            <>
              <MapButton label="Приблизить" onClick={() => map?.zoomIn()}>
                <Plus size={18} strokeWidth={1.75} aria-hidden />
              </MapButton>
              <MapButton label="Отдалить" onClick={() => map?.zoomOut()}>
                <Minus size={18} strokeWidth={1.75} aria-hidden />
              </MapButton>
            </>
          )}
          {!isDesktop && (
            <MapButton
              label={sheet === 'hidden' ? 'Показать список' : 'Карта на весь экран'}
              onClick={() => setSheet(sheet === 'hidden' ? 'peek' : 'hidden')}
            >
              {sheet === 'hidden' ? (
                <Minimize2 size={18} strokeWidth={1.75} aria-hidden />
              ) : (
                <Maximize2 size={18} strokeWidth={1.75} aria-hidden />
              )}
            </MapButton>
          )}
          <MapButton
            label={showHazards ? 'Скрыть опасности' : 'Показать опасности'}
            onClick={toggleHazards}
          >
            <TriangleAlert
              size={18}
              strokeWidth={1.75}
              className={showHazards ? 'text-[#c98a12]' : ''}
              aria-hidden
            />
          </MapButton>
          <MapButton label="Показать, где я" onClick={() => useMapStore.getState().recenter()}>
            <LocateFixed size={18} strokeWidth={1.75} aria-hidden />
          </MapButton>
          <MapButton
            label={theme === 'dark' ? 'Дневная карта' : 'Ночная карта'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? (
              <Sun size={18} strokeWidth={1.75} aria-hidden />
            ) : (
              <Moon size={18} strokeWidth={1.75} aria-hidden />
            )}
          </MapButton>
        </div>
      </div>

      {/* Быстрые действия. На телефоне «Добавить место» живёт в шторке */}
      {!hideFabs && (
        <div
          className={`absolute z-10 flex items-end gap-2 transition-[bottom] duration-300 ease-out ${
            isDesktop ? 'right-4 flex-col' : 'right-3 left-3 justify-between'
          }`}
          style={{ bottom: isDesktop ? 28 : bottomInset + 12 }}
        >
          <button
            type="button"
            onClick={focusNearestEmergency}
            className="press glass hairline inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-sos-text shadow-2"
          >
            <Ambulance size={18} strokeWidth={1.75} aria-hidden />
            Срочно 24/7
          </button>
          {isDesktop && (
            <button
              type="button"
              onClick={() => openDialog('add-place')}
              className="press inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-semibold text-on-primary shadow-3 hover:bg-primary-hover"
            >
              <Plus size={19} strokeWidth={2} aria-hidden />
              Добавить место
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface MapButtonProps {
  label: string
  onClick: () => void
  children: ReactNode
}

function MapButton({ label, onClick, children }: MapButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center border-b border-line text-ink-2 transition-colors last:border-b-0 hover:bg-surface-2 hover:text-ink"
    >
      {children}
    </button>
  )
}
