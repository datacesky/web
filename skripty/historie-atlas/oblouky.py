"""Historické okénko, krok 3: rastr dílů (atlas.py) → společné hranice bez škvír → src/data/historie-atlas.json.

    python3 skripty/historie-atlas/oblouky.py /tmp/historie-data
"""
import json, os, sys, math, collections
import numpy as np, rasterio.features, shapely
from shapely.geometry import shape, Polygon
from shapely.geometry.polygon import orient
DATA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/historie-data'
KOREN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SIRKA, VYSKA, Q, OKRAJ, KROK = 1400, 1239, 6, 12, 20   # souřadnice se ukládají v dvacetinách jednotky mapy (asi 60 m)
X0, Y0, MER = -0.12542994111377162, -0.10990035982489144, 5340.395869362236
D = np.load(f'{DATA}/dily.npy'); M = json.load(open(f'{DATA}/dily.json'))
tv = [(shape(g), int(v)) for g, v in rasterio.features.shapes(D.astype(np.int32), connectivity=4)]
# uzly tří a víc dílů musí být ve všech okruzích, které jimi procházejí (rasterio rovné hrany nedělí)
P = np.pad(D.astype(np.int32), 1, constant_values=-9)
a, b, c, d = P[:-1, :-1], P[:-1, 1:], P[1:, :-1], P[1:, 1:]
UZ = ((a != b).astype(np.int8) + (c != d) + (a != c) + (b != d)) >= 3      # roh, kde se potkávají aspoň tři hrany
def uzly_do(r):
    r = np.asarray(r.coords).astype(int); out = []
    for (x0, y0), (x1, y1) in zip(r[:-1], r[1:]):
        out.append((x0, y0))
        if y0 == y1:
            i = np.flatnonzero(UZ[y0, min(x0, x1) + 1:max(x0, x1)]) + min(x0, x1) + 1; out += [(int(q), y0) for q in (i if x1 > x0 else i[::-1])]
        else:
            i = np.flatnonzero(UZ[min(y0, y1) + 1:max(y0, y1), x0]) + min(y0, y1) + 1; out += [(x0, int(q)) for q in (i if y1 > y0 else i[::-1])]
    return out
tv = [(Polygon(uzly_do(g.exterior), [uzly_do(h) for h in g.interiors]), v) for g, v in tv]
print('mnohoúhelníků', len(tv), 'platná mozaika', shapely.coverage_is_valid([g for g, _ in tv]))
def zjemni(tol):
    return shapely.coverage_simplify([g for g, _ in tv], tol, simplify_boundary=True)
G = zjemni(3.8)
print('bodů', sum(shapely.get_num_coordinates(g) for g in G))
kruhy = collections.defaultdict(list)
for g, (_, v) in zip(G, tv):
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        p = orient(p, 1.0)      # vnější okruh proti směru, díry po směru: každý oblouk má pak dvě různé strany
        for r in [p.exterior, *p.interiors]:
            c = np.round((np.asarray(r.coords)[:-1] / Q - OKRAJ) * KROK).astype(int)
            body = [tuple(c[0])]
            for b in map(tuple, c[1:]):
                if b != body[-1]: body.append(b)
            if body[0] == body[-1]: body.pop()
            if len(body) > 2: kruhy[v].append(body)
soused = collections.defaultdict(set)
for ks in kruhy.values():
    for k in ks:
        for a, b in zip(k, k[1:] + k[:1]):
            soused[a].add(b); soused[b].add(a)
uzel = {v for v, s in soused.items() if len(s) != 2}
oblouky, klic, strany = [], {}, []
def uloz(b, dil):
    r = b[::-1]
    f = tuple(b) if (b[0], b[1]) <= (r[0], r[1]) else tuple(r)
    pres = f == tuple(b)
    if f not in klic:
        klic[f] = len(oblouky); oblouky.append(f); strany.append([-1, -1])
    i = klic[f]; strany[i][0 if pres else 1] = dil
    return i if pres else ~i
dily = {}
for d, ks in kruhy.items():
    out = []
    for k in ks:
        z = [i for i, b in enumerate(k) if b in uzel]
        if not z:
            i = k.index(min(k)); k = k[i:] + k[:i]
            # uzavřený okruh: směr podle druhého bodu, ať ho oba sousedi zapíšou stejně
            uz = k + [k[0]]
            r = uz[::-1]; f = tuple(uz) if uz[1] <= r[1] else tuple(r); pres = f == tuple(uz)
            if f not in klic: klic[f] = len(oblouky); oblouky.append(f); strany.append([-1, -1])
            i = klic[f]; strany[i][0 if pres else 1] = d; out.append([i if pres else ~i]); continue
        k = k[z[0]:] + k[:z[0]]; z = [i - z[0] for i in z] + [len(k)]; k = k + [k[0]]
        out.append([uloz(k[a:b + 1], d) for a, b in zip(z, z[1:])])
    dily[d] = out
print('oblouků s jednou stranou', sum(1 for a in strany if -1 in a)); print('oblouků', len(oblouky), 'bodů', sum(map(len, oblouky)), 'dílů', len(dily))
# díly přečíslovat (0 = moře), u každého jména území seznam dílů
cisla = {0: 0}; [cisla.setdefault(d, len(cisla)) for d in sorted(dily) if d]
pod = M['podpisy']; jm = {}
sk = {k: [cisla[d] for d in sorted(dily) if d and k in pod[d - 1][0]] for k in M['skupiny']}
sk['cesko'] = [cisla[d] for d in sorted(dily) if d and pod[d - 1][2] == 'cz']
vl = ['']; ind = {None: 0}
def cv(k):
    if k not in ind: ind[k] = len(vl); vl.append(k)
    return ind[k]
hist = []
for d in sorted(dily):
    if not d: continue
    h = []
    for j, v in enumerate(pod[d - 1][1]):
        if j == 0 or v != pod[d - 1][1][j - 1]: h += [M['roky'][j], cv(v)]
    hist.append(h)
def kod(o):
    s = []; px = py = 0
    for x, y in o: s += [x - px, y - py]; px, py = x, y
    return [int(a) for a in s]
# rozloha v km² (projekce zachovává plochy, stačí spočítat body rastru)
pocty = np.bincount(D.ravel(), minlength=max(dily) + 1)
def rozloha(d): return int(pocty[d]) / Q ** 2 * (6371.0072 / MER) ** 2
out = {'sirka': SIRKA, 'vyska': VYSKA, 'krok': KROK, 'projekce': {'l0': 15.5, 'f0': 50.0, 'x0': X0, 'y0': Y0, 'mer': MER},
       'oblouky': [kod(o) for o in oblouky], 'strany': [[cisla.get(a, -1), cisla.get(b, -1)] for a, b in strany],
       'dily': [[[int(i) for i in r] for r in dily.get(d, [])] for d in sorted(cisla, key=cisla.get)],
       'km2': [0] + [round(rozloha(d)) for d in sorted(cisla, key=cisla.get) if d], 'skupiny': sk, 'vlastnici': vl, 'historie': [[]] + hist}
# přírodní jezera (Natural Earth), přehrady ne
def promitni(c):
    l, f = np.radians(c[:, 0]), np.radians(c[:, 1]); L0, F0 = math.radians(15.5), math.radians(50)
    k = np.sqrt(2 / (1 + math.sin(F0) * np.sin(f) + math.cos(F0) * np.cos(f) * np.cos(l - L0)))
    return np.stack([(k * np.cos(f) * np.sin(l - L0) - X0) * MER, (-k * (math.cos(F0) * np.sin(f) - math.sin(F0) * np.cos(f) * np.cos(l - L0)) - Y0) * MER], 1)
jez = []
for f in json.load(open(f'{DATA}/ne_lakes.json'))['features']:
    g = f['geometry']
    if not g or f['properties']['featurecla'] != 'Lake': continue
    s = shape(g).simplify(0.004)
    for p in (s.geoms if hasattr(s, 'geoms') else [s]):
        c = p.representative_point()
        if p.area < 0.008 or not (4 < c.x < 28 and 43 < c.y < 56): continue
        o = np.round(promitni(np.asarray(p.exterior.coords)) * KROK).astype(int); jez.append(kod([tuple(a) for a in o]))
out['jezera'] = jez; print('jezer', len(jez))
cesta = os.path.join(KOREN, 'src', 'data', 'historie-atlas.json')
json.dump(out, open(cesta, 'w'), ensure_ascii=False, separators=(',', ':'))
import gzip
print('zapsáno', os.path.getsize(cesta) // 1024, 'kB, gzip', len(gzip.compress(open(cesta, 'rb').read())) // 1024, 'kB')
km = out['km2']; soucet = lambda k: sum(km[d] for d in sk[k])
print('Česko', soucet('cesko'), 'Čechy', soucet('cechy'), 'Morava', soucet('morava'), 'Slovensko', soucet('slovensko'), 'protektorát', soucet('protektorat'))
