import { ArrowRight, Star, Syringe, X } from 'lucide-react'
import { DAYS, plural } from '@/lib/plural'
import { useActivePet, useMapStore } from '@/store/map-store'

/**
 * Связка календаря прививок и карты — главная фишка PetsPlace:
 * напоминание ведёт сразу к подходящим клиникам, партнёры первыми.
 */
export function ReminderCard() {
  const pet = useActivePet()
  const mode = useMapStore((s) => s.mode)
  const startVaccineMode = useMapStore((s) => s.startVaccineMode)
  const exitVaccineMode = useMapStore((s) => s.exitVaccineMode)
  const { title, inDays } = pet.nextVaccine
  const when = `Через ${inDays} ${plural(inDays, DAYS)}`

  if (mode === 'vaccine') {
    return (
      <section
        aria-label="Подбор клиники к прививке"
        className="rounded-3xl border-2 border-brand bg-brand-tint p-4"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand text-white">
            <Syringe size={19} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-brand-dark">
              Подбор клиники к прививке {pet.nameGenitive}
            </p>
            <p className="mt-0.5 font-display text-[17px] leading-snug font-semibold">{title}</p>
            <p className="mt-1.5 text-[13px] text-ink-soft">
              <Star
                size={13}
                className="mr-1 inline-block align-[-2px] text-partner"
                fill="currentColor"
                aria-hidden
              />
              Партнёры PetsPlace первыми, с их предложениями
            </p>
          </div>
          <button
            type="button"
            onClick={exitVaccineMode}
            aria-label="Выйти из подбора клиник"
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white"
          >
            <X size={17} aria-hidden />
          </button>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-label="Ближайшая прививка"
      className="relative overflow-hidden rounded-3xl bg-[linear-gradient(140deg,#86c232_0%,#5e9a12_100%)] p-4 text-white shadow-[0_14px_28px_-18px_rgb(60_110_10/0.9)]"
    >
      <span
        className="pointer-events-none absolute -top-10 -right-8 size-36 rounded-full bg-white/10"
        aria-hidden
      />
      <p className="text-[12px] font-semibold tracking-[0.08em] text-white/85 uppercase">
        {when} · прививка {pet.nameGenitive}
      </p>
      <p className="mt-1.5 font-display text-[20px] leading-tight font-semibold">{title}</p>
      <button
        type="button"
        onClick={startVaccineMode}
        className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-brand-dark hover:bg-brand-tint"
      >
        Клиники рядом
        <ArrowRight size={16} aria-hidden />
      </button>
    </section>
  )
}
