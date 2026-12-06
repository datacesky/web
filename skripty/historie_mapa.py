"""Mapa v čase (stránka /historie/): území českého státu v jednotlivých obdobích jako SVG cesty.

Hranice jsou přibližné a skládají se z hotových dílů:
- české země z okresů (GitHub siwekm/czech-geojson, okresy.json a kraje.json; hranice Čech a Moravy
  vedená po okresech: Havlíčkobrodsko, Pelhřimovsko a Svitavsko k Čechám, zbytek Vysočiny k Moravě),
- Slezsko, Lužice, Rakousy a Braniborsko z dnešních správních celků (Natural Earth admin 1, 10m),
- Velká Morava, Polsko a Uhry v daném roce a Československo z historical-basemaps (A. Ourednik),
- dnešní státy jako podklad z Natural Earth admin 0 (50m).

Spuštění (data stáhne do složky v argumentu, výsledek zapíše do src/data/historie-mapa.json):
    python3 skripty/historie_mapa.py /tmp/historie-data
"""
import json, math, os, subprocess, sys
from shapely.geometry import shape, mapping, box, Polygon, MultiPolygon
from shapely.ops import unary_union

DATA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/historie-data'
VYSTUP = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'historie-mapa.json')
os.makedirs(DATA, exist_ok=True)
ZDROJE = {
    'okresy.json': 'https://raw.githubusercontent.com/siwekm/czech-geojson/master/okresy.json',
    'kraje.json': 'https://raw.githubusercontent.com/siwekm/czech-geojson/master/kraje.json',
    'admin1.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
    'countries.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson',
}
for rok in ('900', '1300', '1500', '1880', '1930', '1938', '1945'):
    ZDROJE[f'world_{rok}.geojson'] = f'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_{rok}.geojson'
for soubor, url in ZDROJE.items():
    cesta = os.path.join(DATA, soubor)
    if not os.path.exists(cesta):
        subprocess.run(['curl', '-sSL', '-o', cesta, url], check=True)


def nacti(soubor):
    return json.load(open(os.path.join(DATA, soubor)))['features']


def g(f):
    return shape(f['geometry']).buffer(0)


# ---------- české země z okresů
okresy = {f.get('id', '')[:6]: g(f) for f in nacti('okresy.json')}
MORAVA = {'CZ0632', 'CZ0634', 'CZ0635', 'CZ0641', 'CZ0642', 'CZ0643', 'CZ0644', 'CZ0645', 'CZ0646', 'CZ0647',
          'CZ0721', 'CZ0722', 'CZ0723', 'CZ0724', 'CZ0712', 'CZ0713', 'CZ0714', 'CZ0715', 'CZ0804'}
SLEZSKO_CZ = {'CZ0711', 'CZ0801', 'CZ0802', 'CZ0803', 'CZ0805', 'CZ0806'}
cesko = unary_union([g(f) for f in nacti('kraje.json')])
morava = unary_union([v for k, v in okresy.items() if k in MORAVA])
slezsko_cz = unary_union([v for k, v in okresy.items() if k in SLEZSKO_CZ])
cechy = cesko.difference(morava).difference(slezsko_cz)
jadro = cesko  # Čechy, Morava a české Slezsko

# ---------- dnešní správní celky
adm = nacti('admin1.geojson')
def adm1(stat, *nazvy):
    return unary_union([g(f) for f in adm if f['properties'].get('admin') == stat and f['properties'].get('name') in nazvy])

zeme = nacti('countries.geojson')
def stat(nazev):
    return unary_union([g(f) for f in zeme if f['properties'].get('NAME') == nazev or f['properties'].get('ADMIN') == nazev])

sasko, branib = adm1('Germany', 'Sachsen'), adm1('Germany', 'Brandenburg')
# Lužice: přibližný obrys podle řek (Pulsnice na západě, Kvisa a Bobr na východě), oříznutý pevninou Německa a Polska
pevnina = unary_union([sasko, branib, adm1('Poland', 'Lower Silesian', 'Lubusz')])
HORNI_LUZICE = Polygon([(14.02, 51.28), (14.05, 51.12), (14.25, 50.98), (14.55, 50.92), (14.82, 50.87), (15.05, 50.95), (15.3, 51.0),
                        (15.4, 51.2), (15.28, 51.3), (14.98, 51.4), (14.62, 51.45), (14.25, 51.43)])
DOLNI_LUZICE = Polygon([(13.62, 51.6), (13.85, 51.42), (14.25, 51.43), (14.62, 51.45), (14.98, 51.4), (15.28, 51.3), (15.55, 51.5),
                        (15.45, 51.75), (15.05, 51.95), (14.6, 52.08), (14.15, 52.1), (13.8, 51.95)])
horni_luzice = HORNI_LUZICE.intersection(pevnina)
dolni_luzice = DOLNI_LUZICE.intersection(pevnina)
luzice = unary_union([horni_luzice, dolni_luzice])
braniborsko = unary_union([branib, adm1('Germany', 'Berlin')]).difference(DOLNI_LUZICE)
HORNI_SLEZSKO_VYCHOD = Polygon([(17.5, 49.85), (18.85, 49.85), (19.0, 49.95), (19.1, 50.1), (19.15, 50.25), (19.2, 50.45), (19.05, 50.75), (18.6, 50.95), (17.5, 50.95)])
slezsko_pl = unary_union([adm1('Poland', 'Lower Silesian', 'Opole'), adm1('Poland', 'Silesian').intersection(HORNI_SLEZSKO_VYCHOD)]).difference(DOLNI_LUZICE).difference(HORNI_LUZICE)
slezsko = unary_union([slezsko_pl, slezsko_cz]).difference(cesko).buffer(0)
rakousy = adm1('Austria', 'Wien', 'Niederösterreich', 'Oberösterreich')
styrsko_korutany = unary_union([adm1('Austria', 'Steiermark', 'Kärnten'), stat('Slovenia')])


def hb(rok, nazev):
    return unary_union([g(f) for f in nacti(f'world_{rok}.geojson') if f['properties'].get('NAME') == nazev])

velka_morava = hb('900', 'Great Moravia')
polsko_1300 = hb('1300', 'Poland')
uhry_1300 = hb('1300', 'Hungary')
uhry_1500 = hb('1500', 'Imperial Hungary')
monarchie = hb('1880', 'Austria Hungary')
csr_1930 = hb('1930', 'Czechoslovakia')
csr_1938 = hb('1938', 'Czechoslovakia')
csr_1945 = hb('1945', 'Czechoslovakia')
def chaikin(geom, kolo=3):
    # zaoblení hrubého obrysu z historical-basemaps (jen vzhled, hranice zůstává přibližná)
    def kruh(c):
        for _ in range(kolo):
            n = []
            for (x0, y0), (x1, y1) in zip(c[:-1], c[1:]):
                n += [(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1), (0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1)]
            c = n + [n[0]]
        return c
    polys = [geom] if isinstance(geom, Polygon) else list(geom.geoms)
    return unary_union([Polygon(kruh(list(p.exterior.coords))) for p in polys]).buffer(0)

protektorat = chaikin(csr_1938).intersection(cesko)
zabrane_1938 = cesko.difference(protektorat)

# ---------- projekce (Lambertova azimutální stejnoplochá, střed 15,5° v. d., 50° s. š.)
L0, F0 = math.radians(15.5), math.radians(50.0)
def laea(lon, lat):
    l, f = math.radians(lon), math.radians(lat)
    k = math.sqrt(2 / (1 + math.sin(F0) * math.sin(f) + math.cos(F0) * math.cos(f) * math.cos(l - L0)))
    return k * math.cos(f) * math.sin(l - L0), -k * (math.cos(F0) * math.sin(f) - math.sin(F0) * math.cos(f) * math.cos(l - L0))

from shapely.ops import transform
VYREZ = box(6.0, 42.0, 27.0, 57.0)  # hrubý geografický ořez před promítnutím
X0, X1 = laea(9.6, 50.0)[0], laea(23.4, 50.0)[0]
Y0, Y1 = laea(15.5, 54.7)[1], laea(15.5, 45.2)[1]
SIRKA = 1000
MER = SIRKA / (X1 - X0)
VYSKA = round((Y1 - Y0) * MER)
RAM = box(0, 0, SIRKA, VYSKA)

def bod(lon, lat):
    x, y = laea(lon, lat)
    return round((x - X0) * MER, 1), round((y - Y0) * MER, 1)

def _proj(x, y, z=None):
    import numpy as np
    xs, ys = np.atleast_1d(x), np.atleast_1d(y)
    out = [bod(a, b) for a, b in zip(xs, ys)]
    return tuple(o[0] for o in out), tuple(o[1] for o in out)

def cesta(geom, tol=0.012):
    geom = geom.intersection(VYREZ).simplify(tol, preserve_topology=True)
    geom = transform(_proj, geom).buffer(0).intersection(RAM)
    polys = [geom] if isinstance(geom, Polygon) else [p for p in getattr(geom, 'geoms', []) if isinstance(p, Polygon)]
    casti = []
    for p in polys:
        if p.area < 4:
            continue
        for kruh in [p.exterior, *p.interiors]:
            casti.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in kruh.coords) + 'Z')
    return ''.join(casti)

# ---------- podklad: dnešní státy
PODKLAD = ['Czechia', 'Germany', 'Poland', 'Austria', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia', 'Switzerland',
           'Italy', 'Denmark', 'Netherlands', 'Belgium', 'Luxembourg', 'France', 'Lithuania', 'Belarus', 'Ukraine',
           'Romania', 'Serbia', 'Bosnia and Herz.', 'Liechtenstein', 'Russia', 'Sweden', 'Moldova']
podklad = [cesta(g(f), 0.02) for f in zeme if f['properties'].get('NAME') in PODKLAD and g(f).intersects(VYREZ)]

# Vrstvy pro každé období: druh = jadro (české země), koruna (další země Koruny), unie (stejný panovník, jiný stát),
# zabrane (ztracené území), monarchie (širší stát, ve kterém české země byly)
OBDOBI = {
    'velka-morava': [('unie', velka_morava)],
    'premyslovci': [('jadro', jadro)],
    'otakar': [('jadro', jadro), ('koruna', rakousy), ('koruna', styrsko_korutany)],
    'tri-koruny': [('jadro', jadro), ('unie', polsko_1300), ('unie', uhry_1300)],
    'lucemburkove': [('jadro', jadro), ('koruna', slezsko), ('koruna', luzice), ('unie', braniborsko)],
    'jagellonci': [('jadro', jadro), ('koruna', slezsko), ('koruna', luzice), ('unie', uhry_1500.difference(slezsko).difference(jadro))],
    'habsburkove': [('jadro', jadro), ('koruna', slezsko), ('koruna', luzice)],
    'monarchie': [('monarchie', monarchie.difference(jadro)), ('jadro', jadro)],
    'prvni-republika': [('jadro', jadro), ('koruna', csr_1930.difference(jadro.buffer(0.01)))],
    'protektorat': [('jadro', protektorat), ('zabrane', zabrane_1938)],
    'cssr': [('jadro', jadro), ('koruna', csr_1945.difference(jadro.buffer(0.01)))],
    'cesko': [('jadro', jadro)],
}
vrstvy = {k: [{'druh': d, 'd': cesta(geom)} for d, geom in v if not geom.is_empty] for k, v in OBDOBI.items()}

# Výřez (viewBox) pro každé období: všechno území období + české země, okraj 10 %, poměr stran 1,2 : 1
def ram(geoms, pomer=1.2, min_sirka=430):
    u = transform(_proj, unary_union([x.intersection(VYREZ).simplify(0.01) for x in geoms] + [cesko.simplify(0.01)])).buffer(0).intersection(RAM)
    x0, y0, x1, y1 = u.bounds
    w, h = (x1 - x0) * 1.2, (y1 - y0) * 1.2
    w = max(w, h * pomer, min_sirka); h = w / pomer
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    x, y = min(max(cx - w / 2, 0), SIRKA - w), min(max(cy - h / 2, 0), VYSKA - h)
    if w > SIRKA: x, w = 0, SIRKA
    if h > VYSKA: y, h = 0, VYSKA
    return [round(x, 1), round(y, 1), round(w, 1), round(h, 1)]
ramy = {k: ram([geom for d, geom in v if d != 'monarchie']) for k, v in OBDOBI.items()}

MESTA = {'Praha': (14.42, 50.08), 'Brno': (16.61, 49.19), 'Olomouc': (17.25, 49.59), 'Vídeň': (16.37, 48.21),
         'Budín': (19.04, 47.5), 'Krakov': (19.94, 50.06), 'Vratislav': (17.03, 51.11), 'Bratislava': (17.11, 48.15),
         'Berlín': (13.4, 52.52), 'Budyšín': (14.42, 51.18), 'Velehrad': (17.39, 49.1)}
json.dump({
    'sirka': SIRKA, 'vyska': VYSKA, 'podklad': podklad, 'dnes': cesta(cesko, 0.004),
    'zeme': {'cechy': cesta(cechy, 0.006), 'morava': cesta(morava, 0.006)},
    'vrstvy': vrstvy, 'ramy': ramy, 'mesta': {k: bod(*v) for k, v in MESTA.items()},
    'popisky': {k: bod(*v) for k, v in {
        'Čechy': (14.3, 49.85), 'Morava': (16.9, 49.35), 'Slezsko': (17.45, 50.6), 'Lužice': (14.4, 51.55),
        'Rakousy': (15.4, 48.25), 'Štýrsko, Korutany a Kraňsko': (14.9, 46.85), 'Polsko': (19.4, 51.9), 'Uhry': (20.2, 47.25),
        'Braniborsko': (13.4, 52.75), 'Slovensko': (19.4, 48.7), 'Podkarpatská Rus': (22.9, 48.45), 'Velká Morava': (17.6, 48.9),
        'Sudety (zabrané)': (13.3, 50.62), 'Rakousko-Uhersko': (20.6, 46.6),
    }.items()},
}, open(VYSTUP, 'w'), ensure_ascii=False, separators=(',', ':'))
print('zapsáno', VYSTUP, os.path.getsize(VYSTUP) // 1024, 'kB')
