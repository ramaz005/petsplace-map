import { type FormEvent, useState } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { HAZARD_META } from '@/data/hazards'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { HazardKind } from '@/data/types'
import {
  ConsentField,
  DemoNote,
  Field,
  inputClass,
  optionClass,
} from '@/features/add-place/form-fields'
import { useMapStore } from '@/store/map-store'

const KINDS = Object.keys(HAZARD_META) as HazardKind[]

/** Отметка об опасности: сразу видна на карте с пометкой «на проверке», потом — модерация */
export function ReportHazardDialog() {
  const dialog = useMapStore((s) => s.dialog)
  const openDialog = useMapStore((s) => s.openDialog)
  const addHazard = useMapStore((s) => s.addHazard)
  const selectHazard = useMapStore((s) => s.selectHazard)
  const pushToast = useMapStore((s) => s.pushToast)
  const [kind, setKind] = useState<HazardKind>('poison')
  const close = () => openDialog(null)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const note = String(new FormData(event.currentTarget).get('note') ?? '').trim()
    const id = `hz-user-${Date.now()}`
    // Демо: ставим метку в точку пользователя. В проде — точка, выбранная на карте, и геопозиция
    addHazard({
      id,
      kind,
      lat: DEMO_USER_LOCATION.lat + 0.0006,
      lon: DEMO_USER_LOCATION.lon - 0.0008,
      radiusM: kind === 'glass' ? 40 : 120,
      hoursAgo: 0,
      confirmations: 0,
      note: note || HAZARD_META[kind].label,
      pending: true,
    })
    close()
    selectHazard(id)
    pushToast({
      tone: 'sos',
      title: 'Отметка на карте',
      description: 'Владельцы рядом получат предупреждение после проверки модератором',
    })
  }

  return (
    <Dialog
      open={dialog === 'report-hazard'}
      onClose={close}
      title="Сообщить об опасности"
      description="Отметка появится там, где вы сейчас. Её проверят и покажут владельцам рядом"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Что случилось</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((value) => (
              <label key={value} className={optionClass}>
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  className="sr-only"
                />
                <span
                  className="size-2 rounded-full"
                  style={{ background: HAZARD_META[value].color }}
                />
                {HAZARD_META[value].label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label="Подробности"
          hint="Без имён и номеров машин: только то, что поможет обойти место"
        >
          <textarea
            name="note"
            rows={3}
            maxLength={300}
            placeholder="Например: куски колбасы у скамеек у входа в сквер"
            className={`${inputClass} h-auto py-3`}
          />
        </Field>
        <ConsentField />
        <DemoNote />
        <button
          type="submit"
          className="press h-12 rounded-full bg-sos text-[16px] font-semibold text-white"
        >
          Поставить отметку
        </button>
      </form>
    </Dialog>
  )
}
