import { Cat, ChevronLeft, Dog, Eye, Megaphone, Share2 } from 'lucide-react'
import { DEMO_USER_LOCATION } from '@/data/places'
import type { LostPet } from '@/data/types'
import { distanceMeters, formatDistance } from '@/lib/geo'
import { useMapStore } from '@/store/map-store'

/** Карточка пропавшего питомца: соседская взаимопомощь, как в западных DogPack и Pawboost */
export function LostDetails({ pet }: { pet: LostPet }) {
  const selectLost = useMapStore((s) => s.selectLost)
  const openDialog = useMapStore((s) => s.openDialog)
  const pushToast = useMapStore((s) => s.pushToast)
  const Icon = pet.kind === 'dog' ? Dog : Cat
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
    <article className="animate-sheet-in" aria-labelledby="lost-title">
      <button
        type="button"
        onClick={() => selectLost(null)}
        className="mb-3 inline-flex h-9 items-center gap-1 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-ink-soft hover:bg-paper"
      >
        <ChevronLeft size={18} aria-hidden />
        Все места
      </button>

      <div className="relative grid h-32 place-items-center overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#f07a7e_0%,#e5484d_100%)] text-white">
        <span className="absolute -bottom-8 -left-6 size-32 rounded-full bg-white/10" aria-hidden />
        <Icon size={46} strokeWidth={1.6} aria-hidden />
        <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#b4262b]">
          Ищут · {pet.hoursAgo} ч назад
        </span>
      </div>

      <h2 id="lost-title" className="mt-4 font-display text-[24px] font-semibold tracking-tight">
        {pet.name}
      </h2>
      <p className="mt-1 text-[15px] text-ink-soft">{pet.description}</p>
      <p className="mt-2 text-[14px] text-grey">
        Последний раз видели в {formatDistance(distance)} от вас
      </p>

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
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-sos text-[15px] font-semibold text-white hover:brightness-95"
        >
          <Eye size={18} aria-hidden />Я видел(а) {pet.kind === 'dog' ? 'эту собаку' : 'эту кошку'}
        </button>
        <button
          type="button"
          onClick={share}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-line text-[15px] font-semibold hover:bg-paper"
        >
          <Share2 size={18} aria-hidden />
          Поделиться объявлением
        </button>
      </div>

      <div className="mt-5 rounded-2xl bg-paper p-4 text-[14px]">
        <p className="flex items-center gap-2 font-semibold">
          <Megaphone size={17} aria-hidden />
          Потерялся ваш питомец?
        </p>
        <p className="mt-1 text-grey">
          Оповестим владельцев питомцев рядом и клиники-партнёры района.
        </p>
        <button
          type="button"
          onClick={() => openDialog('report-lost')}
          className="mt-3 h-10 rounded-full bg-ink px-4 text-[14px] font-semibold text-white hover:bg-ink-soft"
        >
          Сообщить о пропаже
        </button>
      </div>
    </article>
  )
}
