import { ImagePlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Dialog } from '@/components/ui/dialog'
import { useMapStore } from '@/store/map-store'
import { ConsentField, DemoNote, Field, inputClass, optionClass } from './form-fields'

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
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">С кем пускают</legend>
          <div className="flex flex-wrap gap-2">
            {['Собаки и кошки', 'Только собаки', 'Только кошки'].map((option, index) => (
              <label key={option} className={optionClass}>
                <input
                  type="radio"
                  name="pets"
                  value={option}
                  defaultChecked={index === 0}
                  className="sr-only"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Условия</legend>
          <div className="flex flex-wrap gap-2">
            {['Можно внутрь', 'Есть терраса', 'Миска воды'].map((option) => (
              <label key={option} className={optionClass}>
                <input type="checkbox" name="rules" value={option} className="sr-only" />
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
        <PhotoField />
        <ConsentField />
        <DemoNote />
        <button
          type="submit"
          className="press h-12 rounded-full bg-primary text-[16px] font-semibold text-on-primary hover:bg-primary-hover"
        >
          Отправить на проверку
        </button>
      </form>
    </Dialog>
  )
}

/** Своя кнопка выбора фото: у системной подписи на языке браузера, а не интерфейса */
function PhotoField() {
  const [fileName, setFileName] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-ink-2">Фото таблички или входа</span>
      <label className="press flex h-12 cursor-pointer items-center gap-3 rounded-md border border-dashed border-line px-4 text-[14px] text-ink-2 hover:bg-surface-2 has-focus-visible:ring-2 has-focus-visible:ring-brand">
        <ImagePlus size={18} strokeWidth={1.75} aria-hidden />
        <span className="truncate">{fileName ?? 'Выбрать фото'}</span>
        <input
          name="photo"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
        />
      </label>
      <span className="text-[12px] text-ink-3">Необязательно, но ускоряет проверку</span>
    </div>
  )
}
