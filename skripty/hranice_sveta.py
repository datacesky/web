#!/usr/bin/env python3
"""Hranice podle českého stanoviska v obou mapách světa (claude/mapy-hranice.md). Natural Earth kreslí, kdo území ovládá.

  Krym               od Ruska k Ukrajině
  Severní Kypr       ke Kypru
  Somaliland         k Somálsku
  Golanské výšiny    od Izraele k Sýrii (hranice před rokem 1967)
  Západní Sahara     jedno samostatné území (Natural Earth ji dělí podle toho, kdo ji ovládá)

Navíc uloží sporné hranice, které mapy kreslí čárkovaně (src/lib/sporne-hranice.ts): Maroko a Západní Sahara,
Izrael a palestinská území, Čína a Indie, Indie a Pákistán v Kašmíru.

  src/data/svet.json            glóbus na úvodu, Svět, Letem světem, Cesta čápů, náhledy novinek (TopoJSON 1 : 110 mil.),
                                sporné hranice jsou objekt topo.objects.sporne
  public/data/hra-vlajky.json   Vlajky světa, Slepá mapa, podrobný glóbus v Letem světem (cesty SVG 1 : 50 mil.),
                                sporné hranice jsou pole mapa.sporne

Spuštění z kořene repa: python3 skripty/hranice_sveta.py. Podruhé už nic nezmění. Spustit znovu, kdykoli se
některý z podkladů stáhne nově. Potom python3 skripty/mapy_novinek.py (hranice Evropy v Novinkách).
"""
import json
import math
import re
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
SVET = KOREN / 'src/data/svet.json'
HRA = KOREN / 'public/data/hra-vlajky.json'

SAHARA = 27 + 40 / 60  # severní hranice Západní Sahary je rovnoběžka 27° 40'
KASMIR = (74.0, 32.25)  # Indie a Pákistán: čárkovaně na sever a na východ odtud


def nacti(p):
    return json.loads(p.read_text(encoding='utf-8'))


def uloz(p, d):
    p.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def spoj(a, b, opak):
    """Dva sousední kruhy → jeden: úseky, které mají společné (v opačném směru), zmizí. Úsek = (odkud, kam, co)."""
    druhe = {opak(h) for h in b}
    spolecne = {h for h in a if h in druhe}
    assert spolecne, 'kruhy spolu nesousedí'
    zbyle = [h for h in a if h not in spolecne] + [h for h in b if opak(h) not in spolecne]
    dal = {}
    for h in zbyle:
        assert h[0] not in dal, f'kruh se sám sebe dotýká v {h[0]}'
        dal[h[0]] = h
    kruh, h = [], zbyle[0]
    while h[0] in dal:
        kruh.append(dal.pop(h[0]))
        h = dal.get(h[1], h)
    assert not dal, 'po spojení zbyly úseky navíc'
    return kruh


def rozdel(kruh, rez, opak):
    """Kruh (seznam úseků) rozdělí řezem, který začíná a končí v jeho bodech. Vrátí dva kruhy."""
    od, kam = rez[0][0], rez[-1][1]
    i = next(n for n, h in enumerate(kruh) if h[0] == od)
    k = kruh[i:] + kruh[:i]
    j = next(n for n, h in enumerate(k) if h[0] == kam)
    return k[:j] + [opak(h) for h in reversed(rez)], k[j:] + list(rez)


def uvnitr(bod, kruh):
    x, y = bod
    je = False
    for (x1, y1), (x2, y2) in zip(kruh, kruh[1:] + kruh[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            je = not je
    return je


# ---------- svet.json (TopoJSON) ----------

class Topo:
    """Úpravy TopoJSON po obloucích, takže sousední země na sebe pořád přesně navazují"""

    def __init__(self, t):
        self.t = t
        (self.sx, self.sy), (self.tx, self.ty) = t['transform']['scale'], t['transform']['translate']
        self.obl = []
        for a in t['arcs']:
            x = y = 0
            self.obl.append([(x := x + dx, y := y + dy) for dx, dy in a])

    def bod(self, lon, lat):
        return round((lon - self.tx) / self.sx), round((lat - self.ty) / self.sy)

    def oblouk(self, i):
        return self.obl[i] if i >= 0 else self.obl[~i][::-1]

    def stupne(self, i):
        return [(x * self.sx + self.tx, y * self.sy + self.ty) for x, y in self.oblouk(i)]

    def body(self, kruh):
        return [b for i in kruh for b in self.stupne(i)[1:]]

    def usek(self, i):
        return self.oblouk(i)[0], self.oblouk(i)[-1], i

    def geometrie(self):
        return [g for o in self.t['objects'].values() for g in o['geometries'] if g.get('arcs')]

    def nahrad(self, f):
        """f(i) vrátí seznam oblouků, kterými se má oblouk i ve všech objektech nahradit"""
        def projdi(o):
            return [projdi(x) for x in o] if o and isinstance(o[0], list) else [n for i in o for n in f(i)]
        for g in self.geometrie():
            g['arcs'] = projdi(g['arcs'])

    def pridej(self, body):
        self.obl.append(body)
        return len(self.obl) - 1

    def rozdel_oblouk(self, i, k, bod=None):
        """Oblouk i rozdělí v bodě k, nebo v novém bodě mezi k a k + 1. Číslo i zůstane první části."""
        o = self.obl[i]
        bod = bod or o[k]
        j = self.pridej([bod] + o[k + 1:])
        self.obl[i] = o[:k + 1] + ([] if o[k] == bod else [bod])
        self.nahrad(lambda n: [i, j] if n == i else [~j, ~i] if n == ~i else [n])
        return bod

    def spolecne(self, a, b):
        cisla = lambda g: {i if i >= 0 else ~i for p in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']) for k in p for i in k}
        return sorted(cisla(a) & cisla(b))

    def uklid(self):
        """Oblouky, které už nikomu nepatří, zmizí (jinak by se pořád kreslily), ostatní se přečíslují"""
        pouzite = set()
        self.nahrad(lambda i: pouzite.add(i if i >= 0 else ~i) or [i])
        nove = {s: n for n, s in enumerate(i for i in range(len(self.obl)) if i in pouzite)}
        self.nahrad(lambda i: [nove[i] if i >= 0 else ~nove[~i]])
        self.obl = [o for i, o in enumerate(self.obl) if i in pouzite]
        self.t['arcs'] = [[[x - p[0], y - p[1]] for (x, y), p in zip(o, [(0, 0)] + o[:-1])] for o in self.obl]


def oprav_svet():
    d = nacti(SVET)
    t = d['topo']
    T = Topo(t)
    opak = lambda h: (h[1], h[0], ~h[2])
    seznam = t['objects']['countries']['geometries']
    zeme = {g.get('id') or g['properties']['n']: g for g in seznam}
    hotovo = []

    def kruh(kod):
        g = zeme[kod]
        assert g['type'] == 'Polygon' and len(g['arcs']) == 1, kod
        return [T.usek(i) for i in g['arcs'][0]]

    def nastav(kod, useky):
        zeme[kod]['arcs'] = [[h[2] for h in useky]]
        hotovo.append(kod)

    ru = zeme['RUS']
    for p in [p for p in ru['arcs'] if len(T.body(p[0])) < 60 and uvnitr((34.1, 45.1), T.body(p[0]))]:
        nastav('UKR', spoj(kruh('UKR'), [T.usek(i) for i in p[0]], opak))
        ru['arcs'].remove(p)
    for nazev, kod in (('N. Cyprus', 'CYP'), ('Somaliland', 'SOM')):
        if nazev in zeme:
            nastav(kod, spoj(kruh(kod), kruh(nazev), opak))
            seznam.remove(zeme.pop(nazev))

    je_v = lambda kod, bod: uvnitr(bod, T.body(h[2] for h in kruh(kod)))
    if je_v('ISR', (35.78, 33.0)):
        # řez začíná na libanonské a končí na jordánské hranici
        def na_hranici(a, b, lon):
            for i in T.spolecne(zeme[a], zeme[b]):
                s = T.stupne(i)
                for k, ((x1, y1), (x2, y2)) in enumerate(zip(s, s[1:])):
                    if min(x1, x2) < lon < max(x1, x2) and max(y1, y2) > 32.5:
                        return T.rozdel_oblouk(i, k, T.bod(lon, y1 + (y2 - y1) * (lon - x1) / (x2 - x1)))
            raise AssertionError((a, b))
        od, kam = na_hranici('ISR', 'LBN', 35.63), na_hranici('ISR', 'JOR', 35.66)
        rez = [T.usek(T.pridej([od, T.bod(35.62, 33.0), T.bod(35.65, 32.87), T.bod(35.64, 32.72), kam]))]
        casti = rozdel(kruh('ISR'), rez, opak)
        golany, izrael = sorted(casti, key=lambda c: not uvnitr((35.78, 33.0), T.body(h[2] for h in c)))
        nastav('ISR', izrael)
        nastav('SYR', spoj(kruh('SYR'), golany, opak))
    if je_v('MAR', (-14.5, 24.0)):
        vychod = T.bod(-8.67, SAHARA)
        cele = spoj(kruh('MAR'), kruh('ESH'), opak)
        kam = min((h[0] for h in cele), key=lambda b: math.dist(b, vychod))
        zeme['MAR']['arcs'] = [[h[2] for h in cele]]
        zeme['ESH']['arcs'] = [[T.pridej([(0, 0), (1, 1), (0, 1)])]]  # dočasně, hned níž dostane svoje území
        for i in [h[2] for h in cele]:
            s = T.stupne(i)
            k = next((k for k in range(len(s) - 1) if (s[k][1] - SAHARA) * (s[k + 1][1] - SAHARA) < 0 and s[k][0] < -12), None)
            if k is not None:
                assert i >= 0
                (x1, y1), (x2, y2) = s[k], s[k + 1]
                od = T.rozdel_oblouk(i, k, T.bod(x1 + (x2 - x1) * (SAHARA - y1) / (y2 - y1), SAHARA))
                break
        # body po cestě, aby čára na glóbu sledovala rovnoběžku
        mezi = [(round(od[0] + (kam[0] - od[0]) * n / 4), round(od[1] + (kam[1] - od[1]) * n / 4)) for n in (1, 2, 3)]
        casti = rozdel(kruh('MAR'), [T.usek(T.pridej([od, *mezi, kam]))], opak)
        sahara, maroko = sorted(casti, key=lambda c: not uvnitr((-14.5, 24.0), T.body(h[2] for h in c)))
        nastav('MAR', maroko)
        nastav('ESH', sahara)

    if not hotovo and 'sporne' in t['objects']:
        return print('svet.json: nic k opravě')

    # sporné hranice: odkazují na stejné oblouky jako země, takže na ně přesně sedí
    for i in T.spolecne(zeme['IND'], zeme['PAK']):
        s = T.stupne(i)
        k = next((k for k, (x, y) in enumerate(s) if x > KASMIR[0] and y > KASMIR[1]), 0)
        if k:
            T.rozdel_oblouk(i, k)
    sporne = []
    for a, b in (('MAR', 'ESH'), ('ISR', 'PSE'), ('IND', 'CHN'), ('IND', 'PAK')):
        cary = [[i] for i in T.spolecne(zeme[a], zeme[b]) if b != 'PAK' or min(y for _, y in T.stupne(i)) > KASMIR[1]]
        assert cary, (a, b)
        sporne.append({'type': 'MultiLineString', 'arcs': cary, 'properties': {'s': [a, b]}})
    t['objects']['sporne'] = {'type': 'GeometryCollection', 'geometries': sporne}
    T.uklid()
    uloz(SVET, d)
    print(f'svet.json: opraveno {hotovo}, sporné hranice {[g["properties"]["s"] for g in sporne]}')


# ---------- hra-vlajky.json (cesty SVG, jen M, L, l a z, celá čísla) ----------

def rozeber(cesta):
    kruhy = []
    for kus in re.findall(r'M[^M]*', cesta):
        x = y = 0
        kruh, c = [], 'M'
        casti = re.findall(r'[A-Za-z]|-?\d+', kus)
        assert not set(c for c in casti if c.isalpha()) - set('MLlz'), casti[:5]
        i = 0
        while i < len(casti):
            if casti[i].isalpha():
                c = casti[i]
                i += 1
                continue
            a, b = int(casti[i]), int(casti[i + 1])
            x, y = (x + a, y + b) if c == 'l' else (a, b)
            c = 'L' if c == 'M' else c
            kruh.append((x, y))
            i += 2
        kruhy.append((kus, kruh))
    return kruhy


def sloz(body, konec='z'):
    (x, y), out = body[0], ''
    for a, b in body[1:]:
        out += (' ' if out and a - x >= 0 else '') + f'{a - x}' + (' ' if b - y >= 0 else '') + f'{b - y}'
        x, y = a, b
    return f'M{body[0][0]} {body[0][1]}l{out}{konec}'


def plocha(kruh):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(kruh, kruh[1:] + kruh[:1]))) / 2


def na_mapu(lon, lat, W=10000, H=5200):
    """Projekce Natural Earth jako geoNaturalEarth1().fitSize([W, H], Sphere) v d3-geo"""
    def surova(l, f):
        f2 = f * f
        f4 = f2 * f2
        return (l * (0.8707 - 0.131979 * f2 + f4 * (-0.013791 + f4 * (0.003971 * f2 - 0.001529 * f4))),
                f * (1.007226 + f2 * (0.015085 + f4 * (-0.044475 + 0.028874 * f2 - 0.005916 * f4))))
    k = min(W / (2 * surova(math.pi, 0)[0]), H / (2 * surova(0, math.pi / 2)[1]))
    x, y = surova(math.radians(lon), math.radians(lat))
    return W / 2 + k * x, H / 2 - k * y


# Hranice Golan před rokem 1967 (Natural Earth 50m, disputed areas) od Libanonu k Jordánsku v jednotkách mapy
GOLANY = [(5937, 1528), (5938, 1529), (5938, 1532), (5937, 1534), (5937, 1537), (5938, 1539), (5939, 1540),
          (5939, 1542), (5938, 1543), (5938, 1545), (5939, 1546)]


def oprav_hru():
    d = nacti(HRA)
    mapa = d['mapa']
    cesty = mapa['paths']
    z = {c['c']: c for c in d['zeme']}
    hotovo = []
    hrany = lambda k, uzavrit=True: [(p, q) for p, q in zip(k, k[1:] + (k[:1] if uzavrit else [])) if p != q]
    opak = lambda h: (h[1], h[0])
    body = lambda useky: [h[0] for h in useky]
    hlavni = lambda kod: max((k for _, k in rozeber(cesty[kod])), key=len)

    def nastav(kod, stary, novy, pryc=None):
        """Kruh země vymění za nový, kruh pryc zruší a přepočítá rámeček a plochu"""
        kruhy = [x for x in rozeber(cesty[kod]) if x[1] != pryc]
        z[kod]['ar'] += 0 if pryc else round(plocha(novy)) - round(plocha(stary))
        cesty[kod] = ''.join(sloz(novy) if k == stary else text for text, k in kruhy)
        vse = [b for _, k in rozeber(cesty[kod]) for b in k]
        z[kod]['box'] = [min(x for x, _ in vse), min(y for _, y in vse), max(x for x, _ in vse), max(y for _, y in vse)]
        hotovo.append(kod)

    pripoj = lambda kod, kus, pryc=None: nastav(kod, hlavni(kod), body(spoj(hrany(hlavni(kod)), hrany(kus), opak)), pryc)

    krym = na_mapu(34.1, 45.1)
    for text, kruh in [x for x in rozeber(cesty['RUS']) if len(x[1]) < 400 and uvnitr(krym, x[1])]:
        cesty['RUS'] = cesty['RUS'].replace(text, '')
        z['RUS']['ar'] -= round(plocha(kruh))
        pripoj('UKR', kruh)
    # Severní Kypr a Somaliland tu ke správné zemi patří, jen mezi částmi vede čára
    for kod in ('CYP', 'SOM'):
        for _, kruh in rozeber(cesty[kod]):
            if kruh != hlavni(kod) and {opak(h) for h in hrany(kruh)} & set(hrany(hlavni(kod))):
                pripoj(kod, kruh, kruh)
    golany = na_mapu(35.78, 33.0)
    if uvnitr(golany, hlavni('ISR')):
        casti = rozdel(hrany(hlavni('ISR')), hrany(GOLANY, False), opak)
        uzemi, izrael = sorted(map(body, casti), key=lambda k: not uvnitr(golany, k))
        nastav('ISR', hlavni('ISR'), izrael)
        pripoj('SYR', uzemi)
    sahara = na_mapu(-14.5, 24.0)
    if uvnitr(sahara, hlavni('MAR')):
        ostatni = rozeber(mapa['other'])
        volna = next(x for x in ostatni if uvnitr(na_mapu(-10.6, 26.2), x[1]))
        cele = body(spoj(hrany(hlavni('MAR')), hrany(volna[1]), opak))
        y0 = round(na_mapu(0, SAHARA)[1])
        kam = min(cele, key=lambda b: math.dist(b, na_mapu(-8.67, SAHARA)))
        k = next(k for k, (p, q) in enumerate(zip(cele, cele[1:] + cele[:1])) if (p[1] - y0) * (q[1] - y0) <= 0 and p[1] != q[1] and p[0] < kam[0] - 50)
        (x1, y1), (x2, y2) = cele[k], cele[(k + 1) % len(cele)]
        od = (round(x1 + (x2 - x1) * (y0 - y1) / (y2 - y1)), y0)
        if od not in (cele[k], (x2, y2)):
            cele.insert(k + 1, od)
        mezi = [(round(od[0] + (kam[0] - od[0]) * n / 4), round(od[1] + (kam[1] - od[1]) * n / 4)) for n in (1, 2, 3)]
        casti = rozdel(hrany(cele), hrany([od, *mezi, kam], False), opak)
        uzemi, maroko = sorted(map(body, casti), key=lambda k: not uvnitr(sahara, k))
        nastav('MAR', hlavni('MAR'), maroko)
        mapa['other'] = ''.join(sloz(uzemi) if x is volna else x[0] for x in ostatni)

    if not hotovo and 'sporne' in mapa:
        return print('hra-vlajky.json: nic k opravě')

    # sporné hranice: společné úseky obou stran pospojované do čar. '' = území mimo hru (Západní Sahara, ledovec Siačen)
    mezi = na_mapu(*KASMIR)
    vse = lambda kod: [h for _, k in rozeber(mapa['other'] if kod == '' else cesty[kod]) for h in hrany(k)]
    mapa['sporne'] = []
    for a, b in (('MAR', ''), ('ISR', 'PSE'), ('IND', 'CHN'), ('IND', 'PAK'), ('IND', ''), ('PAK', ''), ('CHN', '')):
        druhe = set(map(opak, vse(b)))
        useky = [h for h in vse(a) if h in druhe]
        if 'PAK' in (a, b):
            useky = [h for h in useky if all(y < mezi[1] and x > mezi[0] for x, y in h)]
        if b == '' and a != 'MAR':  # jen ledovec Siačen
            s = na_mapu(77.0, 35.4)
            useky = [h for h in useky if math.dist(h[0], s) < 60]
        cary = []
        for p, q in useky:
            if cary and cary[-1][-1] == p:
                cary[-1].append(q)
            else:
                cary.append([p, q])
        if len(cary) > 1 and cary[-1][-1] == cary[0][0]:
            cary[0] = cary.pop()[:-1] + cary[0]
        assert cary, (a, b)
        mapa['sporne'].append({'s': [a, b], 'd': ''.join(sloz(c, '') for c in cary)})
    uloz(HRA, d)
    print(f'hra-vlajky.json: opraveno {hotovo}, sporné hranice {[x["s"] for x in mapa["sporne"]]}')


if __name__ == '__main__':
    oprav_svet()
    oprav_hru()
