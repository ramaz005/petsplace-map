/** Русское склонение по числу: plural(3, ['день', 'дня', 'дней']) → «дня» */
export function plural(
  n: number,
  forms: readonly [one: string, few: string, many: string],
): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last > 1 && last < 5) return forms[1]
  if (last === 1) return forms[0]
  return forms[2]
}

export const DAYS = ['день', 'дня', 'дней'] as const
export const DOGS = ['собака', 'собаки', 'собак'] as const
export const REVIEWS = ['отзыв', 'отзыва', 'отзывов'] as const
export const PLACES_WORD = ['место', 'места', 'мест'] as const
export const CLINICS = ['клиника', 'клиники', 'клиник'] as const
