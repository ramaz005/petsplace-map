import type { ReactNode } from 'react'

interface ChipProps {
  pressed: boolean
  onClick: () => void
  icon?: ReactNode
  count?: number
  children: ReactNode
}

/** Переключатель-чипс: aria-pressed, чтобы скринридер понимал состояние */
export function Chip({ pressed, onClick, icon, count, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors ${
        pressed
          ? 'border-ink bg-ink text-white'
          : 'border-line bg-surface text-ink hover:border-grey-light'
      }`}
    >
      {icon}
      {children}
      {count !== undefined && (
        <span className={pressed ? 'text-white/70' : 'text-grey-light'}>{count}</span>
      )}
    </button>
  )
}
