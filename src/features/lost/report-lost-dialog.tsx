import { type FormEvent } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { useActivePet, useMapStore } from '@/store/map-store'
import { ConsentField, DemoNote, Field, inputClass } from '@/features/add-place/form-fields'

export function ReportLostDialog() {
  const dialog = useMapStore((s) => s.dialog)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)
  const pet = useActivePet()
  const close = () => openDialog(null)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    close()
    pushToast({
      tone: 'sos',
      title: 'Оповещение отправлено',
      description: 'Его увидят владельцы питомцев в радиусе 3 км и клиники-партнёры района',
    })
  }

  return (
    <Dialog
      open={dialog === 'report-lost'}
      onClose={close}
      title="Потерялся питомец"
      description="Данные из профиля уже подставлены — проверьте и дополните"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Кличка">
          <input name="name" required defaultValue={pet.name} className={inputClass} />
        </Field>
        <Field label="Приметы">
          <textarea
            name="signs"
            required
            rows={3}
            defaultValue={`${pet.breed}, ${pet.weightKg} кг`}
            className={`${inputClass} h-auto py-3`}
          />
        </Field>
        <Field label="Где видели последний раз">
          <input name="place" required placeholder="Улица, двор, парк" className={inputClass} />
        </Field>
        <Field label="Телефон для связи">
          <input
            name="phone"
            type="tel"
            required
            placeholder="+7"
            autoComplete="tel"
            className={inputClass}
          />
        </Field>
        <ConsentField />
        <DemoNote />
        <button
          type="submit"
          className="press h-12 rounded-full bg-sos text-[16px] font-semibold text-white hover:brightness-95"
        >
          Оповестить район
        </button>
      </form>
    </Dialog>
  )
}
