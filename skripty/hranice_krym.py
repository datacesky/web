#!/usr/bin/env python3
"""Krym k Ukrajině v obou mapách světa (Natural Earth ho kreslí k Rusku, claude/mapy-hranice.md).

  src/data/svet.json            glóbus na úvodu, Svět, Letem světem, Cesta čápů, náhledy novinek (TopoJSON 1 : 110 mil.)
  public/data/hra-vlajky.json   Vlajky světa, Slepá mapa, podrobný glóbus v Letem světem (cesty SVG 1 : 50 mil.)

Spuštění z kořene repa: python3 skripty/hranice_krym.py. Podruhé už nic nezmění. Spustit znovu, kdykoli se
některý z podkladů stáhne nově. Potom python3 skripty/mapy_novinek.py (hranice Evropy v Novinkách).
"""
import json
import re
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
SVET = KOREN / 'src/data/svet.json'
HRA = KOREN / 'public/data/hra-vlajky.json'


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
        assert h[0] not in dal, 'kruh se sám sebe dotýká'
        dal[h[0]] = h
    kruh, h = [], zbyle[0]
    while h[0] in dal:
        kruh.append(dal.pop(h[0]))
        h = dal.get(h[1], h)
    assert not dal, 'po spojení zbyly úseky navíc'
    return kruh


def uvnitr(bod, kruh):
    x, y = bod
    je = False
    for (x1, y1), (x2, y2) in zip(kruh, kruh[1:] + kruh[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            je = not je
    return je


# ---------- svet.json (TopoJSON) ----------

def oprav_svet():
    d = nacti(SVET)
    t = d['topo']
    (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']

    def oblouk(i):
        x = y = 0
        body = []
        for dx, dy in t['arcs'][i if i >= 0 else ~i]:
            x, y = x + dx, y + dy
            body.append((x, y))
        return body if i >= 0 else body[::-1]

    def body(kruh):
        return [(x * sx + tx, y * sy + ty) for i in kruh for x, y in oblouk(i)[1:]]

    zeme = {g.get('id'): g for g in t['objects']['countries']['geometries']}
    ru, ua = zeme['RUS'], zeme['UKR']
    krym = [p for p in ru['arcs'] if uvnitr((34.1, 45.1), body(p[0])) and len(body(p[0])) < 60]
    if not krym:
        return print('svet.json: Krym už je u Ukrajiny')
    usek = lambda i: (oblouk(i)[0], oblouk(i)[-1], i)
    assert ua['type'] == 'Polygon' and len(ua['arcs']) == 1 and len(krym[0]) == 1
    stare = set(krym[0][0])
    ua['arcs'] = [[h[2] for h in spoj([usek(i) for i in ua['arcs'][0]], [usek(i) for i in krym[0][0]], lambda h: (h[1], h[0], ~h[2]))]]
    ru['arcs'].remove(krym[0])

    # čára mezi Krymem a zbytkem Ukrajiny už nikomu nepatří: pryč, ať se nekreslí, a přečíslovat ostatní
    def projdi(o, f):
        return [projdi(x, f) for x in o] if isinstance(o, list) else f(o)
    pouzite = set()
    geo = [g for o in t['objects'].values() for g in o['geometries'] if g.get('arcs')]
    for g in geo:
        projdi(g['arcs'], lambda i: pouzite.add(i if i >= 0 else ~i))
    pryc = sorted({i if i >= 0 else ~i for i in stare} - pouzite)
    nove = {}
    for i in range(len(t['arcs'])):
        if i not in pryc:
            nove[i] = len(nove)
    for g in geo:
        g['arcs'] = projdi(g['arcs'], lambda i: nove[i] if i >= 0 else ~nove[~i])
    t['arcs'] = [a for i, a in enumerate(t['arcs']) if i not in pryc]
    uloz(SVET, d)
    print(f'svet.json: Krym přesunutý, {len(pryc)} společná hranice pryč')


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


def sloz(kruh):
    (x, y), out = kruh[0], ''
    for a, b in kruh[1:]:
        out += (' ' if out and a - x >= 0 else '') + f'{a - x}' + (' ' if b - y >= 0 else '') + f'{b - y}'
        x, y = a, b
    return f'M{kruh[0][0]} {kruh[0][1]}l{out}z'


def plocha(kruh):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(kruh, kruh[1:] + kruh[:1]))) / 2


KRYM_HRA = (5852, 1146)  # 34,1° v. d., 45,1° s. š. v projekci mapy (Natural Earth, 10 000 × 5 200)


def oprav_hru():
    d = nacti(HRA)
    cesty = d['mapa']['paths']
    ru = rozeber(cesty['RUS'])
    krym = [x for x in ru if uvnitr(KRYM_HRA, x[1]) and len(x[1]) < 400]
    if not krym:
        return print('hra-vlajky.json: Krym už je u Ukrajiny')
    assert len(krym) == 1
    ua = rozeber(cesty['UKR'])
    hlavni = max(ua, key=lambda x: len(x[1]))
    hrany = lambda k: [(p, q) for p, q in zip(k, k[1:] + k[:1]) if p != q]
    novy = [h[0] for h in spoj(hrany(hlavni[1]), hrany(krym[0][1]), lambda h: (h[1], h[0]))]
    cesty['RUS'] = ''.join(k for k, _ in ru if k is not krym[0][0])
    cesty['UKR'] = ''.join(sloz(novy) if x is hlavni else x[0] for x in ua)
    z = {c['c']: c for c in d['zeme']}
    o = round(plocha(krym[0][1]))
    z['UKR']['ar'] += o
    z['RUS']['ar'] -= o
    vse = [b for _, k in rozeber(cesty['UKR']) for b in k]
    z['UKR']['box'] = [min(x for x, _ in vse), min(y for _, y in vse), max(x for x, _ in vse), max(y for _, y in vse)]
    uloz(HRA, d)
    print(f'hra-vlajky.json: Krym přesunutý, rámeček Ukrajiny {z["UKR"]["box"]}')


if __name__ == '__main__':
    oprav_svet()
    oprav_hru()
