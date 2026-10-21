import {
  CafeIcon,
  ClinicIcon,
  BoardingIcon,
  EventIcon,
  GroomingIcon,
  PharmacyIcon,
  TrainingIcon,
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
  grooming: {
    label: 'Груминг',
    color: 'var(--color-cat-grooming)',
    tint: 'color-mix(in oklab, var(--color-cat-grooming) 12%, var(--color-surface))',
    icon: GroomingIcon,
  },
  pharmacy: {
    label: 'Ветаптеки',
    color: 'var(--color-cat-pharmacy)',
    tint: 'color-mix(in oklab, var(--color-cat-pharmacy) 12%, var(--color-surface))',
    icon: PharmacyIcon,
  },
  boarding: {
    label: 'Передержка',
    color: 'var(--color-cat-boarding)',
    tint: 'color-mix(in oklab, var(--color-cat-boarding) 12%, var(--color-surface))',
    icon: BoardingIcon,
  },
  training: {
    label: 'Дрессировка',
    color: 'var(--color-cat-training)',
    tint: 'color-mix(in oklab, var(--color-cat-training) 12%, var(--color-surface))',
    icon: TrainingIcon,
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
  grooming: 'Груминг-салон',
  'vet-pharmacy': 'Ветаптека',
  boarding: 'Зоогостиница',
  training: 'Кинолог',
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
