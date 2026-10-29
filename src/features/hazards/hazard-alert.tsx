import { ChevronRight, TriangleAlert } from 'lucide-react'
import { HAZARD_META } from '@/data/hazards'
import { DEMO_USER_LOCATION } from '@/data/places'
import { formatDistance } from '@/lib/geo'
import { formatHoursAgo, hazardsNear } from '@/lib/hazards'
import { useMapStore } from '@/store/map-store'

/** Радиус, в котором предупреждаем об опасности в списке */
const ALERT_RADIUS_M = 800

/** Предупреждение вверху списка: ближайшая опасность рядом с пользователем */
export function HazardAlert() {
  const hazards = useMapStore((s) => s.hazards)
  const selectHazard = useMapStore((s) => s.selectHazard)
  const openDialog = useMapStore((s) => s.openDialog)
  const near = hazardsNear(DEMO_USER_LOCATION, hazards, ALERT_RADIUS_M)
  const first = near[0]

  if (!first) {
    return (
      <button
        type="button"
        onClick={() => openDialog('report-hazard')}
        className="flex items-center gap-2 text-left text-[13px] font-medium text-ink-3 hover:text-ink"
      >
        <TriangleAlert size={14} strokeWidth={1.9} aria-hidden />
        Видите опасность для питомцев? Сообщите соседям
      </button>
    )
  }

  const meta = HAZARD_META[first.hazard.kind]
  return (
    <div className="flex items-stretch gap-1 rounded-md bg-sos-tint">
      <button
        type="button"
        onClick={() => selectHazard(first.hazard.id)}
        className="press flex min-w-0 flex-1 items-center gap-3 rounded-md py-2.5 pr-2 pl-3 text-left"
      >
        <span
          className="grid size-8 shrink-0 rotate-45 place-items-center rounded-[9px] text-white"
          style={{ background: meta.color }}
        >
          <TriangleAlert size={15} strokeWidth={2.2} className="-rotate-45" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="line-clamp-2 text-[14px] font-semibold text-sos-text">
            Рядом: {meta.label.toLowerCase()}
          </span>
          <span className="nums block truncate text-[12px] text-ink-2">
            {first.hazard.demo && 'Пример · '}
            {formatDistance(first.distance)} · {formatHoursAgo(first.hazard.hoursAgo)} · подтвердили{' '}
            {first.hazard.confirmations}
            {near.length > 1 && ` · ещё ${near.length - 1}`}
          </span>
        </span>
        <ChevronRight size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" aria-hidden />
      </button>
    </div>
  )
}
