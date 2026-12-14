"""Český lev pro maskota her na datacesky.cz: heraldický dvouocasý lev ve skoku s korunou, jako reliéf (3D).

Postup: každý díl lva je 2D tvar (signed distance), z něj se udělá „polštářový“ reliéf (zaoblená tloušťka),
díly v různé hloubce se spojí a z objemu se vytáhne síť (marching cubes). Pohyblivé díly (hlava s hřívou,
přední tlapa, ocas) jsou samostatné sítě. Výstup: skripty/.lev_dily.bin (surová síť), z něj
skripty/maskot-lev.mjs udělá zkomprimovaný public/maskot/lev.bin.

Spuštění:  python3 skripty/maskot_znak.py [--nahled nahled.png]
Pozor: jde o vlastní kresbu lva, ne o státní znak (červený štít se stříbrným lvem používat nesmíme, zákon č. 352/2001 Sb.).
"""
import json, struct, sys
import numpy as np
from skimage import measure

# ---------------------------------------------------------------- 2D tvary (y nahoru, lev hledí doleva)
def kruh(X, Y, c, r):
    return np.hypot(X - c[0], Y - c[1]) - r

def elipsa(X, Y, c, rx, ry, uhel=0.0):
    ca, sa = np.cos(uhel), np.sin(uhel)
    x, y = X - c[0], Y - c[1]
    u, v = x * ca + y * sa, -x * sa + y * ca
    k = np.hypot(u / rx, v / ry)
    return (k - 1) * min(rx, ry)

def kapsle(X, Y, a, b, r1, r2=None):
    if r2 is None:
        r2 = r1
    ax, ay = a; bx, by = b
    bax, bay = bx - ax, by - ay
    h = np.clip(((X - ax) * bax + (Y - ay) * bay) / (bax * bax + bay * bay), 0, 1)
    return np.hypot(X - ax - bax * h, Y - ay - bay * h) - (r1 + (r2 - r1) * h)

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def bezier(body, n=24):
    """Body Bézierovy křivky libovolného stupně."""
    P = np.array(body, float)
    out = []
    for t in np.linspace(0, 1, n):
        Q = P.copy()
        while len(Q) > 1:
            Q = Q[:-1] * (1 - t) + Q[1:] * t
        out.append(Q[0])
    return np.array(out)

def tah(X, Y, body, r0, r1, n=24, mocnina=1.0):
    """Zúžený tah po křivce (pramen hřívy, ocas, dráp)."""
    B = bezier(body, n)
    d = np.full(X.shape, 1e9)
    for i in range(len(B) - 1):
        t0, t1 = i / (len(B) - 1), (i + 1) / (len(B) - 1)
        ra = r0 + (r1 - r0) * t0 ** mocnina
        rb = r0 + (r1 - r0) * t1 ** mocnina
        d = np.minimum(d, kapsle(X, Y, B[i], B[i + 1], ra, rb))
    return d

def retez(X, Y, body, polomery, k=0.0):
    """Končetina jako řetěz kapslí přes klouby."""
    d = np.full(X.shape, 1e9)
    for i in range(len(body) - 1):
        s = kapsle(X, Y, body[i], body[i + 1], polomery[i], polomery[i + 1])
        d = smin(d, s, k) if k > 0 else np.minimum(d, s)
    return d

def drapy_stare(X, Y, tlapa, smer, n=3, delka=0.09, rozptyl=0.5, r=0.022):
    """Zahnuté drápy z tlapy do směru smer (úhel v radiánech)."""
    d = np.full(X.shape, 1e9)
    for i in range(n):
        a = smer + (i - (n - 1) / 2) * rozptyl / max(1, n - 1)
        z = (tlapa[0] + np.cos(a) * 0.05, tlapa[1] + np.sin(a) * 0.05)
        k = (z[0] + np.cos(a) * delka, z[1] + np.sin(a) * delka)
        # špička se stáčí dolů (po směru hodinových ručiček)
        s = (k[0] + np.cos(a - 1.4) * delka * 0.55, k[1] + np.sin(a - 1.4) * delka * 0.55)
        d = np.minimum(d, tah(X, Y, [z, k, s], r, 0.004, n=10, mocnina=1.4))
    return d

# ---------------------------------------------------------------- návrh lva
def tlapa(X, Y, c, uhel, r=0.07):
    """Tlapa: polštář a tři prsty ve směru uhel; vrací (tvar, drápy)."""
    ca, sa = np.cos(uhel), np.sin(uhel)
    px, py = -sa, ca
    d = elipsa(X, Y, c, r * 1.15, r * 0.85, uhel)
    dr = np.full(X.shape, 1e9)
    for j in (-1, 0, 1):
        prst = (c[0] + ca * r * 0.95 + px * j * r * 0.62, c[1] + sa * r * 0.95 + py * j * r * 0.62)
        d = smin(d, kruh(X, Y, prst, r * 0.38), 0.02)
        a = uhel + j * 0.32
        z = (prst[0] + np.cos(a) * r * 0.25, prst[1] + np.sin(a) * r * 0.25)
        k = (z[0] + np.cos(a) * r * 0.75, z[1] + np.sin(a) * r * 0.75)
        s2 = (k[0] + np.cos(a - 1.5) * r * 0.45, k[1] + np.sin(a - 1.5) * r * 0.45)
        dr = np.minimum(dr, tah(X, Y, [z, k, s2], r * 0.22, 0.003, n=10, mocnina=1.3))
    return d, dr

def pramen(X, Y, koren, smer, delka, r, zatoceni=1.0):
    """Plaménkový pramen hřívy: vyjde z kořene směrem smer, na konci se stočí (zatoceni > 0 po směru hodin)."""
    ca, sa = np.cos(smer), np.sin(smer)
    b1 = (koren[0] + ca * delka * 0.45, koren[1] + sa * delka * 0.45)
    s2 = smer - 0.55 * zatoceni
    b2 = (b1[0] + np.cos(s2) * delka * 0.4, b1[1] + np.sin(s2) * delka * 0.4)
    s3 = s2 - 1.3 * zatoceni
    b3 = (b2[0] + np.cos(s3) * delka * 0.28, b2[1] + np.sin(s3) * delka * 0.28)
    return tah(X, Y, [koren, b1, b2, b3], r, 0.006, n=26, mocnina=1.15)

# Každý díl: 2D SDF, hloubka z0, poloviční tloušťka T, zaoblení R, barva (s stříbro / z zlato / c červená), skupina
def navrh(X, Y):
    D = {}
    # --- trup: hrudník vlevo nahoře, boky vpravo dole, štíhlý pas
    hrud = elipsa(X, Y, (-0.12, 0.27), 0.24, 0.3, 0.32)
    pas = kapsle(X, Y, (-0.04, 0.08), (0.1, -0.24), 0.17, 0.15)
    boky = elipsa(X, Y, (0.13, -0.34), 0.2, 0.23, -0.35)
    trup = smin(smin(hrud, pas, 0.12), boky, 0.12)
    krk = kapsle(X, Y, (-0.16, 0.4), (-0.3, 0.7), 0.19, 0.15)
    D['trup'] = dict(d=smin(trup, krk, 0.1), z=0.0, T=0.15, R=0.16, barva='s', skupina='trup')

    # --- zadní noha, na které stojí (vzadu)
    t, dr = tlapa(X, Y, (0.02, -1.06), np.pi + 0.05, 0.072)
    stehno2 = elipsa(X, Y, (0.22, -0.48), 0.15, 0.2, -0.4)
    noha2 = retez(X, Y, [(0.22, -0.5), (0.1, -0.7), (0.24, -0.88), (0.08, -1.04)], [0.13, 0.09, 0.07, 0.066], 0.05)
    D['noha_stoji'] = dict(d=smin(smin(stehno2, noha2, 0.06), t, 0.04), z=-0.07, T=0.11, R=0.1, barva='s', skupina='trup')
    D['drapy_stoji'] = dict(d=dr, z=-0.05, T=0.022, R=0.02, barva='z', skupina='trup')

    # --- zadní noha zvednutá dopředu (vpředu)
    t, dr = tlapa(X, Y, (-0.4, -0.8), np.pi + 0.25, 0.07)
    stehno = elipsa(X, Y, (0.02, -0.42), 0.19, 0.24, -0.8)
    noha = retez(X, Y, [(-0.04, -0.48), (-0.26, -0.54), (-0.17, -0.74), (-0.34, -0.79)], [0.13, 0.09, 0.07, 0.065], 0.05)
    D['noha_skok'] = dict(d=smin(smin(stehno, noha, 0.07), t, 0.04), z=0.07, T=0.12, R=0.12, barva='s', skupina='trup')
    D['drapy_skok'] = dict(d=dr, z=0.085, T=0.022, R=0.02, barva='z', skupina='trup')

    # --- přední noha vzadu (nižší, natažená dopředu)
    t, dr = tlapa(X, Y, (-0.6, 0.12), np.pi * 0.9, 0.065)
    pnoha2 = retez(X, Y, [(-0.06, 0.16), (-0.28, 0.02), (-0.47, 0.06), (-0.55, 0.1)], [0.11, 0.08, 0.064, 0.06], 0.05)
    D['pnoha_vzadu'] = dict(d=smin(pnoha2, t, 0.04), z=-0.08, T=0.1, R=0.09, barva='s', skupina='trup')
    D['drapy_pvzadu'] = dict(d=dr, z=-0.065, T=0.022, R=0.02, barva='z', skupina='trup')

    # --- přední noha vpředu, zvednutá vysoko (mává)
    t, dr = tlapa(X, Y, (-0.6, 0.5), np.pi * 0.7, 0.068)
    pnoha = retez(X, Y, [(-0.12, 0.34), (-0.36, 0.26), (-0.52, 0.4), (-0.57, 0.46)], [0.12, 0.085, 0.066, 0.062], 0.05)
    D['pnoha'] = dict(d=smin(pnoha, t, 0.04), z=0.09, T=0.11, R=0.1, barva='s', skupina='tlapa')
    D['drapy_p'] = dict(d=dr, z=0.1, T=0.022, R=0.02, barva='z', skupina='tlapa')

    # --- hlava, hříva a koruna: kreslí se v menším měřítku a zvětší kolem krku (heraldický lev má velkou hlavu)
    HP, HS = (-0.2, 0.56), 1.22
    Xh, Yh = (X - HP[0]) / HS + HP[0], (Y - HP[1]) / HS + HP[1]
    H = {}
    lebka = elipsa(Xh, Yh, (-0.33, 0.82), 0.165, 0.15, 0.15)
    cumak = elipsa(Xh, Yh, (-0.45, 0.8), 0.1, 0.092, 0.1)
    nos = elipsa(Xh, Yh, (-0.535, 0.835), 0.05, 0.045, 0.4)
    ret = elipsa(Xh, Yh, (-0.51, 0.765), 0.055, 0.04, 0.0)
    obocí = elipsa(Xh, Yh, (-0.39, 0.9), 0.07, 0.035, -0.35)
    celist = elipsa(Xh, Yh, (-0.44, 0.67), 0.08, 0.04, -0.45)
    hlava = smin(smin(smin(smin(lebka, cumak, 0.05), nos, 0.03), ret, 0.03), obocí, 0.03)
    hlava = smin(hlava, celist, 0.04)
    tlama = tah(Xh, Yh, [(-0.37, 0.735), (-0.46, 0.715), (-0.56, 0.705)], 0.01, 0.026, n=12)
    hlava = np.maximum(hlava, -tlama)
    ucho = elipsa(Xh, Yh, (-0.25, 0.965), 0.045, 0.068, -0.4)
    H['hlava'] = dict(d=smin(hlava, ucho, 0.03), z=0.09, T=0.1, R=0.1, barva='s', skupina='hlava')
    oko = elipsa(Xh, Yh, (-0.4, 0.855), 0.03, 0.016, -0.25)
    H['oko'] = dict(d=oko, z=0.15, T=0.06, R=0.012, barva='t', skupina='hlava')
    zuby = np.minimum(tah(Xh, Yh, [(-0.53, 0.735), (-0.535, 0.705)], 0.011, 0.002, n=4), tah(Xh, Yh, [(-0.49, 0.68), (-0.495, 0.71)], 0.01, 0.002, n=4))
    H['zuby'] = dict(d=zuby, z=0.09, T=0.02, R=0.02, barva='b', skupina='hlava')
    H['jazyk'] = dict(d=tah(Xh, Yh, [(-0.42, 0.71), (-0.53, 0.7), (-0.6, 0.7), (-0.615, 0.745)], 0.024, 0.012, n=16), z=0.09, T=0.026, R=0.03, barva='c', skupina='hlava')

    # hříva: podklad nižší a na něm plaménkové prameny stočené na koncích, od temene po hruď
    zaklad = smin(elipsa(Xh, Yh, (-0.13, 0.72), 0.24, 0.3, -0.2), elipsa(Xh, Yh, (-0.22, 0.46), 0.19, 0.19, 0), 0.1)
    H['hriva_zaklad'] = dict(d=zaklad, z=0.02, T=0.08, R=0.08, barva='s', skupina='hlava')
    prameny = [
        ((-0.15, 0.97), 0.95, 0.27, 0.08), ((-0.14, 0.92), 0.65, 0.31, 0.085), ((-0.13, 0.86), 0.38, 0.35, 0.09),
        ((-0.12, 0.76), 0.05, 0.37, 0.095), ((-0.12, 0.66), -0.3, 0.37, 0.095), ((-0.14, 0.56), -0.65, 0.35, 0.09),
        ((-0.2, 0.5), -0.95, 0.33, 0.085), ((-0.29, 0.52), -1.25, 0.3, 0.08), ((-0.37, 0.6), -1.6, 0.25, 0.07),
        ((-0.22, 0.9), 0.55, 0.22, 0.06), ((-0.21, 0.78), 0.05, 0.25, 0.065), ((-0.22, 0.66), -0.45, 0.24, 0.062),
        ((-0.28, 0.6), -1.0, 0.2, 0.055),
    ]
    hriva = np.full(X.shape, 1e9)
    for koren, smer, delka, r in prameny:
        hriva = np.minimum(hriva, pramen(Xh, Yh, koren, smer, delka, r))
    H['hriva'] = dict(d=hriva, z=0.04, T=0.12, R=0.07, barva='s', skupina='hlava')

    # koruna: obruč a tři lístky s kuličkami, větší a vpředu, ať je lev hned poznat
    ca, sa = np.cos(0.12), np.sin(0.12)
    def k(x, y):
        return (-0.31 + x * ca - y * sa, 0.955 + x * sa + y * ca)
    obruc = kapsle(Xh, Yh, k(-0.14, 0), k(0.14, 0), 0.045)
    listy = np.full(X.shape, 1e9)
    for x, v in ((-0.13, 0.15), (0.0, 0.2), (0.13, 0.15)):
        listy = np.minimum(listy, tah(Xh, Yh, [k(x * 0.8, 0.02), k(x, v * 0.6), k(x, v)], 0.045, 0.01, n=10))
        listy = np.minimum(listy, kruh(Xh, Yh, k(x, v + 0.025), 0.028))
    H['koruna'] = dict(d=np.minimum(obruc, listy), z=0.17, T=0.055, R=0.04, barva='k', skupina='hlava')
    # drahokamy (úroveň 9+) sedí na obruči koruny
    KOTVY['drahokamy'] = [[(kx - HP[0]) * HS + HP[0], (ky - HP[1]) * HS + HP[1], 0.17 + 0.05] for kx, ky in (k(-0.09, 0.0), k(0.0, 0.0), k(0.09, 0.0))]
    for jm, p in H.items():
        p['d'] = p['d'] * HS
        D[jm] = p

    # --- dvojitý ocas: kmen jde nahoru za tělem, rozdělí se a obě větve se překříží a končí střapcem
    kmen = tah(X, Y, [(0.24, -0.42), (0.5, -0.36), (0.64, -0.06), (0.5, 0.2)], 0.05, 0.04, n=24)
    vetevA = tah(X, Y, [(0.5, 0.2), (0.74, 0.34), (0.66, 0.62), (0.48, 0.72)], 0.04, 0.032, n=24)
    vetevB = tah(X, Y, [(0.5, 0.2), (0.32, 0.36), (0.42, 0.62), (0.62, 0.76)], 0.04, 0.032, n=24)
    strapce = np.full(X.shape, 1e9)
    for zac, smer, toc in (((0.48, 0.72), np.pi * 0.78, -1), ((0.62, 0.76), np.pi * 0.22, 1)):
        for j in (-1, 0, 1):
            strapce = np.minimum(strapce, pramen(X, Y, zac, smer + j * 0.45, 0.17, 0.045, toc * 0.8))
    D['ocas'] = dict(d=np.minimum(np.minimum(kmen, vetevA), np.minimum(vetevB, strapce)), z=-0.1, T=0.06, R=0.06, barva='s', skupina='ocas')
    # --- medailon za lvem (od úrovně 7), zlatý lem, perly (11) a vavřínový věnec (8)
    MC, MRX, MRY = (0.0, 0.07), 1.06, 1.42
    ovál = elipsa(X, Y, MC, MRX, MRY)
    D['medailon'] = dict(d=ovál + 0.01, z=-0.2, T=0.04, R=0.08, barva='n', skupina='medailon')
    D['lem'] = dict(d=np.maximum(ovál, -(ovál + 0.07)), z=-0.19, T=0.055, R=0.03, barva='o', skupina='medailon')
    perly = np.full(X.shape, 1e9)
    for i in range(44):
        a = 2 * np.pi * i / 44
        perly = np.minimum(perly, kruh(X, Y, (MC[0] + np.cos(a) * (MRX - 0.035), MC[1] + np.sin(a) * (MRY - 0.035)), 0.03))
    D['perly'] = dict(d=perly, z=-0.16, T=0.04, R=0.03, barva='o', skupina='perly')
    venec = np.full(X.shape, 1e9)
    for strana in (-1, 1):
        # větvička po spodní části oválu od středu dole nahoru do boku
        for i in range(9):
            t = 0.05 + i * 0.055
            a = -np.pi / 2 + strana * t * np.pi
            c = (MC[0] + np.cos(a) * (MRX + 0.1), MC[1] + np.sin(a) * (MRY + 0.1))
            tecna = a + strana * np.pi / 2
            for ven in (1, -1):
                u = tecna + ven * 0.55
                # lístek jako čočka: široký uprostřed, špičatý na konci
                konec = (c[0] + np.cos(u) * 0.17, c[1] + np.sin(u) * 0.17)
                stred = (c[0] + np.cos(u) * 0.085, c[1] + np.sin(u) * 0.085)
                list_ = elipsa(X, Y, stred, 0.085, 0.034, u)
                venec = np.minimum(venec, list_)
        stonek = [(MC[0] + np.cos(-np.pi / 2 + strana * t * np.pi) * (MRX + 0.1), MC[1] + np.sin(-np.pi / 2 + strana * t * np.pi) * (MRY + 0.1)) for t in np.linspace(0.0, 0.52, 12)]
        venec = np.minimum(venec, retez(X, Y, stonek, [0.014] * len(stonek)))
    D['venec'] = dict(d=venec, z=-0.15, T=0.035, R=0.03, barva='o', skupina='venec')
    KOTVY['medailon'] = [MC[0], MC[1], MRX, MRY]
    return D

# ---------------------------------------------------------------- 2D náhled
def nahled(cesta, N=900):
    x = np.linspace(-1.35, 1.35, N)
    y = np.linspace(1.6, -1.6, int(N * 3.2 / 2.7))
    X, Y = np.meshgrid(x, y)
    D = navrh(X, Y)
    vyska = np.full(X.shape, -1.0)
    barva = np.zeros(X.shape + (3,))
    BARVY = {'s': (0.86, 0.87, 0.9), 'z': (0.92, 0.72, 0.3), 'k': (0.92, 0.72, 0.3), 'o': (0.92, 0.72, 0.3), 'c': (0.8, 0.2, 0.2), 'b': (1, 1, 1), 't': (0.2, 0.2, 0.25), 'n': (0.11, 0.17, 0.29)}
    for jm, p in sorted(D.items(), key=lambda kv: kv[1]['z']):
        h = p['z'] + p['T'] * np.sqrt(np.clip(-p['d'] / p['R'], 0, 1))
        m = (p['d'] < 0) & (h > vyska)
        vyska[m] = h[m]
        barva[m] = BARVY[p['barva']]
    gy, gx = np.gradient(vyska, y[1] - y[0], x[1] - x[0])
    nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    svetlo = np.clip((-gx * -0.5 + -gy * 0.6 + 1 * 0.62) * nz, 0, 1)
    svetlo[np.abs(gx) > 50] = 0.3
    img = np.where((vyska > -1)[..., None], barva * (0.25 + 0.75 * svetlo[..., None]), np.array([0.95, 0.93, 0.89]))
    import cv2
    cv2.imwrite(cesta, (img[..., ::-1] * 255).astype(np.uint8))

# ---------------------------------------------------------------- 3D
MATERIAL = {'s': 0, 'z': 1, 'c': 2, 'b': 3, 't': 4, 'n': 5, 'k': 6, 'o': 7}
KOTVY = {'hlava': (-0.2, 0.56, 0.05), 'tlapa': (-0.12, 0.34, 0.09), 'ocas': (0.24, -0.42, -0.1)}

def stavba(krok=0.0055, kz=0.0055):
    from scipy.ndimage import map_coordinates
    x = np.arange(-1.3, 1.3 + 1e-9, krok)
    y = np.arange(-1.55, 1.6 + 1e-9, krok)
    X, Y = np.meshgrid(x, y)  # [iy, ix]
    D = navrh(X, Y)
    skupiny = {}
    for jm, p in D.items():
        skupiny.setdefault(p['skupina'], []).append((jm, p))
    vystup = []
    for sk, dily in skupiny.items():
        maska = np.zeros(X.shape, bool)
        for _, p in dily:
            maska |= p['d'] < 0.01
        iy, ix = np.where(maska)
        y0, y1, x0, x1 = max(iy.min() - 3, 0), min(iy.max() + 4, len(y)), max(ix.min() - 3, 0), min(ix.max() + 4, len(x))
        zmin = min(p['z'] - p['T'] for _, p in dily) - 3 * kz
        zmax = max(p['z'] + p['T'] for _, p in dily) + 3 * kz
        z = np.arange(zmin, zmax + 1e-9, kz)
        V = np.full((y1 - y0, x1 - x0, len(z)), 1e9, np.float32)
        for _, p in dily:
            d = p['d'][y0:y1, x0:x1].astype(np.float32)
            h = (p['T'] * np.sqrt(np.clip(-d / p['R'], 0, 1))).astype(np.float32)
            V = np.minimum(V, np.maximum(d[..., None], np.abs(z[None, None, :] - p['z']) - h[..., None]))
        vert, tri, nor, _ = measure.marching_cubes(V, 0.0, spacing=(krok, krok, kz))
        P = np.stack([vert[:, 1] + x[x0], vert[:, 0] + y[y0], vert[:, 2] + z[0]], 1).astype(np.float32)
        N = np.stack([nor[:, 1], nor[:, 0], nor[:, 2]], 1).astype(np.float32)
        # materiál vrcholu: díl, ke kterému má vrchol nejblíž
        nejlepsi = np.full(len(P), 1e9); mat = np.zeros(len(P), np.uint8)
        souradnice = [(P[:, 1] - y[0]) / krok, (P[:, 0] - x[0]) / krok]
        for _, p in dily:
            d = map_coordinates(p['d'], souradnice, order=1, mode='nearest')
            h = p['T'] * np.sqrt(np.clip(-d / p['R'], 0, 1))
            f = np.maximum(d, np.abs(P[:, 2] - p['z']) - h)
            m = f < nejlepsi
            nejlepsi[m] = f[m]; mat[m] = MATERIAL[p['barva']]
        print(sk, len(P), 'vrcholů', len(tri), 'trojúhelníků', file=sys.stderr)
        vystup.append((sk, P, N, mat, tri.astype(np.uint32)))
    return vystup

def uloz(vystup, cesta):
    hlavicka = {'kotvy': {k: (list(v) if not isinstance(v, list) else v) for k, v in KOTVY.items()}, 'dily': []}
    data = b''
    for sk, P, N, mat, tri in vystup:
        hlavicka['dily'].append({'nazev': sk, 'pocet': len(P), 'indexu': int(tri.size)})
        data += P.tobytes() + N.tobytes() + mat.tobytes() + tri.tobytes()
    h = json.dumps(hlavicka).encode()
    with open(cesta, 'wb') as f:
        f.write(struct.pack('<I', len(h)) + h + data)

if __name__ == '__main__':
    if '--3d' in sys.argv:
        uloz(stavba(), sys.argv[sys.argv.index('--3d') + 1])
    if '--nahled' in sys.argv:
        nahled(sys.argv[sys.argv.index('--nahled') + 1])
