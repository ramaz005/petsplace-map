import type { ReactNode } from 'react'

type BadgeTone = 'neutral' | 'brand' | 'partner' | 'sos' | 'amber'

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'bg-surface-2 text-ink-2',
  brand: 'bg-brand-tint text-brand-text',
  partner: 'bg-partner-tint text-partner-text',
  sos: 'bg-sos-tint text-sos-text',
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
      className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] leading-none font-medium ${TONE_CLASS[tone]}`}
    >
      {icon}
      {children}
    </span>
  )
}
