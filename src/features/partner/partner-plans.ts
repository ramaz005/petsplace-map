import type { PlaceCategory } from '@/data/types'

/**
 * Тарифы кабинета партнёра. Цены условные, для обсуждения — не прайс.
 * Партнёр платит за карточку, оффер и запись клиентов. Позицию в выдаче,
 * место в «Советуем для…», напоминания и пуши карта не продаёт: иначе пользователи
 * перестанут верить списку, и партнёрам эта витрина станет не нужна.
 */

export type PartnerGroup = 'clinic' | 'executor' | 'venue'

export interface PartnerPlan {
  id: string
  title: string
  price: string
  perks: readonly string[]
}

const BASE_PLAN: PartnerPlan = {
  id: 'base',
  title: 'Базовый',
  price: '0 ₽',
  perks: ['Карточка, часы и условия для питомцев', 'Отметка «Проверено»', 'Показы и открытия'],
}

const PLANS: Record<PartnerGroup, readonly PartnerPlan[]> = {
  clinic: [
    BASE_PLAN,
    {
      id: 'clinic',
      title: 'Клиника',
      price: 'от 6 000 ₽/мес',
      perks: ['Фото, прайс и врачи', 'Оффер и промокод с маркировкой', 'Кнопка записи и воронка'],
    },
    {
      id: 'booking',
      title: 'Запись через карту',
      price: 'от 500 ₽ за запись',
      perks: ['Платите за пришедших', 'Запись сразу в календарь владельца'],
    },
  ],
  executor: [
    BASE_PLAN,
    {
      id: 'executor',
      title: 'Исполнитель',
      price: 'от 2 000 ₽/мес',
      perks: ['Фото работ и цены', 'Оффер и промокод с маркировкой', 'Свободные слоты'],
    },
    {
      id: 'booking',
      title: 'Оплаченная запись',
      price: '8–12 % с записи',
      perks: ['Без абонентской платы', 'Комиссия только с оплаченной записи'],
    },
  ],
  venue: [
    BASE_PLAN,
    {
      id: 'card',
      title: 'Расширенная карточка',
      price: 'от 3 000 ₽/мес',
      perks: [
        'Фото, меню или прайс',
        'Оффер и промокод с маркировкой',
        'Маршруты, звонки, промокоды',
      ],
    },
  ],
}

/** К какой группе тарифов относится заведение */
export function partnerGroup(category: PlaceCategory): PartnerGroup {
  switch (category) {
    case 'clinic':
      return 'clinic'
    case 'grooming':
    case 'training':
    case 'boarding':
      return 'executor'
    default:
      return 'venue'
  }
}

export function plansFor(category: PlaceCategory): readonly PartnerPlan[] {
  return PLANS[partnerGroup(category)]
}

/** Обещание партнёру и пользователю: показываем заранее, чтобы честность выдачи была видна */
export const NOT_FOR_SALE =
  'Честная выдача: порядок для всех — по расстоянию. Место в советах и напоминаниях не покупается'
