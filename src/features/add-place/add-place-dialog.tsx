import { type FormEvent } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { useMapStore } from '@/store/map-store'
import { ConsentField, DemoNote, Field, inputClass } from './form-fields'

const PLACE_TYPES = [
  'Кафе или ресторан',
  'Магазин',
  'Отель',
  'Площадка или парк',
  'Ветклиника',
  'Зоомагазин',
]
const PROOFS = ['Был(а) там с питомцем', 'Табличка на входе', 'Написано на сайте или в соцсетях']

/** Краудсорсинг мест: заявка уходит модератору, публикация после проверки */
export function AddPlaceDialog() {
  const dialog = useMapStore((s) => s.dialog)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)
  const close = () => openDialog(null)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    close()
    pushToast({
      tone: 'success',
      title: 'Спасибо! Проверим за 2 рабочих дня',
      description: 'За первое одобренное место — значок «Первооткрыватель» в профиле',
    })
  }

  return (
    <Dialog
      open={dialog === 'add-place'}
      onClose={close}
      title="Добавить место"
      description="Знаете, куда можно с питомцем? Поделитесь — проверим и добавим на карту"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Название">
          <input
            name="name"
            required
            placeholder="Например, кофейня «Лапа»"
            className={inputClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Тип места">
            <select name="type" required className={inputClass} defaultValue="">
              <option value="" disabled>
                Выберите
              </option>
              {PLACE_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field label="Адрес">
            <input name="address" required placeholder="Улица, дом" className={inputClass} />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[14px] font-semibold">С кем пускают</legend>
          <div className="flex flex-wrap gap-2">
            {['Собаки и кошки', 'Только собаки', 'Только кошки'].map((option, index) => (
              <label
                key={option}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[14px] has-checked:border-brand has-checked:bg-brand-tint"
              >
                <input
                  type="radio"
                  name="pets"
                  value={option}
                  defaultChecked={index === 0}
                  className="accent-[#5e9a12]"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[14px] font-semibold">Условия</legend>
          <div className="flex flex-wrap gap-2">
            {['Можно внутрь', 'Есть терраса', 'Миска воды'].map((option) => (
              <label
                key={option}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[14px] has-checked:border-brand has-checked:bg-brand-tint"
              >
                <input type="checkbox" name="rules" value={option} className="accent-[#5e9a12]" />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Откуда вы это знаете" hint="Без подтверждения место не публикуем">
          <select name="proof" required className={inputClass} defaultValue="">
            <option value="" disabled>
              Выберите
            </option>
            {PROOFS.map((proof) => (
              <option key={proof}>{proof}</option>
            ))}
          </select>
        </Field>
        <Field label="Фото таблички или входа" hint="Необязательно, но ускоряет проверку">
          <input
            name="photo"
            type="file"
            accept="image/*"
            className="text-[14px] file:mr-3 file:h-10 file:rounded-full file:border-0 file:bg-paper file:px-4 file:font-semibold"
          />
        </Field>
        <ConsentField />
        <DemoNote />
        <button
          type="submit"
          className="h-12 rounded-2xl bg-brand text-[16px] font-semibold text-white hover:bg-brand-strong"
        >
          Отправить на проверку
        </button>
      </form>
    </Dialog>
  )
}
