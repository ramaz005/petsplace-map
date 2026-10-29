import { OSM_PLACES } from './osm-places'
import type { LngLat, LostPet, OpeningHours, Pet, Place } from './types'

/*
 * Места карты: настоящие из OpenStreetMap (osm-places.ts) и несколько примеров.
 * Примеры показывают то, чего в открытых данных нет: условия для питомцев, услуги клиник
 * и предложения партнёров. В интерфейсе они помечены «Пример» — названия и акции выдуманы.
 */

const daily = (open: number, close: number): OpeningHours => ({
  kind: 'daily',
  open: open * 60,
  close: close * 60,
})
const always: OpeningHours = { kind: 'always' }

/** Точка «вы здесь» для демо: проезд Дубовой Рощи, чтобы показ не зависел от геолокации заказчика */
export const DEMO_USER_LOCATION: LngLat = { lat: 55.8176, lon: 37.6172 }

/** Примеры заполненных карточек: условия для питомцев и партнёры. Места вымышлены */
const DEMO_PLACES: Place[] = [
  {
    id: 'clinic-drug',
    name: 'Ветклиника «Друг»',
    category: 'clinic',
    subtype: 'clinic',
    lat: 55.81644,
    lon: 37.62079,
    address: 'Аргуновская ул.',
    hours: daily(9, 21),
    services: ['Вакцинация', 'Чипирование', 'УЗИ', 'Анализы'],
    partner: {
      title: 'Бесплатная консультация при первом визите',
      promoCode: 'DRUG1',
      bookingUrl: 'https://example.com/booking?utm_source=petsplace&utm_medium=map',
    },
    source: 'demo',
  },
  {
    id: 'pf-miska',
    name: 'Кофейня «Миска»',
    category: 'petfriendly',
    subtype: 'cafe',
    lat: 55.81463,
    lon: 37.62104,
    address: '2-я Новоостанкинская ул.',
    hours: daily(8, 22),
    petRules: { pets: 'all', access: 'inside', waterBowl: true },
    partner: {
      title: 'Пупучино в подарок к кофе',
      promoCode: 'MISKA',
      bookingUrl: 'https://example.com/menu?utm_source=petsplace&utm_medium=map',
    },
    source: 'demo',
  },
  {
    id: 'pf-terrace',
    name: 'Ресторан «Терраса у пруда»',
    category: 'petfriendly',
    subtype: 'restaurant',
    lat: 55.82319,
    lon: 37.61572,
    address: '1-я Останкинская ул.',
    hours: daily(12, 24),
    petRules: { pets: 'dogs', access: 'terrace', waterBowl: true },
    source: 'demo',
  },
  {
    id: 'pf-hotel',
    name: 'Отель «Парковый»',
    category: 'petfriendly',
    subtype: 'hotel',
    lat: 55.81903,
    lon: 37.6245,
    address: '3-я Новоостанкинская ул.',
    hours: always,
    petRules: { pets: 'all', access: 'inside', maxWeightKg: 10 },
    source: 'demo',
  },
  {
    id: 'pf-carrier',
    name: 'Чайная «Пиала»',
    category: 'petfriendly',
    subtype: 'cafe',
    lat: 55.81242,
    lon: 37.60618,
    address: 'Огородный пр-д',
    hours: daily(9, 21),
    petRules: { pets: 'all', access: 'carrier' },
    source: 'demo',
  },
  {
    id: 'groom-scissors',
    name: 'Груминг-салон «Ножницы и лапы»',
    category: 'grooming',
    subtype: 'grooming',
    lat: 55.81575,
    lon: 37.61963,
    address: 'Аргуновская ул.',
    hours: daily(10, 21),
    services: ['Стрижка', 'Мытьё', 'Когти', 'Экспресс-линька'],
    petRules: { pets: 'all', access: 'inside' },
    partner: {
      title: '−20 % на первую стрижку',
      promoCode: 'GROOM20',
      bookingUrl: 'https://example.com/groom?utm_source=petsplace&utm_medium=map',
    },
    source: 'demo',
  },
  {
    id: 'shop-korm',
    name: 'Зоомагазин «Корм & Ко»',
    category: 'shop',
    subtype: 'pet-shop',
    lat: 55.81387,
    lon: 37.62048,
    address: 'Аргуновская ул.',
    hours: daily(9, 22),
    petRules: { pets: 'all', access: 'inside', waterBowl: true },
    partner: {
      title: '−10 % на корм для пользователей PetsPlace',
      promoCode: 'KORM10',
      bookingUrl: 'https://example.com/shop?utm_source=petsplace&utm_medium=map',
    },
    source: 'demo',
  },
  {
    id: 'event-expo',
    name: 'Выставка собак «Лапы Останкино»',
    category: 'event',
    subtype: 'exhibition',
    lat: 55.8209,
    lon: 37.6125,
    address: 'ул. Академика Королёва',
    hours: daily(10, 18),
    petRules: { pets: 'dogs', access: 'inside', waterBowl: true },
    event: {
      dateLabel: '14–15 ноября, сб–вс',
      ticket: 'Вход свободный, для участия в ринге — регистрация',
      program: [
        '12:00 — ринг пород',
        '14:00 — конкурс послушания',
        'Весь день — ветеринар на месте, чипирование',
      ],
      registrationUrl: 'https://example.com/expo?utm_source=petsplace&utm_medium=map',
    },
    source: 'demo',
  },
]

export const PLACES: Place[] = [...DEMO_PLACES, ...OSM_PLACES]

export const PETS: Pet[] = [
  {
    id: 'bim',
    name: 'Бим',
    nameGenitive: 'Бима',
    nameDative: 'Биму',
    nameInstrumental: 'Бимом',
    kind: 'dog',
    breed: 'Лабрадор',
    weightKg: 28,
    ageLabel: '3 года',
    nextVaccine: { title: 'Комплексная вакцинация', inDays: 3 },
    nextTreatment: { title: 'Обработка от клещей', inDays: 12 },
    size: 'large',
    energy: 'high',
  },
  {
    id: 'musya',
    name: 'Муся',
    nameGenitive: 'Муси',
    nameDative: 'Мусе',
    nameInstrumental: 'Мусей',
    kind: 'cat',
    breed: 'Британская',
    weightKg: 4,
    ageLabel: '5 лет',
    nextVaccine: { title: 'Прививка от бешенства', inDays: 21 },
    nextTreatment: { title: 'Обработка от паразитов', inDays: 5 },
    size: 'small',
    energy: 'low',
  },
]

export const LOST_PETS: LostPet[] = [
  {
    id: 'lost-laki',
    name: 'Лаки',
    kind: 'dog',
    description: 'Джек-рассел, рыжий ошейник, отзывается на кличку',
    lat: 55.8172,
    lon: 37.6201,
    hoursAgo: 2,
    demo: true,
  },
  {
    id: 'lost-dymka',
    name: 'Дымка',
    kind: 'cat',
    description: 'Серая кошка, белое пятно на груди, пугливая',
    lat: 55.8133,
    lon: 37.6146,
    hoursAgo: 5,
    demo: true,
  },
]
