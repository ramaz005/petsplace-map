import type { ReactNode } from 'react'

type BadgeTone = 'neutral' | 'brand' | 'partner' | 'sos' | 'amber'

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'bg-paper text-ink-soft',
  brand: 'bg-brand-tint text-brand-dark',
  partner: 'bg-partner-tint text-partner-text',
  sos: 'bg-sos-tint text-[#b4262b]',
  amber: 'bg-amber-tint text-amber-text',
}

interface BadgeProps {
  tone?: BadgeTone
  icon?: ReactNode
  children: ReactNode
}

export function Badge({ tone = 'neutral', icon, children }: BadgeProps) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-medium leading-none ${TONE_CLASS[tone]}`}
    >
      {icon}
      {children}
    </span>
  )
}
