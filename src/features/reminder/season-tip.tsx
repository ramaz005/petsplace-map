import { Bug } from 'lucide-react'
import { DAYS, plural } from '@/lib/plural'
import { useActivePet } from '@/store/map-store'

/** Сезонная подсказка из календаря обработок: то, чего нет у карт общего назначения */
export function SeasonTip() {
  const pet = useActivePet()
  const { title, inDays } = pet.nextTreatment
  return (
    <p className="flex items-start gap-2.5 rounded-2xl bg-amber-tint px-3.5 py-3 text-[13px] leading-snug text-amber-text">
      <Bug size={17} className="mt-px shrink-0" aria-hidden />
      <span>
        <b className="font-semibold">Клещи активны, пока теплее +5 °C.</b> {title}{' '}
        {pet.nameGenitive} — через {inDays} {plural(inDays, DAYS)}.
      </span>
    </p>
  )
}
