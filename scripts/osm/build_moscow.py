"""
Места для питомцев по всей Москве из OpenStreetMap → src/data/osm-places.ts.

Выгрузка в границах города (с Новой Москвой и Зеленоградом):
  https://download.openstreetmap.fr/extracts/russia/central_federal_district/moscow-latest.osm.pbf

Запуск из корня репозитория:
  pip install osmium shapely
  python3 scripts/osm/build_moscow.py moscow-latest.osm.pbf src/data/osm-places.ts

Два прохода по файлу:
  1. места (теги ниже) и границы районов и округов;
  2. здания с адресами, адресные точки и улицы — только рядом с найденными местами.
Данные © участники OpenStreetMap, лицензия ODbL.
"""

import collections
import datetime
import json
import math
import re
import sys

import osmium
from shapely import STRtree
from shapely.geometry import LineString, MultiPolygon, Point, Polygon

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from osm_common import parse_hours, phone, short_street, website  # noqa: E402

PBF, OUT = sys.argv[1], sys.argv[2]

# Местная проекция в метрах: для Москвы ошибка расстояний меньше процента
LAT0 = 55.75
KX = math.cos(math.radians(LAT0)) * 111_320
KY = 110_540


def xy(lon, lat):
    return (lon * KX, lat * KY)


# ——— Что считаем местом для питомцев ———

FOOD = {'cafe': 'cafe', 'restaurant': 'restaurant', 'bar': 'restaurant', 'pub': 'restaurant',
        'fast_food': 'cafe', 'ice_cream': 'cafe', 'biergarten': 'restaurant'}
LODGING = {'hotel', 'hostel', 'guest_house', 'apartment', 'motel'}
DOG_OK = {'yes', 'leashed', 'unleashed', 'outside', 'inside'}


def classify(t):
    """Категория и подтип по тегам или None. Только по тегам: названия дают слишком много ложных совпадений."""
    a, s, l = t.get('amenity'), t.get('shop'), t.get('leisure')
    name = t.get('name', '')
    if a == 'veterinary' or t.get('healthcare') == 'veterinary':
        return 'clinic', 'clinic'
    if s == 'pet_grooming' or t.get('craft') == 'pet_grooming':
        return 'grooming', 'grooming'
    if a == 'veterinary_pharmacy' or (a == 'pharmacy' and re.search(r'вет(еринар|аптек)', name, re.I)):
        return 'pharmacy', 'vet-pharmacy'
    if a == 'animal_boarding':
        return 'boarding', 'boarding'
    if a == 'animal_training':
        return 'training', 'training'
    if l == 'dog_park':
        return 'park', 'dog-park'
    if s == 'pet' or a == 'pet':
        return 'shop', 'pet-shop'
    dog = t.get('dog') or t.get('pets') or t.get('pets_allowed')
    if dog in DOG_OK:
        if a in FOOD:
            return 'petfriendly', FOOD[a]
        if t.get('tourism') in LODGING:
            return 'petfriendly', 'hotel'
        if s and s not in ('vacant',):
            return 'petfriendly', 'store'
    return None


KEEP = ['name', 'brand', 'amenity', 'shop', 'leisure', 'healthcare', 'craft', 'tourism', 'dog', 'pets',
        'addr:street', 'addr:housenumber', 'opening_hours', 'phone', 'contact:phone', 'website',
        'contact:website', 'url', 'barrier', 'lit', 'access', 'emergency']


class Places(osmium.SimpleHandler):
    """Проход 1: места, граница города (admin_level 4), округа (5) и районы (8)"""

    def __init__(self):
        super().__init__()
        self.items = []
        self.areas = {'4': [], '5': [], '8': []}
        self.skipped = collections.Counter()

    def add(self, osm_id, lon, lat, tags):
        kind = classify(tags)
        if not kind:
            return
        if tags.get('access') in ('private', 'no'):
            self.skipped['закрытый доступ'] += 1
            return
        self.items.append({'osm': osm_id, 'lon': lon, 'lat': lat, 'cat': kind,
                           'tags': {k: tags[k] for k in KEEP if k in tags}})

    def node(self, n):
        if n.tags and n.location.valid():
            t = dict(n.tags)
            if classify(t):
                self.add(f'node/{n.id}', n.location.lon, n.location.lat, t)

    def way(self, w):
        t = dict(w.tags)
        if not t or not classify(t):
            return
        pts = [(nd.lon, nd.lat) for nd in w.nodes if nd.location.valid()]
        if len(pts) < 1:
            return
        try:
            if len(pts) >= 4 and pts[0] == pts[-1]:
                c = Polygon(pts).representative_point()
                lon, lat = c.x, c.y
            else:
                raise ValueError
        except Exception:
            lon = sum(p[0] for p in pts) / len(pts)
            lat = sum(p[1] for p in pts) / len(pts)
        self.add(f'way/{w.id}', lon, lat, t)

    def area(self, a):
        t = dict(a.tags)
        if a.from_way():
            return
        if t.get('boundary') == 'administrative' and t.get('admin_level') in self.areas and t.get('name'):
            polys = []
            for outer in a.outer_rings():
                ring = [(n.lon, n.lat) for n in outer]
                holes = [[(n.lon, n.lat) for n in inner] for inner in a.inner_rings(outer)]
                if len(ring) >= 4:
                    polys.append(Polygon(ring, holes))
            if polys:
                self.areas[t['admin_level']].append((MultiPolygon(polys).buffer(0), t['name']))
            return
        # Площадки-мультиполигоны: редкость, но бывают
        if classify(t):
            c = MultiPolygon([Polygon([(n.lon, n.lat) for n in o]) for o in a.outer_rings()]).representative_point()
            self.add(f'relation/{a.orig_id()}', c.x, c.y, t)


print('Проход 1: места и районы…', file=sys.stderr)
p1 = Places()
p1.apply_file(PBF, locations=True, idx='flex_mem')
print(f'  найдено {len(p1.items)}, районов {len(p1.areas["8"])}, округов {len(p1.areas["5"])}', file=sys.stderr)

# Выгрузка захватывает и ближнее Подмосковье: Химки, Реутов, Балашиху. Оставляем только город
city = next(g for g, name in p1.areas['4'] if name == 'Москва')
inside_city = [it for it in p1.items if city.contains(Point(it['lon'], it['lat']))]
print(f'  за границей Москвы {len(p1.items) - len(inside_city)}', file=sys.stderr)
p1.items = inside_city

# ——— Дубли: одна точка и контур одного места, две точки рядом ———
CELL = 0.0006  # ≈40–65 м


def cell(lon, lat):
    return (int(lon / CELL), int(lat / CELL))


def dist_m(a, b):
    return math.hypot((a['lon'] - b['lon']) * KX, (a['lat'] - b['lat']) * KY)


def norm_name(t):
    return re.sub(r'[^a-zа-я0-9]', '', (t.get('name') or t.get('brand') or '').lower().replace('ё', 'е'))


grid = collections.defaultdict(list)
kept, dupes = [], 0
# Сначала контуры и объекты с бо́льшим числом тегов: они полнее
for it in sorted(p1.items, key=lambda i: (-len(i['tags']), i['osm'])):
    cx, cy = cell(it['lon'], it['lat'])
    near = [o for dx in (-1, 0, 1) for dy in (-1, 0, 1) for o in grid[(cx + dx, cy + dy)]]
    limit = 60 if it['cat'][0] == 'park' else 30
    if any(o['cat'][0] == it['cat'][0] and norm_name(o['tags']) == norm_name(it['tags']) and dist_m(o, it) < limit
           for o in near):
        dupes += 1
        continue
    grid[(cx, cy)].append(it)
    kept.append(it)
print(f'  дублей убрано {dupes}', file=sys.stderr)

# ——— Проход 2: адреса и улицы рядом с местами ———
NEAR_CELL = 0.004  # ≈250–450 м
near_cells = set()
for it in kept:
    cx, cy = int(it['lon'] / NEAR_CELL), int(it['lat'] / NEAR_CELL)
    near_cells.update((cx + dx, cy + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1))


def is_near(lon, lat):
    return (int(lon / NEAR_CELL), int(lat / NEAR_CELL)) in near_cells


ROADS = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian',
         'primary_link', 'secondary_link', 'tertiary_link', 'trunk', 'service'}


class Context(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.buildings, self.addrs, self.roads = [], [], []

    def node(self, n):
        t = n.tags
        if 'addr:housenumber' in t and 'addr:street' in t and n.location.valid() and is_near(n.location.lon, n.location.lat):
            self.addrs.append((Point(xy(n.location.lon, n.location.lat)), t['addr:street'], t['addr:housenumber']))

    def way(self, w):
        t = w.tags
        has_addr = 'addr:housenumber' in t and 'addr:street' in t
        road = t.get('highway') in ROADS and t.get('name')
        if not has_addr and not road:
            return
        try:
            first = w.nodes[0]
            if not is_near(first.lon, first.lat):
                return
            pts = [xy(nd.lon, nd.lat) for nd in w.nodes]
        except osmium.InvalidLocationError:
            return
        if has_addr and len(pts) >= 4 and pts[0] == pts[-1]:
            poly = Polygon(pts)
            if poly.is_valid:
                self.buildings.append((poly, t['addr:street'], t['addr:housenumber']))
                self.addrs.append((poly.centroid, t['addr:street'], t['addr:housenumber']))
        if road and len(pts) >= 2:
            self.roads.append((LineString(pts), t['name']))


print('Проход 2: адреса и улицы…', file=sys.stderr)
p2 = Context()
p2.apply_file(PBF, locations=True, idx='flex_mem')
print(f'  зданий {len(p2.buildings)}, адресов {len(p2.addrs)}, улиц {len(p2.roads)}', file=sys.stderr)

b_tree = STRtree([b[0] for b in p2.buildings])
a_tree = STRtree([a[0] for a in p2.addrs])
r_tree = STRtree([r[0] for r in p2.roads])
d8_tree = STRtree([a[0] for a in p1.areas['8']])
d5_tree = STRtree([a[0] for a in p1.areas['5']])


def area_name(tree, items, lon, lat):
    pt = Point(lon, lat)
    for i in tree.query(pt, predicate='within'):
        return items[i][1]
    return None


def district_label(name):
    """«Останкинский район», «район Марьина Роща», «поселение Сосенское» — как в городе и говорят"""
    if not name:
        return None
    return name.replace('муниципальный округ ', 'район ').replace('Муниципальный округ ', 'район ')


def address(it):
    t = it['tags']
    p = Point(xy(it['lon'], it['lat']))
    if 'addr:street' in t and 'addr:housenumber' in t:
        return f"{short_street(t['addr:street'])}, {t['addr:housenumber']}"
    for i in b_tree.query(p, predicate='within'):
        _, street, num = p2.buildings[i]
        return f'{short_street(street)}, {num}'
    if len(p2.addrs):
        i = a_tree.nearest(p)
        pt, street, num = p2.addrs[i]
        if pt.distance(p) < 45:
            return f'{short_street(street)}, {num}'
    if len(p2.roads):
        i = r_tree.nearest(p)
        line, name = p2.roads[i]
        if line.distance(p) < 160 and 'проектируем' not in name.lower():
            return f'{short_street(name)}, рядом'
    return None


# ——— Сборка ———
TITLES = {'clinic': 'Ветклиника', 'grooming': 'Груминг', 'shop': 'Зоомагазин', 'pharmacy': 'Ветаптека',
          'boarding': 'Передержка', 'training': 'Кинолог'}
places, stats, no_name = [], collections.Counter(), collections.Counter()
for it in kept:
    t = it['tags']
    cat, subtype = it['cat']
    addr = address(it)
    name = t.get('name') or t.get('brand')
    if cat == 'park':
        if name in (None, 'Площадка для выгула собак', 'Площадка для собак', 'Собачья площадка'):
            road = addr.split(',')[0] if addr else None
            name = f'Площадка для собак, {road}' if road else 'Площадка для собак'
    elif not name:
        # Безымянное место без адреса человеку ничего не даёт
        if not addr:
            no_name[cat] += 1
            continue
        name = TITLES.get(cat, 'Место для питомцев')
    place = {
        'id': 'osm-' + it['osm'].replace('/', '-'),
        'name': name.strip(),
        'category': cat,
        'subtype': subtype,
        'lat': round(it['lat'], 6),
        'lon': round(it['lon'], 6),
        'address': addr or 'Адрес уточняется',
        'hours': {'kind': 'always'} if cat == 'park' and not t.get('opening_hours') else parse_hours(t.get('opening_hours')),
        'source': 'osm',
        'osmId': it['osm'],
    }
    district = district_label(area_name(d8_tree, p1.areas['8'], it['lon'], it['lat']))
    okrug = area_name(d5_tree, p1.areas['5'], it['lon'], it['lat'])
    if district:
        place['district'] = district
    if okrug:
        place['okrug'] = okrug
    if phone(t):
        place['phone'] = phone(t)
    if website(t):
        place['website'] = website(t)
    if cat == 'park':
        park = {}
        if t.get('barrier') == 'fence':
            # Без поводка можно только на огороженной площадке (498-ФЗ, ст. 13)
            park['fenced'] = True
            park['offLeash'] = True
        if t.get('lit') in ('yes', 'no'):
            park['lit'] = t['lit'] == 'yes'
        place['park'] = park
    places.append(place)
    stats[cat] += 1

places.sort(key=lambda p: (p['category'], p['id']))
hours_known = sum(1 for p in places if p['hours']['kind'] != 'unknown')
date = datetime.date.today().isoformat() if len(sys.argv) < 4 else sys.argv[3]

# Данные — в JSON рядом с модулем: литерал на две тысячи объектов TypeScript не переваривает,
# а JSON.parse к тому же быстрее разбирается браузером
json_path = OUT.rsplit('.', 1)[0] + '.json'
with open(json_path, 'w') as f:
    f.write('[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in places) + '\n]\n')
module = json_path.rsplit('/', 1)[-1]
with open(OUT, 'w') as f:
    f.write('// Сгенерировано scripts/osm/build_moscow.py из выгрузки OpenStreetMap по границе Москвы. Руками не править.\n')
    f.write('// Данные © участники OpenStreetMap, лицензия ODbL: https://www.openstreetmap.org/copyright\n')
    f.write(f"import raw from './{module}?raw'\n")
    f.write("import type { Place } from './types'\n\n")
    f.write('/** Дата выгрузки OpenStreetMap, из которой собраны места */\n')
    f.write(f"export const OSM_DATA_DATE = '{date}'\n\n")
    f.write(f'/** Места по всей Москве: {len(places)} */\n')
    f.write('export const OSM_PLACES = JSON.parse(raw) as Place[]\n')

print(f'Готово: {len(places)} мест → {OUT}, {json_path}', file=sys.stderr)
for k, v in stats.most_common():
    print(f'  {k}: {v}', file=sys.stderr)
print(f'  с часами работы: {hours_known}, с телефоном: {sum(1 for p in places if "phone" in p)}, '
      f'с сайтом: {sum(1 for p in places if "website" in p)}, с районом: {sum(1 for p in places if "district" in p)}',
      file=sys.stderr)
print(f'  без адреса: {sum(1 for p in places if p["address"] == "Адрес уточняется")}', file=sys.stderr)
print(f'  пропущено безымянных без адреса: {dict(no_name)}, закрытых: {dict(p1.skipped)}', file=sys.stderr)
