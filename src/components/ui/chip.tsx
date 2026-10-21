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
  // Без обводки: мягкая подложка читается чище, чем рамка вокруг каждого чипса
  const idle = floating ? 'glass text-ink shadow-1' : 'bg-surface-2 text-ink-2 hover:text-ink'
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium ${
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
