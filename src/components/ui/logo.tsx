interface LogoProps {
  compact?: boolean
}

/** Знак и словесный знак. Плейсхолдер: в проде подставляется фирменный логотип PetsPlace */
export function Logo({ compact = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="PetsPlace, карта">
      <span className="grid size-9 place-items-center rounded-[11px] bg-[linear-gradient(160deg,oklch(76%_0.17_128),oklch(64%_0.17_132))] text-[18px] font-bold text-white shadow-[inset_0_1px_0_oklch(100%_0_0/0.35),0_4px_10px_-4px_oklch(55%_0.15_130/0.7)]">
        P
      </span>
      {!compact && (
        <span className="flex items-baseline gap-2">
          <span className="text-[18px] font-semibold tracking-[-0.02em] text-ink">PetsPlace</span>
          <span className="text-[13px] font-medium text-ink-3">Карта</span>
        </span>
      )}
    </span>
  )
}
