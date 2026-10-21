import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CatIcon, DogIcon } from '@/components/icons/pp-icons'
import { PETS } from '@/data/places'
import type { Pet } from '@/data/types'
import { useActivePet, useMapStore } from '@/store/map-store'

function PetAvatar({ pet, size = 32 }: { pet: Pet; size?: number }) {
  const Icon = pet.kind === 'dog' ? DogIcon : CatIcon
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-brand-tint text-brand-text"
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.6)} duotone />
    </span>
  )
}

/** Питомцы из профиля PetsPlace: от выбора зависят фильтр «Подходит» и напоминания */
interface PetSwitcherProps {
  /** Только аватар: шапка на телефоне */
  compact?: boolean
  /** Порода и вес под именем; в узкой шапке десктопа их видно в выпадающем меню */
  showMeta?: boolean
}

export function PetSwitcher({ compact = false, showMeta = true }: PetSwitcherProps) {
  const pet = useActivePet()
  const setPet = useMapStore((s) => s.setPet)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  // Закрываем меню по клику снаружи и по Esc
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Питомец: ${pet.name}. Сменить`}
        className={`press inline-flex h-11 items-center gap-2 rounded-full text-left hover:bg-surface-2 ${
          compact ? 'pr-2 pl-1' : 'pr-3 pl-1'
        }`}
      >
        <PetAvatar pet={pet} size={compact ? 36 : 34} />
        {!compact && (
          <span className="leading-tight">
            <span className="block text-[14px] font-semibold">{pet.name}</span>
            {showMeta && (
              <span className="nums block text-[12px] whitespace-nowrap text-ink-3">
                {pet.breed}, {pet.weightKg}&nbsp;кг
              </span>
            )}
          </span>
        )}
        <ChevronDown size={15} strokeWidth={1.75} className="text-ink-3" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-[calc(100%+8px)] right-0 z-30 w-72 origin-top-right animate-pop rounded-lg bg-surface p-2 shadow-3 ring-1 ring-line"
        >
          <p className="px-3 pt-2 pb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">
            Мои питомцы
          </p>
          {PETS.map((item) => {
            const active = item.id === pet.id
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setPet(item.id)
                  setOpen(false)
                }}
                className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2 ${
                  active ? 'bg-surface-2' : ''
                }`}
              >
                <PetAvatar pet={item} size={40} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[15px] font-semibold">{item.name}</span>
                  <span className="nums mt-0.5 block text-[12px] text-ink-3">
                    {item.breed} · {item.ageLabel} · {item.weightKg}&nbsp;кг
                  </span>
                </span>
                {active && (
                  <Check size={17} strokeWidth={2} className="text-brand-text" aria-hidden />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
