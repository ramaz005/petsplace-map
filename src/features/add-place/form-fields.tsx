import type { ReactNode } from 'react'

export const inputClass =
  'h-12 w-full rounded-md bg-surface-2 px-4 text-[15px] text-ink outline-none ring-1 ring-transparent transition-shadow placeholder:text-ink-3 focus:bg-surface focus:ring-2 focus:ring-brand/70'

/** Варианты-чипсы в формах: радио и чекбоксы */
export const optionClass =
  'press inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-surface-2 px-4 text-[14px] font-medium has-checked:bg-ink has-checked:text-surface has-focus-visible:ring-2 has-focus-visible:ring-brand'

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
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-ink-3">{hint}</span>}
    </label>
  )
}

/** Отдельный неотмеченный чекбокс согласия на обработку ПДн — требование 152-ФЗ */
export function ConsentField() {
  return (
    <label className="flex items-start gap-3 text-[13px] leading-snug text-ink-2">
      <input
        type="checkbox"
        name="consent"
        required
        className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand-text)]"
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
    <p className="rounded-md bg-surface-2 px-3 py-2 text-[12px] text-ink-3">
      Демо-версия: данные формы никуда не отправляются.
    </p>
  )
}
