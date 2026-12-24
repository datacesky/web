# Tvary států pro stránky Největší státy světa (src/data/staty-tvary.json a public/data/staty-tvary.json).
# Každý stát je v plochojevném promítání se středem ve svém těžišti a má v kresbě vždy stejnou plochu (NORMA),
# velikost podle obyvatel nebo rozlohy tak určí jen šířka na stránce. Hranice podle českého stanoviska:
# Krym k Ukrajině, Abcházie a Jižní Osetie ke Gruzii, Severní Kypr ke Kypru, Kosovo samostatně.
# Spuštění: python3 skripty/staty_tvary.py SLOZKA (v ní ne_10m_admin_0_countries.geojson a ne_10m_admin_1_states_provinces.geojson
# z github.com/nvkelso/natural-earth-vector). Potřebuje shapely a pyproj.
import json, math, sys
import numpy as np
from pathlib import Path
from pyproj import Transformer
from shapely.geometry import shape, box, Point, MultiPolygon
from shapely import transform as posun_bodu
from shapely.ops import unary_union
from shapely.validation import make_valid

GEO, WEB = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
NORMA = 250_000  # plocha každého tvaru v jednotkách kresby
PRESNE = set('IND CHN USA IDN PAK NGA BRA BGD RUS ETH CAN AUS ARG KAZ DZA CZE'.split())
KODY = {'KOS': 'UNK', 'PSX': 'PSE', 'SDS': 'SSD', 'SOL': 'SOM', 'CYN': 'CYP', 'CNM': 'CYP', 'KAB': 'KAZ'}
# Bez vzdálených ostrovů a zámořských území, která nejsou v rozloze nebo by tvar rozhodila (z. d., j. š., v. d., s. š.)
VYREZ = {'FRA': (-6, 41, 10, 52), 'NOR': (3, 57, 32, 72), 'NLD': (3, 50, 8, 54), 'USA': (-179.9, 24, -60, 72), 'ESP': (-10, 35.5, 5, 44.5), 'PRT': (-10, 36, -6, 43),
         'CHL': (-77, -56.5, -66, -17), 'ECU': (-82, -6, -75, 2), 'AUS': (112, -45, 155, -9), 'ZAF': (15, -36, 34, -21), 'JPN': (127.5, 30, 147, 46), 'BRA': (-75, -34, -34, 6),
         'IND': (67, 7, 98, 38), 'COL': (-80, -5, -66, 13), 'NZL': (166, -48, 179, -34), 'DNK': (7, 54, 16, 58), 'CRI': (-86.5, 8, -82, 12), 'VEN': (-74, 0, -59, 13), 'GNQ': (8, 0.8, 12, 4), 'YEM': (41, 12, 55, 20),
         'MUS': (57, -21, 58, -19.5), 'MEX': (-118.5, 14, -86, 33), 'GRC': (19, 34.5, 28.6, 42), 'MYS': (99, 0, 120, 8), 'ATG': (-62.2, 16.9, -61.4, 17.9), 'TTO': (-62, 10, -60.4, 11.5)}
STRED = {'RUS': (98, 62), 'USA': (-108, 47), 'IDN': (118, -2)}

adm = json.load(open(GEO / 'ne_10m_admin_0_countries.geojson'))['features']
kraje = json.load(open(GEO / 'ne_10m_admin_1_states_provinces.geojson'))['features']
g = {}
for f in adm:
    k = f['properties']['ADM0_A3']; k = KODY.get(k, k)
    g[k] = unary_union([g[k], make_valid(shape(f['geometry']))]) if k in g else make_valid(shape(f['geometry']))
krym = unary_union([make_valid(shape(f['geometry'])) for f in kraje if f['properties']['name'] in ('Crimea', 'Sevastopol')])
okoli = krym.buffer(0.05)
kus, navic = g['RUS'].intersection(okoli), krym.difference(g['RUS'])
g['RUS'] = g['RUS'].difference(okoli); g['UKR'] = unary_union([g['UKR'], kus, navic]).buffer(0.002)
assert g['UKR'].contains(Point(34.1, 45.0)) and not g['RUS'].contains(Point(34.1, 45.0)), 'Krym'
assert g['GEO'].contains(Point(41.0, 43.0)) and g['CYP'].buffer(0.01).contains(Point(33.4, 35.3))

casti = lambda x: [p for p in getattr(x, 'geoms', [x]) if p.geom_type == 'Polygon'] if x.geom_type != 'GeometryCollection' else [q for p in x.geoms for q in casti(p)]

uprav = lambda x, f: posun_bodu(x, lambda b: np.column_stack(f(b[:, 0], b[:, 1])))

def cesta(poly):
    o = []
    for p in poly:
        for r in [p.exterior, *p.interiors]:
            b = [(round(x), round(y)) for x, y in r.coords][:-1]
            b = [q for i, q in enumerate(b) if q != b[i - 1]]
            if len(b) < 3: continue
            s = f'M{b[0][0]} {b[0][1]}l' + ' '.join(f'{b[i][0]-b[i-1][0]} {b[i][1]-b[i-1][1]}' for i in range(1, len(b))) + 'z'
            o.append(s.replace(' -', '-'))
    return ''.join(o)

def tvar(k):
    x = g[k]
    if k in VYREZ: x = x.intersection(box(*VYREZ[k]))
    if k in STRED: lon, lat = STRED[k]
    else:
        # střed i pro státy přes 180. poledník
        c = max(casti(x), key=lambda p: p.area).centroid; lon, lat = c.x, c.y
    pr = Transformer.from_crs('EPSG:4326', f'+proj=laea +lat_0={lat} +lon_0={lon} +ellps=WGS84', always_xy=True).transform
    y = make_valid(uprav(x.segmentize(0.5), pr))
    y = unary_union([q.buffer(0) for q in casti(y)])
    # Roztroušená souostroví (Kiribati, Maledivy): jen ostrovy kolem toho největšího
    p = sorted(casti(y), key=lambda q: -q.area)
    while True:
        x0, y0, x1, y1 = MultiPolygon(p).bounds
        if max(x1 - x0, y1 - y0) < 4.2 * math.sqrt(sum(q.area for q in p)) or len(p) == 1: break
        p.remove(max(p[1:], key=lambda q: q.distance(p[0])))
    y = MultiPolygon(p); m = math.sqrt(NORMA / y.area)
    y = uprav(y, lambda a, b: (a * m, -b * m))
    tol, mini = (1.3, 22) if k in PRESNE else (1.1, 40)
    if k in ('CAN', 'IDN'): mini = 60  # tisíce ostrovů, které by v kresbě nebyly vidět
    p = casti(y); nej = max(q.area for q in p)
    p = [q for q in p if q.area > min(mini, nej * 0.3)]
    p = casti(unary_union([q.simplify(tol) for q in p]).buffer(0))
    p = [type(q)(q.exterior, [r for r in q.interiors if type(q)(r).area > mini]) for q in p]
    pl = sum(q.area for q in p); m = math.sqrt(NORMA / pl)
    x0, y0, x1, y1 = MultiPolygon(p).bounds
    p = [uprav(q, lambda a, b: ((a - x0) * m, (b - y0) * m)) for q in p]
    return [math.ceil((x1 - x0) * m), math.ceil((y1 - y0) * m), cesta(p)]

staty = [z['c'] for z in json.load(open(WEB / 'public/data/hra-vlajky.json'))['zeme']]
chybi = [k for k in staty if k not in g]
assert not chybi, chybi
out = {k: tvar(k) for k in staty}
json.dump({k: v for k, v in out.items() if k in PRESNE}, open(WEB / 'src/data/staty-tvary.json', 'w'), separators=(',', ':'))
print('nejširší', sorted(((max(v[:2]), k) for k, v in out.items()), reverse=True)[:8])
json.dump(out, open(WEB / 'public/data/staty-tvary.json', 'w'), separators=(',', ':'))
for k in sorted(PRESNE): print(k, out[k][0], out[k][1], len(out[k][2]))
