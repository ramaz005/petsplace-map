import { Cat, Check, ChevronDown, Dog } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PETS } from '@/data/places'
import { useActivePet, useMapStore } from '@/store/map-store'

/** Питомцы из профиля PetsPlace: от выбора зависят фильтр «Подходит» и напоминания */
export function PetSwitcher({ compact = false }: { compact?: boolean }) {
  const pet = useActivePet()
  const setPet = useMapStore((s) => s.setPet)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const PetIcon = pet.kind === 'dog' ? Dog : Cat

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
        className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface pr-3 pl-1 text-left hover:border-grey-light"
      >
        <span className="grid size-8 place-items-center rounded-full bg-brand-tint text-brand-dark">
          <PetIcon size={17} aria-hidden />
        </span>
        {!compact && (
          <span className="leading-tight">
            <span className="block text-[14px] font-semibold">{pet.name}</span>
            <span className="block text-[11px] text-grey">
              {pet.breed}, {pet.weightKg} кг
            </span>
          </span>
        )}
        <ChevronDown size={15} className="text-grey" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-[calc(100%+8px)] right-0 z-30 w-64 animate-sheet-in rounded-2xl border border-line bg-surface p-2 shadow-float"
        >
          <p className="px-2 pt-1 pb-2 text-[12px] font-semibold tracking-[0.06em] text-grey uppercase">
            Мои питомцы
          </p>
          {PETS.map((item) => {
            const Icon = item.kind === 'dog' ? Dog : Cat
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
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-paper ${
                  active ? 'bg-brand-tint' : ''
                }`}
              >
                <span className="grid size-9 place-items-center rounded-full bg-surface text-brand-dark ring-1 ring-line">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[15px] font-semibold">{item.name}</span>
                  <span className="block text-[12px] text-grey">
                    {item.breed} · {item.ageLabel} · {item.weightKg} кг
                  </span>
                </span>
                {active && <Check size={17} className="text-brand-dark" aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
