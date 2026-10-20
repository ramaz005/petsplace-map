import { Coffee, ShoppingBag, Stethoscope, Trees, type LucideIcon } from 'lucide-react'
import type { PetRules, PlaceCategory, PlaceSubtype } from '@/data/types'

interface CategoryMeta {
  label: string
  /** Цвет пина и плитки; тексты на нём только белые */
  color: string
  icon: LucideIcon
}

export const CATEGORY_META: Record<PlaceCategory, CategoryMeta> = {
  clinic: { label: 'Ветклиники', color: 'var(--color-cat-clinic)', icon: Stethoscope },
  petfriendly: { label: 'Pet-friendly', color: 'var(--color-cat-petfriendly)', icon: Coffee },
  park: { label: 'Площадки', color: 'var(--color-cat-park)', icon: Trees },
  shop: { label: 'Зоомагазины', color: 'var(--color-cat-shop)', icon: ShoppingBag },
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
