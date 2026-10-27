import type { LngLat, Pet, Place } from '@/data/types'
import { petFit } from './filters'
import { distanceMeters } from './geo'

export interface Recommendation {
  place: Place
  score: number
  /** Главная причина совета — показываем пользователю, чтобы совет не был «чёрным ящиком» */
  reason: string
  distance: number
}

interface Signal {
  weight: number
  reason: string
}

/** Советуем, куда пойти, а не куда лечиться: клиники и магазины ищут по-другому */
const WALK_CATEGORIES = new Set<Place['category']>(['park', 'petfriendly', 'event'])

function breedSignals(place: Place, pet: Pet): Signal[] {
  const signals: Signal[] = []
  const { park, petRules } = place
  if (place.event && pet.kind === 'dog') {
    signals.push({ weight: 3, reason: `${place.event.dateLabel}: с собаками можно` })
  }
  if (park && pet.kind === 'dog') {
    if (pet.energy === 'high' && park.offLeash) {
      signals.push({
        weight: park.agility ? 4 : 3,
        reason: park.agility
          ? 'Активной породе: без поводка и снаряды аджилити'
          : 'Активной породе: можно бегать без поводка',
      })
    }
    if (pet.size === 'large' && (park.zone === 'large' || park.zone === 'split')) {
      signals.push({ weight: 2, reason: 'Отдельная зона для крупных собак' })
    }
    if (pet.size === 'large' && park.zone === 'small') signals.push({ weight: -6, reason: '' })
    if (pet.size === 'small' && (park.zone === 'small' || park.zone === 'split')) {
      signals.push({ weight: 3, reason: 'Зона для мелких пород, без крупных собак' })
    }
    if (park.lit) signals.push({ weight: 0.5, reason: 'Освещена вечером' })
  }
  if (petRules && place.category === 'petfriendly') {
    if (pet.kind === 'cat' && petRules.access === 'carrier') {
      signals.push({ weight: 2, reason: 'Можно с кошкой в переноске' })
    }
    if (pet.kind === 'dog' && petRules.waterBowl && petRules.access === 'inside') {
      signals.push({ weight: 1.5, reason: 'Пускают внутрь, есть миска воды' })
    }
    if (pet.energy === 'high' && petRules.access === 'terrace') {
      signals.push({ weight: 1, reason: 'Терраса: место, где собаке не тесно' })
    }
  }
  return signals
}

/** Похожесть на избранное: та же категория и подтип, общие удобства */
function favoriteSignals(place: Place, favorites: Place[]): Signal[] {
  let best: Signal | null = null
  for (const favorite of favorites) {
    // Похожими считаем только места той же категории: общая миска воды у кафе и выставки — не сходство
    if (favorite.category !== place.category) continue
    let weight = favorite.subtype === place.subtype ? 2 : 1
    if (favorite.petRules?.waterBowl && place.petRules?.waterBowl) weight += 0.5
    if (favorite.park?.agility && place.park?.agility) weight += 1
    if (weight > 0 && (!best || weight > best.weight)) {
      best = { weight, reason: `Похоже на «${favorite.name}» из избранного` }
    }
  }
  return best ? [best] : []
}

/**
 * Подборка «куда сходить» по профилю породы и избранному.
 * Правила, а не ML: на старте данных мало, а правила понятны пользователю и легко правятся.
 */
export function recommendPlaces(
  places: readonly Place[],
  pet: Pet,
  favoriteIds: readonly string[],
  origin: LngLat,
  limit = 3,
): Recommendation[] {
  const favorites = places.filter((p) => favoriteIds.includes(p.id))
  const results: Recommendation[] = []
  for (const place of places) {
    if (!WALK_CATEGORIES.has(place.category) || favoriteIds.includes(place.id)) continue
    if (!petFit(place, pet).fits) continue
    const signals = [...breedSignals(place, pet), ...favoriteSignals(place, favorites)]
    const distance = distanceMeters(origin, place)
    // Близость — только добавка: главное, чтобы место подходило питомцу.
    // Партнёрство в счёт не входит: совет зависит от питомца, а не от договора с местом
    const score = signals.reduce((sum, s) => sum + s.weight, 0) - distance / 600
    const top = signals.filter((s) => s.reason).sort((a, b) => b.weight - a.weight)[0]
    if (!top || top.weight <= 0) continue
    results.push({ place, score, reason: top.reason, distance })
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit)
}
