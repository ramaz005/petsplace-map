import type { LngLat } from '@/data/types'

/** Пеший маршрут в Яндекс Картах: бесплатная ссылка, API не нужен */
export function yandexRouteUrl(to: LngLat): string {
  return `https://yandex.ru/maps/?rtext=~${to.lat},${to.lon}&rtt=pd`
}

export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}
