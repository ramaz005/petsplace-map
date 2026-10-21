import {
  CafeIcon,
  ClinicIcon,
  EventIcon,
  ParkIcon,
  ShopIcon,
  type PPIcon,
} from '@/components/icons/pp-icons'
import type { PetRules, PlaceCategory, PlaceSubtype } from '@/data/types'

interface CategoryMeta {
  label: string
  /** Цвет пина и плитки; тексты на нём только белые */
  color: string
  /** Светлая подложка плитки в списке */
  tint: string
  icon: PPIcon
}

export const CATEGORY_META: Record<PlaceCategory, CategoryMeta> = {
  clinic: {
    label: 'Ветклиники',
    color: 'var(--color-cat-clinic)',
    tint: 'color-mix(in oklab, var(--color-cat-clinic) 12%, var(--color-surface))',
    icon: ClinicIcon,
  },
  petfriendly: {
    label: 'Pet-friendly',
    color: 'var(--color-cat-petfriendly)',
    tint: 'color-mix(in oklab, var(--color-cat-petfriendly) 12%, var(--color-surface))',
    icon: CafeIcon,
  },
  park: {
    label: 'Площадки',
    color: 'var(--color-cat-park)',
    tint: 'color-mix(in oklab, var(--color-cat-park) 14%, var(--color-surface))',
    icon: ParkIcon,
  },
  shop: {
    label: 'Зоомагазины',
    color: 'var(--color-cat-shop)',
    tint: 'color-mix(in oklab, var(--color-cat-shop) 12%, var(--color-surface))',
    icon: ShopIcon,
  },
  event: {
    label: 'События',
    color: 'var(--color-cat-event)',
    tint: 'color-mix(in oklab, var(--color-cat-event) 12%, var(--color-surface))',
    icon: EventIcon,
  },
}

export const SUBTYPE_LABEL: Record<PlaceSubtype, string> = {
  clinic: 'Ветклиника',
  cafe: 'Кафе',
  restaurant: 'Ресторан',
  store: 'Магазин',
  hotel: 'Отель',
  park: 'Зона выгула',
  'dog-park': 'Площадка для собак',
  'pet-shop': 'Зоомагазин',
  exhibition: 'Выставка',
}

export const ACCESS_LABEL: Record<PetRules['access'], string> = {
  inside: 'Можно внутрь',
  terrace: 'На террасе',
  carrier: 'На руках или в переноске',
}

export const PETS_LABEL: Record<PetRules['pets'], string> = {
  all: 'Собаки и кошки',
  dogs: 'Только собаки',
  cats: 'Только кошки',
}
