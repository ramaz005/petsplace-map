import type { Place } from '@/data/types'

/**
 * Маркировка оффера партнёра по закону о рекламе: «Реклама», рекламодатель, erid.
 * erid выдаёт ОРД при регистрации креатива; пока его нет, строка без него — так видно, что поле есть.
 */
export function adLabel(place: Place): string | null {
  if (!place.partner) return null
  const advertiser = place.partner.advertiser ?? place.name
  const erid = place.partner.erid ? ` · erid: ${place.partner.erid}` : ''
  return `Реклама · ${advertiser}${erid}`
}
