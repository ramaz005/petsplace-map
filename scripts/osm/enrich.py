"""Второй проход: адреса для мест (дом, в котором стоит точка, или ближайший адрес) и ближайшая улица для площадок."""
import json, math, sys, osmium

PBF, POIS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
LAT0, LON0, R = 55.8176, 37.6172, 3700.0
K = math.pi / 180
COS = math.cos(LAT0 * K)

def xy(lat, lon):
    return ((lon - LON0) * K * COS * 6371000, (lat - LAT0) * K * 6371000)

ROADS = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian', 'primary_link', 'secondary_link', 'tertiary_link'}

class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.buildings = []; self.addrs = []; self.roads = []
    def node(self, n):
        t = n.tags
        if 'addr:housenumber' in t and 'addr:street' in t and n.location.valid():
            p = xy(n.location.lat, n.location.lon)
            if math.hypot(*p) < R: self.addrs.append((p, t['addr:street'], t['addr:housenumber']))
    def way(self, w):
        t = w.tags
        hw = t.get('highway')
        try:
            pts = [xy(nd.lat, nd.lon) for nd in w.nodes]
        except osmium.InvalidLocationError:
            return
        if not pts or min(math.hypot(*p) for p in pts) > R: return
        if 'addr:housenumber' in t and 'addr:street' in t:
            self.buildings.append((pts, t['addr:street'], t['addr:housenumber']))
            cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
            self.addrs.append(((cx, cy), t['addr:street'], t['addr:housenumber']))
        if hw in ROADS and t.get('name'):
            self.roads.append((pts, t['name']))

def inside(pt, poly):
    x, y = pt; c = False
    for i in range(len(poly)):
        x1, y1 = poly[i]; x2, y2 = poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def seg_dist(p, a, b):
    ax, ay = a; bx, by = b; px, py = p
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

h = H(); h.apply_file(PBF, locations=True)
print('buildings', len(h.buildings), 'addrs', len(h.addrs), 'roads', len(h.roads))
pois = json.load(open(POIS))
for poi in pois:
    t = poi['tags']; p = xy(poi['lat'], poi['lon'])
    if 'addr:street' in t and 'addr:housenumber' in t:
        poi['addr'] = [t['addr:street'], t['addr:housenumber'], 'own']
    else:
        hit = next(((s, n) for poly, s, n in h.buildings if inside(p, poly)), None)
        if hit: poi['addr'] = [hit[0], hit[1], 'building']
        else:
            best = min(h.addrs, key=lambda a: math.hypot(a[0][0] - p[0], a[0][1] - p[1]))
            d = math.hypot(best[0][0] - p[0], best[0][1] - p[1])
            if d < 45: poi['addr'] = [best[1], best[2], f'near {round(d)}m']
    best_road, best_d = None, 1e9
    for pts, name in h.roads:
        for i in range(1, len(pts)):
            d = seg_dist(p, pts[i - 1], pts[i])
            if d < best_d: best_road, best_d = name, d
    poi['street'] = [best_road, round(best_d)]
json.dump(pois, open(OUT, 'w'), ensure_ascii=False, indent=1)
for poi in pois:
    t = poi['tags']
    print(poi['d'], t.get('name', '—')[:28], '|', poi.get('addr'), '|', poi['street'])
