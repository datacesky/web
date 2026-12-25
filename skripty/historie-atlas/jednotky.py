"""Historické okénko, krok 1: stavební kameny mapy.
Načte obce, okresy a kraje střední Evropy a vykreslí je do jednoho rastru (každý bod = jedna jednotka),
takže mezi zdroji nezůstanou škvíry ani překryvy. Výstup: jednotky.npy (rastr) a jednotky.json (názvy).

Zdroje: obce ČR ČÚZK/RÚIAN přes siwekm/czech-geojson · powiaty GUGiK přes ppatrzyk/polska-geojson (MIT) ·
obce a okresy Německa BKG VG250 (dl-de/by-2-0) přes npm german-administrative-areas · okresy Rakouska
Statistik Austria (CC BY 4.0) · okresy Slovenska ÚGKK SR (ZBGIS) přes drakh/slovakia-gps-data · ostatní
Natural Earth 10m (public domain).

    python3 skripty/historie-atlas/jednotky.py /tmp/historie-data
"""
import json, math, os, subprocess, sys
import numpy as np, cv2
from scipy import ndimage
from pyproj import Transformer

DATA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/historie-data'
GH = 'https://raw.githubusercontent.com'
ZDROJE = {
    'cz_obce.json': f'{GH}/siwekm/czech-geojson/master/obce.json',
    'pl_powiaty.json': f'{GH}/ppatrzyk/polska-geojson/master/powiaty/powiaty-medium.geojson',
    'pl_woj.json': f'{GH}/ppatrzyk/polska-geojson/master/wojewodztwa/wojewodztwa-medium.geojson',
    'at_bezirke.json': f'{GH}/ginseng666/GeoJSON-TopoJSON-Austria/master/2021/simplified-99.9/bezirke_999_geo.json',
    'ne_admin1.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
    'ne_land.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson',
    'ne_lakes.json': f'{GH}/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson',
    'hb_1938.json': f'{GH}/aourednik/historical-basemaps/master/geojson/world_1938.geojson',
    'sk_okresy.json': f'{GH}/drakh/slovakia-gps-data/master/GeoJSON/epsg_4326/districts_epsg_4326.geojson',
}   # gemeinden.geo.json a kreise.geo.json: npm pack german-administrative-areas
os.makedirs(DATA, exist_ok=True)
for s, url in ZDROJE.items():
    if not os.path.exists(f'{DATA}/{s}'):
        subprocess.run(['curl', '-sSL', '-o', f'{DATA}/{s}', url], check=True)

# ---------------------------------------------------------------- projekce (LAEA 15,5° v. d., 50° s. š.), stejná jako v prohlížeči
L0, F0 = math.radians(15.5), math.radians(50.0)
X0, Y0, MER, SIRKA, VYSKA = -0.12542994111377162, -0.10990035982489144, 5340.395869362236, 1400, 1239
Q = 6        # bodů rastru na jednotku mapy (1 bod = asi 200 m)
OKRAJ = 12   # přesah za okraj mapy v jednotkách, ať okraj nedělá čáru
def promitni(c):
    c = np.asarray(c, dtype=np.float64)
    l, f = np.radians(c[:, 0]), np.radians(c[:, 1])
    k = np.sqrt(2 / (1 + math.sin(F0) * np.sin(f) + math.cos(F0) * np.cos(f) * np.cos(l - L0)))
    x = k * np.cos(f) * np.sin(l - L0)
    y = -k * (math.cos(F0) * np.sin(f) - math.sin(F0) * np.cos(f) * np.cos(l - L0))
    return np.stack([(x - X0) * MER, (y - Y0) * MER], 1)

W, H = (SIRKA + 2 * OKRAJ) * Q, (VYSKA + 2 * OKRAJ) * Q
utm = Transformer.from_crs(25832, 4326, always_xy=True)
def kruhy(g):
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
    out = []
    for p in polys:
        for r in p:
            r = np.asarray(r, dtype=np.float64)[:, :2]
            if abs(r[0, 0]) > 400:
                r = np.stack(utm.transform(r[:, 0], r[:, 1]), 1)
            out.append(np.round((promitni(r) + OKRAJ) * Q * 16).astype(np.int32))
    return out

rastr = np.zeros((H, W), np.uint16)
jednotky = [None]
def pridej(zdroj, nazev, vyse, geom, kod=''):
    k = kruhy(geom)
    if not k:
        return
    b = np.concatenate(k) / 16
    if b[:, 0].max() < 0 or b[:, 1].max() < 0 or b[:, 0].min() > W or b[:, 1].min() > H:
        return
    jednotky.append({'z': zdroj, 'n': nazev, 'v': vyse, 'k': kod})
    m = np.zeros((H, W), np.uint8) if False else None
    cv2.fillPoly(rastr, k, len(jednotky) - 1, lineType=cv2.LINE_8, shift=4)

nacti = lambda s: json.load(open(f'{DATA}/{s}'))
# 1) hrubší jednotky (Natural Earth) naspod
JEMNE = {'Czech Republic', 'Czechia', 'Poland', 'Germany', 'Austria', 'Slovakia'}
for f in nacti('ne_admin1.json')['features']:
    p = f['properties']
    if p['admin'] in JEMNE or not f['geometry']:
        continue
    pridej('NE', p['name'], p['admin'], f['geometry'], p.get('region') or '')
print('NE', len(jednotky))
# 2) Německo: obce tam, kde na nich záleží (Sasko, Braniborsko, Horní Falc, Franky), jinde okresy
def prvky(x):
    for f in x:
        yield from (f['features'] if f.get('type') == 'FeatureCollection' else [f])
for f in prvky(nacti('kreise.geo.json')):
    p = f['properties']
    if not p['AGS'].startswith(('14', '12', '093', '094', '095')):
        pridej('DEk', p['GEN'], p['AGS'][:2], f['geometry'], p['AGS'])
for f in prvky(nacti('gemeinden.geo.json')):
    p = f['properties']
    if p['AGS'].startswith(('14', '12', '093', '094', '095')):
        pridej('DEg', p['GEN'], p['AGS'][:5], f['geometry'], p['AGS'])
print('DE', len(jednotky))
# 3) Polsko, Rakousko, Slovensko
from shapely.geometry import shape
woj = [(f['properties']['nazwa'], shape(f['geometry']).buffer(0)) for f in nacti('pl_woj.json')['features']]
for f in nacti('pl_powiaty.json')['features']:
    c = shape(f['geometry']).buffer(0).representative_point()
    w = next((n for n, g in woj if g.contains(c)), '?')
    pridej('PL', f['properties']['nazwa'].replace('powiat ', ''), w, f['geometry'])
for f in nacti('at_bezirke.json')['features']:
    pridej('AT', f['properties']['name'], f['properties']['iso'][0], f['geometry'], f['properties']['iso'])
for f in nacti('sk_okresy.json')['features']:
    pridej('SK', f['properties']['NM3'], '', f['geometry'], str(f['properties']['IDN3']))
print('PL, AT, SK', len(jednotky))
# 4) Česko po obcích navrch
for f in nacti('cz_obce.json')['features']:
    pridej('CZ', f['name'], f['id'][:6], f['geometry'], f['id'])
print('CZ', len(jednotky))

# škvíry vyplní nejbližší jednotka, moře zůstane prázdné
more = np.ones((H, W), np.uint8)
for f in nacti('ne_land.json')['features']:
    k = kruhy(f['geometry']) if f['geometry'] else []
    if k:
        cv2.fillPoly(more, k, 0, shift=4)
P = 1500
for y in range(0, H, P):
    for x in range(0, W, P):
        a, b = max(0, y - 90), max(0, x - 90)
        c = rastr[a:y + P + 90, b:x + P + 90]
        if (c == 0).any() and (c != 0).any():
            i = ndimage.distance_transform_edt(c == 0, return_distances=False, return_indices=True)
            v = c[i[0], i[1]]
            rastr[y:y + P, x:x + P] = v[y - a:y - a + P, x - b:x - b + P]
rastr[more > 0] = 0
# drobné ostrůvky a jezírka moře pryč
np.save(f'{DATA}/jednotky.npy', rastr)
json.dump(jednotky, open(f'{DATA}/jednotky.json', 'w'), ensure_ascii=False)
print('hotovo', rastr.shape, len(jednotky))
