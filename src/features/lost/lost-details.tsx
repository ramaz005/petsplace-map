import { ChevronLeft, Eye, Megaphone, Share2 } from 'lucide-react'
import { CatIcon, DogIcon } from '@/components/icons/pp-icons'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { LostPet } from '@/data/types'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { useMapStore } from '@/store/map-store'

/** Карточка пропавшего питомца: соседская взаимопомощь, как в западных DogPack и PawBoost */
export function LostDetails({ pet }: { pet: LostPet }) {
  const selectLost = useMapStore((s) => s.selectLost)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)
  const Icon = pet.kind === 'dog' ? DogIcon : CatIcon
  const distance = distanceMeters(DEMO_USER_LOCATION, pet)

  const share = async () => {
    const text = `Ищут питомца: ${pet.name}. ${pet.description}. Карта PetsPlace`
    try {
      await navigator.clipboard.writeText(text)
      pushToast({
        tone: 'success',
        title: 'Текст объявления скопирован',
        description: 'Перешлите его в чат дома или района',
      })
    } catch {
      pushToast({ tone: 'info', title: 'Не удалось скопировать', description: text })
    }
  }

  return (
    <article className="animate-rise" aria-labelledby="lost-title">
      <button
        type="button"
        onClick={() => selectLost(null)}
        className="press -ml-2 inline-flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
      >
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
        Все места
      </button>

      <div className="mt-3 flex items-center gap-4 rounded-lg bg-sos-tint p-4">
        <span className="relative grid size-16 shrink-0 place-items-center rounded-full bg-sos text-white shadow-2">
          <span
            className="absolute inset-0 animate-pulse-ring rounded-full bg-sos/40"
            aria-hidden
          />
          <Icon size={34} strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-sos-text uppercase">
            {pet.demo && 'Пример · '}Ищут · {pet.hoursAgo}&nbsp;ч назад
          </p>
          <h2
            id="lost-title"
            className="mt-1 text-[26px] leading-none font-semibold tracking-[-0.02em]"
          >
            {pet.name}
          </h2>
          <p className="nums mt-1.5 text-[13px] text-ink-2">
            Видели в {formatDistance(distance)} от вас
          </p>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{pet.description}</p>

      <div className="mt-4 grid gap-2">
        <button
          type="button"
          onClick={() =>
            pushToast({
              tone: 'sos',
              title: 'Спасибо! Владелец получит вашу отметку',
              description: 'В полной версии — с вашей геопозицией и временем',
            })
          }
          className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sos text-[15px] font-semibold text-white"
        >
          <Eye size={18} strokeWidth={1.75} aria-hidden />Я видел(а){' '}
          {pet.kind === 'dog' ? 'эту собаку' : 'эту кошку'}
        </button>
        <button
          type="button"
          onClick={share}
          className="press inline-flex h-12 items-center justify-center gap-2 rounded-full bg-surface-2 text-[15px] font-semibold"
        >
          <Share2 size={18} strokeWidth={1.75} aria-hidden />
          Поделиться объявлением
        </button>
      </div>

      <div className="mt-5 rounded-lg p-4 ring-1 ring-line">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <Megaphone size={17} strokeWidth={1.75} aria-hidden />
          Потерялся ваш питомец?
        </p>
        <p className="mt-1 text-[14px] text-ink-2">
          Оповестим владельцев питомцев рядом и клиники-партнёры района.
        </p>
        <button
          type="button"
          onClick={() => openDialog('report-lost')}
          className="press mt-3 h-10 rounded-full bg-ink px-4 text-[14px] font-semibold text-surface"
        >
          Сообщить о пропаже
        </button>
      </div>
    </article>
  )
}
