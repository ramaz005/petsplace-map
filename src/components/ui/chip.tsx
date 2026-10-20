import type { ReactNode } from 'react'

interface ChipProps {
  pressed: boolean
  onClick: () => void
  icon?: ReactNode
  count?: number
  /** Чипсы поверх карты на телефоне: стекло вместо белой подложки */
  floating?: boolean
  children: ReactNode
}

/** Переключатель-чипс: aria-pressed, чтобы скринридер понимал состояние */
export function Chip({ pressed, onClick, icon, count, floating = false, children }: ChipProps) {
  const idle = floating
    ? 'glass text-ink shadow-1 hairline'
    : 'bg-surface text-ink ring-1 ring-line hover:bg-surface-2'
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium ${
        pressed ? 'bg-ink text-surface shadow-1' : idle
      }`}
    >
      {icon}
      {children}
      {count !== undefined && (
        <span className={`nums text-[13px] ${pressed ? 'text-surface/65' : 'text-ink-3'}`}>
          {count}
        </span>
      )}
    </button>
  )
}
