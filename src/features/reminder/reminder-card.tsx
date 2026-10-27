import { ArrowRight, Syringe, X } from 'lucide-react'
import { DEMO_USER_LOCATION, PLACES } from '@/data/places'
import { countClinicsWithService, VACCINATION_SERVICE } from '@/lib/filters'
import { CLINICS, DAYS, plural } from '@/lib/plural'
import { useActivePet, useMapStore } from '@/store/map-store'

/** Радиус для подсказки «сколько клиник рядом»: 2 км — около 25 минут пешком */
const NEARBY_RADIUS_M = 2000

/**
 * Связка календаря прививок и карты — главная фишка PetsPlace:
 * напоминание ведёт сразу к клиникам, где прививают.
 * В напоминании нет рекламы и скидок: напоминание — забота о питомце, а не баннер.
 * Реклама здесь быстро приучает пользователя игнорировать уведомления.
 */
export function ReminderCard() {
  const pet = useActivePet()
  const mode = useMapStore((s) => s.mode)
  const startVaccineMode = useMapStore((s) => s.startVaccineMode)
  const exitVaccineMode = useMapStore((s) => s.exitVaccineMode)
  const { title, inDays } = pet.nextVaccine
  const nearby = countClinicsWithService(
    PLACES,
    DEMO_USER_LOCATION,
    VACCINATION_SERVICE,
    NEARBY_RADIUS_M,
  )

  if (mode === 'vaccine') {
    return (
      <section
        aria-label="Подбор клиники к прививке"
        className="animate-rise rounded-lg bg-brand-tint p-4 ring-1 ring-brand/40"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
            <Syringe size={18} strokeWidth={1.75} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold tracking-[0.1em] text-brand-text uppercase">
              Подбор клиники · {pet.name}
            </p>
            <p className="mt-1 text-[17px] leading-snug font-semibold text-balance">{title}</p>
            <p className="mt-1.5 text-[13px] text-ink-2">
              Только клиники, где делают прививки. Ближе — выше, место в списке не продаётся
            </p>
          </div>
          <button
            type="button"
            onClick={exitVaccineMode}
            aria-label="Выйти из подбора клиник"
            className="press grid size-8 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface"
          >
            <X size={17} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-label="Ближайшая прививка"
      className="grain relative overflow-hidden rounded-lg bg-[linear-gradient(155deg,oklch(40%_0.085_135),oklch(30%_0.07_138))] p-5 text-white shadow-2"
    >
      {/* Мягкое свечение фирменного зелёного: единственный «яркий» элемент панели */}
      <span
        className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-[radial-gradient(closest-side,oklch(76%_0.17_128/0.55),transparent)]"
        aria-hidden
      />
      <div className="relative flex items-end gap-4">
        <span className="nums text-[64px] leading-[0.82] font-semibold tracking-[-0.05em]">
          {inDays}
        </span>
        <span className="pb-0.5">
          <span className="block text-[13px] text-white/70">
            {plural(inDays, DAYS)} до прививки {pet.nameGenitive}
          </span>
          <span className="mt-0.5 block text-[17px] leading-tight font-semibold text-balance">
            {title}
          </span>
        </span>
      </div>
      <div className="relative mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={startVaccineMode}
          className="press inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-[oklch(30%_0.07_138)] hover:bg-[oklch(96%_0.03_125)]"
        >
          Клиники рядом
          <ArrowRight size={16} strokeWidth={2} aria-hidden />
        </button>
        {nearby > 0 && (
          <span className="nums text-right text-[12px] leading-tight text-white/60">
            {nearby} {plural(nearby, CLINICS)} с прививками
            <br />
            до {NEARBY_RADIUS_M / 1000}&nbsp;км от вас
          </span>
        )}
      </div>
    </section>
  )
}
