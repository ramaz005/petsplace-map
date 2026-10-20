interface LogoProps {
  compact?: boolean
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2" aria-label="PetsPlace">
      <span className="grid size-8 place-items-center rounded-[10px] bg-brand font-display text-[17px] font-bold text-white shadow-[0_4px_10px_-4px_rgb(94_154_18/0.7)]">
        P
      </span>
      {!compact && (
        <span className="font-display text-[19px] font-bold tracking-tight text-ink">
          Pets<span className="text-brand-dark">Place</span>
        </span>
      )}
    </span>
  )
}
