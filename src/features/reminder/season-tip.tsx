import { Bug } from 'lucide-react'
import { DAYS, plural } from '@/lib/plural'
import { useActivePet } from '@/store/map-store'

/** Сезонная подсказка из календаря обработок: то, чего нет у карт общего назначения */
export function SeasonTip() {
  const pet = useActivePet()
  const { title, inDays } = pet.nextTreatment
  return (
    <p className="flex items-center gap-3 rounded-md bg-amber-tint py-2.5 pr-3.5 pl-2.5 text-[13px] leading-snug text-amber-text">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface/70">
        <Bug size={16} strokeWidth={1.75} aria-hidden />
      </span>
      <span>
        <b className="font-semibold">Клещи активны, пока теплее +5 °C.</b> {title}{' '}
        {pet.nameGenitive} — через {inDays} {plural(inDays, DAYS)}
      </span>
    </p>
  )
}
