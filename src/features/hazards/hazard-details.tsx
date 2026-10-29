import { Ambulance, Check, ChevronLeft, ChevronRight, Share2, TriangleAlert, X } from 'lucide-react'
import { HAZARD_META } from '@/data/hazards'
import { DEMO_USER_LOCATION, PLACES } from '@/data/places'
import type { Hazard } from '@/data/types'
import { nearestAlwaysOpenClinic } from '@/lib/filters'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { formatHoursAgo, isHazardActive } from '@/lib/hazards'
import { useMapStore } from '@/store/map-store'

/** Карточка опасности: что случилось, как защитить питомца, подтвердить или снять отметку */
export function HazardDetails({ hazard }: { hazard: Hazard }) {
  const selectHazard = useMapStore((s) => s.selectHazard)
  const openUrgent = useMapStore((s) => s.openUrgent)
  const vote = useMapStore((s) => s.hazardVotes[hazard.id])
  const voteHazard = useMapStore((s) => s.voteHazard)
  const pushToast = useMapStore((s) => s.pushToast)
  const meta = HAZARD_META[hazard.kind]
  const distance = distanceMeters(DEMO_USER_LOCATION, hazard)
  const clinic = nearestAlwaysOpenClinic(PLACES, DEMO_USER_LOCATION)

  const share = async () => {
    const text = `Осторожно: ${meta.label.toLowerCase()} — ${hazard.note}. Карта PetsPlace`
    try {
      await navigator.clipboard.writeText(text)
      pushToast({
        tone: 'success',
        title: 'Предупреждение скопировано',
        description: 'Перешлите в чат дома или района',
      })
    } catch {
      pushToast({ tone: 'info', title: 'Не удалось скопировать', description: text })
    }
  }

  const onVote = (value: 'confirm' | 'gone') => {
    voteHazard(hazard.id, value)
    pushToast({
      tone: 'success',
      title:
        value === 'confirm'
          ? 'Спасибо, подтверждение учтено'
          : 'Спасибо, проверим и снимем отметку',
    })
  }

  return (
    <article className="animate-rise" aria-labelledby="hazard-title">
      <button
        type="button"
        onClick={() => selectHazard(null)}
        className="press -ml-2 inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
      >
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
        Все места
      </button>

      <HazardSwitcher current={hazard} />

      <div className="mt-4 flex items-start gap-3.5">
        <span
          className="mt-1 grid size-11 shrink-0 rotate-45 place-items-center rounded-[12px] text-white shadow-2"
          style={{ background: meta.color }}
        >
          <TriangleAlert size={20} strokeWidth={2.1} className="-rotate-45" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
            {hazard.demo && 'Пример · '}
            {hazard.pending ? 'На проверке' : `Подтвердили ${hazard.confirmations}`} ·{' '}
            {formatHoursAgo(hazard.hoursAgo)}
          </p>
          <h2
            id="hazard-title"
            className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.02em]"
          >
            {meta.label}
          </h2>
          <p className="nums mt-1 text-[13px] text-ink-2">
            {formatDistance(distance)} от вас · зона {hazard.radiusM}&nbsp;м
          </p>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{hazard.note}</p>

      <section className="mt-4 rounded-lg bg-surface-2 p-4">
        <h3 className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
          Что делать
        </h3>
        <ul className="mt-2 flex flex-col gap-1.5 text-[14px] leading-snug">
          {meta.tips.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span
                className="mt-[7px] size-1.5 shrink-0 rounded-full"
                style={{ background: meta.color }}
              />
              {tip}
            </li>
          ))}
        </ul>
        {hazard.kind === 'poison' && clinic && (
          <button
            type="button"
            onClick={() => openUrgent(clinic.id)}
            className="press mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-sos px-4 text-[14px] font-semibold text-white"
          >
            <Ambulance size={17} strokeWidth={1.75} aria-hidden />
            {clinic.name} · 24/7
          </button>
        )}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={Boolean(vote)}
          onClick={() => onVote('confirm')}
          className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[14px] font-semibold text-surface disabled:opacity-50"
        >
          <Check size={17} strokeWidth={2} aria-hidden />
          {vote === 'confirm' ? 'Подтверждено' : 'Подтверждаю'}
        </button>
        <button
          type="button"
          disabled={Boolean(vote)}
          onClick={() => onVote('gone')}
          className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-surface-2 text-[14px] font-semibold disabled:opacity-50"
        >
          <X size={17} strokeWidth={2} aria-hidden />
          {vote === 'gone' ? 'Отправлено' : 'Уже убрали'}
        </button>
      </div>
      <button
        type="button"
        onClick={share}
        className="press mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-ink-2 hover:bg-surface-2"
      >
        <Share2 size={16} strokeWidth={1.75} aria-hidden />
        Предупредить соседей
      </button>
    </article>
  )
}

/**
 * Переключатель между всеми опасностями рядом: ближние первыми.
 * Стрелки ходят по кругу, карта сама перелетает к выбранной метке.
 */
function HazardSwitcher({ current }: { current: Hazard }) {
  const hazards = useMapStore((s) => s.hazards)
  const selectHazard = useMapStore((s) => s.selectHazard)
  const list = hazards
    .filter(isHazardActive)
    .map((h) => ({ hazard: h, distance: distanceMeters(DEMO_USER_LOCATION, h) }))
    .sort((a, b) => a.distance - b.distance)
  const index = list.findIndex((item) => item.hazard.id === current.id)
  if (list.length < 2 || index < 0) return null
  const go = (step: 1 | -1) => {
    const next = list[(index + step + list.length) % list.length]
    if (next) selectHazard(next.hazard.id)
  }

  return (
    <nav aria-label="Опасности рядом" className="mt-3">
      <div className="flex items-center justify-between">
        <span className="nums text-[12px] font-semibold tracking-[0.1em] text-ink-3 uppercase">
          Опасность {index + 1} из {list.length}
        </span>
        <span className="flex gap-1">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Предыдущая опасность"
            className="press grid size-8 place-items-center rounded-full bg-surface-2 text-ink-2 hover:text-ink"
          >
            <ChevronLeft size={16} strokeWidth={1.9} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Следующая опасность"
            className="press grid size-8 place-items-center rounded-full bg-surface-2 text-ink-2 hover:text-ink"
          >
            <ChevronRight size={16} strokeWidth={1.9} aria-hidden />
          </button>
        </span>
      </div>
      <ul className="no-scrollbar -mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5">
        {list.map(({ hazard, distance }) => {
          const active = hazard.id === current.id
          return (
            <li key={hazard.id} className="shrink-0">
              <button
                type="button"
                aria-current={active}
                onClick={() => selectHazard(hazard.id)}
                className={`press nums inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ${
                  active ? 'bg-ink text-surface' : 'bg-surface-2 text-ink-2 hover:text-ink'
                }`}
              >
                <span
                  className="size-[7px] rounded-full"
                  style={{ background: HAZARD_META[hazard.kind].color }}
                  aria-hidden
                />
                {HAZARD_META[hazard.kind].short} · {formatDistance(distance)}
                {hazard.pending && <span className="opacity-70">· на проверке</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
