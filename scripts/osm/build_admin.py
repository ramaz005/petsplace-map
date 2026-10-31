"""
Границы Москвы, округов и районов из OpenStreetMap → public/data/moscow-admin.json.

Запуск из корня репозитория (та же выгрузка, что для мест):
  python3 scripts/osm/build_admin.py moscow-latest.osm.pbf public/data/moscow-admin.json

Одна коллекция GeoJSON, слой на карте выбирает объекты по свойству kind:
  mask — всё вокруг города (приглушаем), city — граница города, okrug / district — границы,
  okrug-label / district-label — точки подписей.
Данные © участники OpenStreetMap, лицензия ODbL.
"""

import json
import re
import sys

import osmium
from shapely.geometry import MultiPolygon, Polygon, mapping
from shapely.ops import polylabel

PBF, OUT = sys.argv[1], sys.argv[2]

ABBR = {
    'Центральный': 'ЦАО', 'Северный': 'САО', 'Северо-Восточный': 'СВАО', 'Восточный': 'ВАО',
    'Юго-Восточный': 'ЮВАО', 'Южный': 'ЮАО', 'Юго-Западный': 'ЮЗАО', 'Западный': 'ЗАО',
    'Северо-Западный': 'СЗАО', 'Зеленоградский': 'ЗелАО', 'Новомосковский': 'НАО', 'Троицкий': 'ТАО',
}


class Areas(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.items = {'4': [], '5': [], '8': []}

    def area(self, a):
        t = a.tags
        if a.from_way() or t.get('boundary') != 'administrative' or t.get('admin_level') not in self.items:
            return
        polys = []
        for outer in a.outer_rings():
            ring = [(n.lon, n.lat) for n in outer]
            holes = [[(n.lon, n.lat) for n in inner] for inner in a.inner_rings(outer)]
            if len(ring) >= 4:
                polys.append(Polygon(ring, holes))
        if polys:
            self.items[t['admin_level']].append((t.get('name', ''), MultiPolygon(polys).buffer(0)))


h = Areas()
h.apply_file(PBF, locations=True, idx='flex_mem')
city = next(g for name, g in h.items['4'] if name == 'Москва')


def parts(geom):
    return list(geom.geoms) if geom.geom_type == 'MultiPolygon' else [geom]


def rounded(geom, tolerance):
    g = geom.simplify(tolerance, preserve_topology=True)
    return json.loads(json.dumps(mapping(g)), parse_float=lambda v: round(float(v), 5))


def label_point(geom):
    biggest = max(parts(geom), key=lambda p: p.area)
    return polylabel(biggest, tolerance=0.0005)


def district_label(name):
    """«Останкинский район» → «Останкинский», «район Марьино» → «Марьино»"""
    name = re.sub(r'^(район|поселение|муниципальный округ|городской округ)\s+', '', name, flags=re.I)
    name = re.sub(r'\s+район$', '', name)
    return name


features = []

# Всё вокруг города: прямоугольник с «дырами» на месте Москвы
w, s, e, n = city.bounds
outer = [(w - 12, s - 8), (e + 12, s - 8), (e + 12, n + 8), (w - 12, n + 8), (w - 12, s - 8)]
holes = [list(p.simplify(0.0004).exterior.coords) for p in parts(city)]
mask = Polygon(outer, holes)
features.append({'type': 'Feature', 'properties': {'kind': 'mask'}, 'geometry': rounded(mask, 0)})
features.append({'type': 'Feature', 'properties': {'kind': 'city'}, 'geometry': rounded(city, 0.0004)})

for name, geom in sorted(h.items['5']):
    if not geom.intersects(city):
        continue
    short = name.replace(' административный округ', '')
    features.append({'type': 'Feature', 'properties': {'kind': 'okrug', 'name': name},
                     'geometry': rounded(geom, 0.0004)})
    pt = label_point(geom)
    features.append({'type': 'Feature',
                     'properties': {'kind': 'okrug-label', 'abbr': ABBR.get(short, short), 'name': short},
                     'geometry': {'type': 'Point', 'coordinates': [round(pt.x, 5), round(pt.y, 5)]}})

districts = 0
for name, geom in sorted(h.items['8']):
    # Только районы внутри города: соседние районы области в выгрузку тоже попадают
    if geom.intersection(city).area < geom.area * 0.5:
        continue
    districts += 1
    features.append({'type': 'Feature', 'properties': {'kind': 'district', 'name': name},
                     'geometry': rounded(geom, 0.0003)})
    pt = label_point(geom)
    features.append({'type': 'Feature', 'properties': {'kind': 'district-label', 'name': district_label(name)},
                     'geometry': {'type': 'Point', 'coordinates': [round(pt.x, 5), round(pt.y, 5)]}})

with open(OUT, 'w') as f:
    json.dump({'type': 'FeatureCollection', 'features': features}, f, ensure_ascii=False, separators=(',', ':'))
okrugs = sum(1 for x in features if x['properties']['kind'] == 'okrug')
print(f'Готово: {OUT} — округов {okrugs}, районов {districts}', file=sys.stderr)
