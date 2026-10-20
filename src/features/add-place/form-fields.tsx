import type { ReactNode } from 'react'

export const inputClass =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[15px] outline-none placeholder:text-grey-light focus:border-brand focus:ring-4 focus:ring-brand/15'

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[14px] font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-grey">{hint}</span>}
    </label>
  )
}

/** Отдельный неотмеченный чекбокс согласия на обработку ПДн — требование 152-ФЗ */
export function ConsentField() {
  return (
    <label className="flex items-start gap-3 text-[13px] text-ink-soft">
      <input
        type="checkbox"
        name="consent"
        required
        className="mt-0.5 size-5 shrink-0 accent-[#5e9a12]"
      />
      <span>
        Даю{' '}
        <a href="#consent" className="underline underline-offset-2">
          согласие на обработку персональных данных
        </a>{' '}
        и принимаю{' '}
        <a href="#privacy" className="underline underline-offset-2">
          политику конфиденциальности
        </a>
      </span>
    </label>
  )
}

export function DemoNote() {
  return (
    <p className="rounded-xl bg-paper px-3 py-2 text-[12px] text-grey">
      Демо-версия: данные формы никуда не отправляются.
    </p>
  )
}
