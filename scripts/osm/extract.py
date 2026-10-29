import json, math, re, sys
import osmium

PBF, OUT = sys.argv[1], sys.argv[2]
LAT0, LON0, R = 55.8176, 37.6172, 3300.0

def dist(lat, lon):
    k = math.pi / 180
    dx = (lon - LON0) * k * math.cos(LAT0 * k) * 6371000
    dy = (lat - LAT0) * k * 6371000
    return math.hypot(dx, dy)

NAME_RX = re.compile(r'вет|зоо|груминг|грумер|кинолог|дрессир|передерж|гостиниц[аы] для (собак|животн)|pet|dog|собак|кошк|лап', re.I)

def interesting(t):
    a, s, l = t.get('amenity'), t.get('shop'), t.get('leisure')
    if a in ('veterinary', 'animal_boarding', 'animal_training', 'animal_shelter'): return True
    if t.get('healthcare') == 'veterinary': return True
    if s in ('pet', 'pet_grooming'): return True
    if l == 'dog_park': return True
    if t.get('dog') in ('yes', 'leashed', 'outside', 'unleashed') and a in ('cafe', 'restaurant', 'bar', 'pub', 'fast_food', 'ice_cream'): return True
    if s in ('chemist',) or a == 'pharmacy':
        return bool(re.search(r'вет|зоо', t.get('name', ''), re.I))
    if t.get('craft') == 'pet_grooming' or t.get('service') == 'pet_grooming': return True
    return False

KEEP = ['name', 'amenity', 'shop', 'leisure', 'healthcare', 'craft', 'dog', 'addr:street', 'addr:housenumber', 'addr:city',
        'opening_hours', 'phone', 'contact:phone', 'website', 'contact:website', 'barrier', 'fence_type', 'lit', 'surface',
        'operator', 'brand', 'description', 'check_date', 'animal_boarding', 'animal_training', 'veterinary', 'emergency',
        'level', 'access', 'contact:vk', 'contact:telegram', 'outdoor_seating', 'cuisine']

class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.items = []
    def add(self, kind, oid, lat, lon, tags):
        d = dist(lat, lon)
        if d > R: return
        t = {k: tags[k] for k in KEEP if k in tags}
        self.items.append({'osm': f'{kind}/{oid}', 'lat': round(lat, 6), 'lon': round(lon, 6), 'd': round(d), 'tags': t})
    def node(self, n):
        t = dict(n.tags)
        if t and interesting(t) and n.location.valid():
            self.add('node', n.id, n.location.lat, n.location.lon, t)
    def way(self, w):
        t = dict(w.tags)
        if not t or not interesting(t): return
        pts = [(nd.lat, nd.lon) for nd in w.nodes if nd.location.valid()]
        if not pts: return
        lat = sum(p[0] for p in pts) / len(pts); lon = sum(p[1] for p in pts) / len(pts)
        self.add('way', w.id, lat, lon, t)

h = H()
h.apply_file(PBF, locations=True)
h.items.sort(key=lambda x: x['d'])
json.dump(h.items, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(len(h.items))
