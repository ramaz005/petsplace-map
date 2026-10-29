"""
Превращает места из OpenStreetMap (после extract.py и enrich.py) в src/data/osm-places.ts.

Запуск из корня репозитория:
  python3 scripts/osm/extract.py Moscow.osm.pbf /tmp/pois.json
  python3 scripts/osm/enrich.py Moscow.osm.pbf /tmp/pois.json /tmp/pois-enriched.json
  python3 scripts/osm/build_places.py /tmp/pois-enriched.json 2026-10-24 > src/data/osm-places.ts
  pnpm exec prettier --write src/data/osm-places.ts

Выгрузка Москвы: https://download.bbbike.org/osm/bbbike/Moscow/ (© участники OpenStreetMap, ODbL).
"""

import json
import re
import sys

POIS, DATA_DATE = sys.argv[1], sys.argv[2]

DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
DAY_RX = r'(?:Mo|Tu|We|Th|Fr|Sa|Su)'
TIME_RX = r'\d{1,2}:\d{2}-\d{1,2}:\d{2}'


def minutes(clock):
    h, m = clock.split(':')
    return int(h) * 60 + int(m)


def parse_days(spec):
    days = set()
    for part in spec.split(','):
        if '-' in part:
            a, b = part.split('-')
            i, j = DAYS.index(a), DAYS.index(b)
            rng = range(i, j + 1) if i <= j else list(range(i, 7)) + list(range(0, j + 1))
            days.update(rng)
        else:
            days.add(DAYS.index(part))
    return days


def parse_hours(raw):
    """Простые правила opening_hours: «24/7», «Mo-Fr 09:00-20:00; Sa 10:00-18:00; Su off». Остальное — неизвестно."""
    if not raw:
        return {'kind': 'unknown'}
    text = raw.strip().replace('–', '-').replace('—', '-').replace(' - ', '-')
    text = re.sub(r'\b(mo|tu|we|th|fr|sa|su)\b', lambda m: m.group(1).capitalize(), text, flags=re.I)
    if text == '24/7':
        return {'kind': 'always'}
    week = [[] for _ in range(7)]
    for rule in [r.strip() for r in text.split(';') if r.strip()]:
        m = re.fullmatch(
            rf'(?:({DAY_RX}(?:-{DAY_RX})?(?:,{DAY_RX}(?:-{DAY_RX})?)*)\s+)?({TIME_RX}(?:,{TIME_RX})*|off|closed)',
            rule,
        )
        if not m:
            return {'kind': 'unknown'}
        days = parse_days(m.group(1)) if m.group(1) else set(range(7))
        intervals = []
        if m.group(2) not in ('off', 'closed'):
            for span in m.group(2).split(','):
                a, b = span.split('-')
                intervals.append([minutes(a), minutes(b)])
        for d in days:
            week[d] = intervals
    if all(day == [[0, 1440]] for day in week):
        return {'kind': 'always'}
    if all(len(day) == 1 and day == week[0] for day in week):
        return {'kind': 'daily', 'open': week[0][0][0], 'close': week[0][0][1]}
    return {'kind': 'weekly', 'days': week}


SHORT = [
    (r'^улица (.+)$', r'ул. \1'),
    (r'^(.+) улица$', r'\1 ул.'),
    (r'^проспект (.+)$', r'просп. \1'),
    (r'^(.+) проспект$', r'\1 просп.'),
    (r'^(.+) проезд$', r'\1 пр-д'),
    (r'^проезд (.+)$', r'пр-д \1'),
    (r'^(.+) переулок$', r'\1 пер.'),
    (r'^(.+) шоссе$', r'\1 ш.'),
    (r'^набережная (.+)$', r'наб. \1'),
    (r'^(.+) бульвар$', r'\1 б-р'),
]


def short_street(name):
    for rx, repl in SHORT:
        if re.match(rx, name):
            return re.sub(rx, repl, name)
    return name


def address(poi):
    if poi.get('addr'):
        street, house, _how = poi['addr']
        return f'{short_street(street)}, {house}'
    road, dist = poi.get('street') or [None, 1e9]
    if road and dist < 160:
        return f'{short_street(road)}, рядом'
    return 'Адрес уточняется'


def phone(tags):
    raw = tags.get('phone') or tags.get('contact:phone')
    if not raw:
        return None
    digits = re.sub(r'\D', '', raw.split(';')[0])
    if len(digits) == 11 and digits[0] in '78':
        d = digits[1:]
        return f'+7 {d[0:3]} {d[3:6]}-{d[6:8]}-{d[8:10]}'
    return None


def website(tags):
    url = tags.get('website') or tags.get('contact:website')
    if not url:
        return None
    url = url.split(';')[0].strip()
    if not url.startswith('http'):
        url = 'https://' + url
    return url


def category(tags):
    if tags.get('amenity') == 'veterinary' or tags.get('healthcare') == 'veterinary':
        return 'clinic', 'clinic'
    if tags.get('shop') == 'pet_grooming' or tags.get('craft') == 'pet_grooming':
        return 'grooming', 'grooming'
    if tags.get('amenity') == 'animal_training':
        return 'training', 'training'
    if tags.get('amenity') == 'animal_boarding':
        return 'boarding', 'boarding'
    if tags.get('leisure') == 'dog_park':
        return 'park', 'dog-park'
    if tags.get('shop') == 'pet':
        return 'shop', 'pet-shop'
    return None, None


# Магазины не для собак и кошек
SKIP_NAMES = {'Конный магазин'}

places = []
for poi in json.load(open(POIS)):
    tags = poi['tags']
    cat, subtype = category(tags)
    if not cat or tags.get('access') == 'private' or tags.get('name') in SKIP_NAMES:
        continue
    name = tags.get('name')
    if cat == 'park':
        if name == 'Кинологический центр':
            name = 'Площадка кинологического центра'
        elif not name:
            # Улица из адреса понятнее ближайшей дороги; «проектируемые проезды» людям ничего не говорят
            road = poi['addr'][0] if poi.get('addr') else (poi.get('street') or [None])[0]
            if road and 'проектируем' in road.lower():
                road = None
            name = f'Площадка для собак, {short_street(road)}' if road else 'Площадка для собак'
    if not name:
        continue
    place = {
        'id': 'osm-' + poi['osm'].replace('/', '-'),
        'name': name,
        'category': cat,
        'subtype': subtype,
        'lat': poi['lat'],
        'lon': poi['lon'],
        'address': address(poi),
        'hours': {'kind': 'always'} if cat == 'park' and not tags.get('opening_hours') else parse_hours(tags.get('opening_hours')),
        'source': 'osm',
        'osmId': poi['osm'],
    }
    if phone(tags):
        place['phone'] = phone(tags)
    if website(tags):
        place['website'] = website(tags)
    if cat == 'park':
        fenced = tags.get('barrier') == 'fence'
        park = {}
        if fenced:
            # Выгул без поводка разрешён на огороженной площадке (498-ФЗ, ст. 13)
            park['fenced'] = True
            park['offLeash'] = True
        if tags.get('lit') in ('yes', 'no'):
            park['lit'] = tags['lit'] == 'yes'
        place['park'] = park
    places.append(place)

print('// Сгенерировано scripts/osm/build_places.py из выгрузки OpenStreetMap. Руками не править.')
print('// Данные © участники OpenStreetMap, лицензия ODbL: https://www.openstreetmap.org/copyright')
print("import type { Place } from './types'")
print()
print('/** Дата выгрузки OpenStreetMap, из которой собраны места */')
print(f"export const OSM_DATA_DATE = '{DATA_DATE}'")
print()
print('export const OSM_PLACES: Place[] = ' + json.dumps(places, ensure_ascii=False, indent=2))
print(f'// {len(places)} мест', file=sys.stderr)
