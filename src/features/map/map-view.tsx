import { LngLatBounds, Map as MapLibreMap, Marker, type PositionAnchor } from 'maplibre-gl'
import { Ambulance, LocateFixed, Minus, Plus, Siren } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DEMO_USER_LOCATION, LOST_PETS, PLACES } from '@/data/places'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { plural } from '@/lib/plural'
import { nearestAlwaysOpenClinic, type PlaceResult } from '@/lib/filters'
import { useMapStore } from '@/store/map-store'
import { applyBrandTheme, BASEMAP_STYLE_URL } from './brand-style'
import { configureMaplibreWorker } from './maplibre-worker'
import { LostPin, PlacePin, UserDot } from './pins'

/** Если стиль подложки не пришёл за это время, показываем сообщение, а не пустой экран */
const BASEMAP_TIMEOUT_MS = 12_000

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
  /** Шторка развёрнута на весь экран: кнопки действий прячем */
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
  const mode = useMapStore((s) => s.mode)
  const recenterTick = useMapStore((s) => s.recenterTick)
  const select = useMapStore((s) => s.select)
  const hover = useMapStore((s) => s.hover)
  const selectLost = useMapStore((s) => s.selectLost)
  const toggleLost = useMapStore((s) => s.toggleLost)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)

  // 1. Создаём карту один раз
  useEffect(() => {
    let disposed = false
    let instance: MapLibreMap | null = null
    // Ошибка подложки — только если не пришёл сам стиль. Отдельные тайлы и иконки могут падать без последствий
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
          style: BASEMAP_STYLE_URL,
          center: [DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat],
          zoom: 14.3,
          minZoom: 9,
          maxZoom: 18.5,
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        })
        instance = current
        current.touchZoomRotate.disableRotation()
        current.on('style.load', () => {
          styleArrived = true
          applyBrandTheme(current)
          setBasemap('ready')
        })
        current.on('error', () => {
          if (!styleArrived) setBasemap('error')
        })
        current.on('click', (event) => {
          // Клик по маркеру всплывает до карты: его не считаем кликом «мимо»
          const target = event.originalEvent.target
          if (target instanceof Element && target.closest('.maplibregl-marker')) return
          useMapStore.getState().select(null)
          useMapStore.getState().selectLost(null)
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

  // 2. Привязываем DOM-контейнеры маркеров к карте. Содержимое рисует React через порталы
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
      if (place) placeMarkers.set(slot.id, attach(slot, place.lon, place.lat, 'bottom', -8))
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

  // 3. Выбранный и наведённый маркер — поверх соседей
  useEffect(() => {
    for (const [id, marker] of placeMarkersRef.current) {
      if (id === selectedId) marker.addClassName('marker-top')
      else marker.removeClassName('marker-top')
      if (id === hoveredId) marker.addClassName('marker-hover')
      else marker.removeClassName('marker-hover')
    }
  }, [map, selectedId, hoveredId])

  // 4. Камера: к выбранному месту, с поправкой на шторку на телефоне
  useEffect(() => {
    if (!map) return
    const target =
      PLACES.find((p) => p.id === selectedId) ?? LOST_PETS.find((p) => p.id === selectedLostId)
    if (!target) return
    // На телефоне ставим точку в центр видимой части карты: между шапкой и шторкой
    const viewport = window.innerHeight
    const offsetY = isDesktop
      ? 0
      : topInset + (viewport - topInset - bottomInset) / 2 - viewport / 2
    map.easeTo({
      center: [target.lon, target.lat],
      zoom: Math.max(map.getZoom(), 15.2),
      offset: [0, Math.round(offsetY)],
      duration: 600,
    })
  }, [map, selectedId, selectedLostId, isDesktop, topInset, bottomInset])

  useEffect(() => {
    if (!map || recenterTick === 0) return
    map.easeTo({
      center: [DEMO_USER_LOCATION.lon, DEMO_USER_LOCATION.lat],
      zoom: 15,
      duration: 600,
    })
  }, [map, recenterTick])

  // 5. Режим «к прививке»: показываем ближайшие клиники и пользователя целиком
  const topResultIds = results
    .slice(0, 4)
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
    map.fitBounds(bounds, {
      padding: isDesktop
        ? { top: 110, bottom: 90, left: 70, right: 110 }
        : { top: topInset + 70, bottom: bottomInset + 40, left: 40, right: 60 },
      maxZoom: 15.5,
      duration: 700,
    })
  }, [map, mode, topResultIds, topInset, bottomInset, isDesktop])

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
  const fabBottom = isDesktop ? 24 : bottomInset + 12
  const controlsTop = isDesktop ? 20 : topInset + 8

  return (
    <div className="relative h-full w-full overflow-hidden bg-paper">
      {/* Только h-full: CSS MapLibre вне слоёв Tailwind и задаёт .maplibregl-map position: relative */}
      <div ref={containerRef} className="h-full w-full" aria-label="Карта мест для питомцев" />

      {basemap === 'loading' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="rounded-full bg-surface px-4 py-2 text-[14px] text-grey shadow-float">
            Загружаем карту…
          </span>
        </div>
      )}
      {basemap === 'error' && (
        <div
          role="alert"
          className="absolute left-1/2 z-10 w-[min(420px,calc(100%-24px))] -translate-x-1/2 rounded-2xl bg-surface p-4 text-[14px] shadow-float"
          style={{ top: controlsTop + 56 }}
        >
          <p className="font-semibold">Подложка карты не загрузилась</p>
          <p className="mt-1 text-grey">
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

      {/* SOS-слой */}
      <div className="absolute right-3 z-10" style={{ top: controlsTop }}>
        <button
          type="button"
          onClick={toggleLost}
          aria-pressed={showLost}
          aria-label={`${lostLabel}. ${showLost ? 'Скрыть' : 'Показать'} на карте`}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold shadow-float transition-colors ${
            showLost ? 'bg-sos text-white' : 'bg-surface text-ink hover:bg-paper'
          }`}
        >
          <Siren size={17} aria-hidden />
          {/* На телефоне места мало: только счётчик */}
          <span aria-hidden>{isDesktop ? lostLabel : LOST_PETS.length}</span>
        </button>
      </div>

      {/* Масштаб и «где я». На телефоне масштаб жестом, поэтому только «где я» */}
      <div
        className="absolute right-3 z-10 flex flex-col overflow-hidden rounded-2xl bg-surface shadow-float"
        style={{ top: controlsTop + 56 }}
      >
        {isDesktop && (
          <>
            <MapButton label="Приблизить" onClick={() => map?.zoomIn()}>
              <Plus size={18} aria-hidden />
            </MapButton>
            <MapButton label="Отдалить" onClick={() => map?.zoomOut()}>
              <Minus size={18} aria-hidden />
            </MapButton>
          </>
        )}
        <MapButton label="Показать, где я" onClick={() => useMapStore.getState().recenter()}>
          <LocateFixed size={18} aria-hidden />
        </MapButton>
      </div>

      {/* Быстрые действия */}
      {!hideFabs && (
        <div
          className="absolute right-3 z-10 flex flex-col items-end gap-2 transition-[bottom] duration-300"
          style={{ bottom: fabBottom }}
        >
          <button
            type="button"
            onClick={focusNearestEmergency}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold text-[#b4262b] shadow-float hover:bg-sos-tint"
          >
            <Ambulance size={18} aria-hidden />
            Срочно 24/7
          </button>
          <button
            type="button"
            onClick={() => openDialog('add-place')}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white shadow-float hover:bg-brand-strong"
          >
            <Plus size={19} aria-hidden />
            Добавить место
          </button>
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
      className="grid size-10 place-items-center border-b border-line text-ink-soft last:border-b-0 hover:bg-paper"
    >
      {children}
    </button>
  )
}
