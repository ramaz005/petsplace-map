import type { Place } from '@/data/types'

/**
 * «Умный» поиск без сервера: понимает смысл запроса («площадка», «24/7», «кафе с террасой»),
 * формы слов («площадки», «площадку»), начало слова при наборе и одну опечатку.
 * Каждое слово запроса должно подойти месту — по смыслу или по тексту (логика «И»).
 */

const normalize = (value: string) =>
  value
    .toLocaleLowerCase('ru-RU')
    .replaceAll('ё', 'е')
    .replace(/[«»"'.,!?()]/g, ' ')

/** Служебные слова не сужают поиск: «где погулять с собакой рядом» */
const STOP_WORDS = new Set([
  'с',
  'со',
  'для',
  'где',
  'и',
  'в',
  'во',
  'на',
  'у',
  'к',
  'по',
  'можно',
  'рядом',
  'куда',
  'без',
  'сходить',
  'пойти',
  'найти',
  'есть',
  'мне',
  'нам',
  'с',
  'около',
  'возле',
  'поблизости',
])

type Concept = { stems: string[]; test: (place: Place) => boolean }

/** Смысловые понятия: основы слов → условие на место */
const CONCEPTS: Concept[] = [
  {
    stems: ['площад', 'выгул', 'погул', 'гулят', 'прогул', 'аджилит', 'собачник', 'парк', 'сквер'],
    test: (p) => p.category === 'park',
  },
  {
    stems: [
      'клиник',
      'ветеринар',
      'ветклиник',
      'ветврач',
      'врач',
      'доктор',
      'лечен',
      'прививк',
      'вакцин',
      'больн',
    ],
    test: (p) => p.category === 'clinic',
  },
  {
    stems: [
      'кафе',
      'кофе',
      'кофейн',
      'ресторан',
      'бургер',
      'поесть',
      'еда',
      'завтрак',
      'обед',
      'ужин',
      'чай',
      'бар',
    ],
    test: (p) => p.subtype === 'cafe' || p.subtype === 'restaurant',
  },
  { stems: ['отел', 'гостиниц', 'переноч', 'жилье'], test: (p) => p.subtype === 'hotel' },
  {
    stems: ['магазин', 'зоомагазин', 'зоолавк', 'корм', 'купит', 'игрушк'],
    test: (p) => p.category === 'shop',
  },
  { stems: ['pet-friendly', 'петфрендли', 'френдли'], test: (p) => p.category === 'petfriendly' },
  {
    stems: ['выставк', 'событ', 'мероприят', 'фестивал', 'ринг'],
    test: (p) => p.category === 'event',
  },
  {
    stems: ['груминг', 'грумер', 'стрижк', 'подстрич', 'мыть', 'помыт', 'когт', 'линьк'],
    test: (p) => p.category === 'grooming',
  },
  {
    stems: ['аптек', 'лекарств', 'таблетк', 'препарат', 'капли'],
    test: (p) => p.category === 'pharmacy',
  },
  {
    stems: ['передерж', 'зоогостин', 'оставить', 'отпуск', 'присмотр', 'няня'],
    test: (p) => p.category === 'boarding',
  },
  {
    stems: ['дрессир', 'кинолог', 'воспитан', 'команд', 'обучен', 'поведен'],
    test: (p) => p.category === 'training',
  },
  {
    stems: ['круглосуточ', '24/7', '24', 'ночь', 'ночн', 'срочн', 'экстрен'],
    test: (p) => p.hours.kind === 'always',
  },
  { stems: ['террас', 'веранд', 'улиц'], test: (p) => p.petRules?.access === 'terrace' },
  { stems: ['миск', 'вода', 'попит'], test: (p) => p.petRules?.waterBowl === true },
  { stems: ['поводк', 'свобод'], test: (p) => p.park?.offLeash === true },
  { stems: ['огорож', 'забор'], test: (p) => p.park?.fenced === true },
  { stems: ['освещ', 'вечер', 'фонар'], test: (p) => p.park?.lit === true },
  {
    stems: ['мелк', 'маленьк', 'мини', 'той'],
    test: (p) => p.park?.zone === 'small' || p.park?.zone === 'split',
  },
  { stems: ['крупн', 'больш'], test: (p) => p.park?.zone === 'large' || p.park?.zone === 'split' },
  { stems: ['партнер', 'скидк', 'акци', 'промокод', 'бонус'], test: (p) => Boolean(p.partner) },
  {
    stems: ['кош', 'кот', 'котик'],
    test: (p) => p.category !== 'park' && p.petRules?.pets !== 'dogs',
  },
  { stems: ['собак', 'пес', 'пса', 'щен'], test: (p) => p.petRules?.pets !== 'cats' },
]

/** Основа слова: отрезаем окончание, чтобы «площадки» и «площадку» совпали */
function stem(word: string): string {
  if (word.length > 6) return word.slice(0, -2)
  if (word.length > 4) return word.slice(0, -1)
  return word
}

/** Расстояние Левенштейна не больше 1: одна опечатка в слове от 5 букв */
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  let j = 0
  let edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++edits > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else {
      i++
      j++
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

function conceptMatches(word: string, place: Place): boolean {
  return CONCEPTS.some(
    (concept) =>
      concept.stems.some(
        (s) =>
          word.startsWith(s) ||
          (word.length >= 3 && s.startsWith(word)) ||
          // Опечатка в смысловом слове: «плащадка» → «площад»
          (s.length >= 5 && withinOneEdit(word.slice(0, s.length), s)),
      ) && concept.test(place),
  )
}

function textMatches(word: string, words: string[], text: string): boolean {
  const base = stem(word)
  if (text.includes(base)) return true
  // Опечатка: сравниваем основы слов, иначе «плащадка» не найдёт «площадка»
  return base.length >= 5 && words.some((w) => withinOneEdit(stem(w), base))
}

export function matchesQuery(place: Place, query: string, extraText: string[] = []): boolean {
  const words = normalize(query)
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w))
  if (words.length === 0) return true
  const text = normalize(
    [
      place.name,
      place.address,
      place.district ?? '',
      place.okrug ?? '',
      ...(place.services ?? []),
      ...extraText,
    ].join(' '),
  )
  const textWords = text.split(/\s+/).filter(Boolean)
  return words.every((word) => conceptMatches(word, place) || textMatches(word, textWords, text))
}
