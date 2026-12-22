"""3D ikony webu z Adamových archů 2 × 2 (čtyři předměty na bílém pozadí, obrázky z Gemini).

Každý arch rozřízne na čtyři ikony, bílé pozadí (i v dírách uvnitř předmětu) zprůhlední, předmět ořízne, sjednotí
jeho velikost a uloží public/ikony/{nazev}-192.webp a -96.webp. Krémové plochy (vlajka, sníh, okraj mapy) zůstávají:
za pozadí se bere jen skoro čistá bílá, která souvisí s okrajem archu, nebo uzavřená bílá díra v předmětu.

Spuštění:  pip install opencv-python-headless pillow
           python3 skripty/ikony_archy.py arch-1.png souhrn-mesice starsi-vydani videa hlasovani
           (názvy v pořadí vlevo nahoře, vpravo nahoře, vlevo dole, vpravo dole)
"""
import sys
import numpy as np
import cv2
from PIL import Image

BILA = 246       # nejmenší složka RGB, od které je bod skoro bílý
PLATNO = 192     # velikost ikony
NEJVIC = 178     # nejdelší strana předmětu na plátně 192 px
PLOCHA = 158     # odmocnina z plochy obdélníku předmětu: široké i vysoké předměty pak působí stejně velké


def popredi(rgb, diry=None, nejmensi=16):
    """Maska předmětu na bílém pozadí (1 = předmět). diry=None: průhledná je každá uzavřená bílá plocha,
    jinak jen ty, ve kterých leží některý z bodů [(x, y), …] (kresby, které mají bílou i uvnitř)."""
    bila = (rgb.min(2) >= BILA).astype(np.uint8)
    n, st, s, _ = cv2.connectedComponentsWithStats(bila, connectivity=4)
    ven = (set(st[0]) | set(st[-1]) | set(st[:, 0]) | set(st[:, -1])) - {0}
    if diry is None:
        for i in range(1, n):
            w, h, plocha = s[i, cv2.CC_STAT_WIDTH], s[i, cv2.CC_STAT_HEIGHT], s[i, cv2.CC_STAT_AREA]
            odlesk = plocha < 140 and max(w, h) < 1.8 * min(w, h)  # malá kulatá skvrna = odlesk na perle, ne díra
            if plocha >= nejmensi and not odlesk:
                ven.add(i)
    else:
        ven |= {int(st[y, x]) for x, y in diry} - {0}
    venku = np.isin(st, list(ven)).astype(np.uint8)
    # bledá šedavá záře kolem předmětu (v rozích a dírách) k pozadí patří taky, krémová barva ne (má víc červené než modré)
    r, b = rgb[..., 0].astype(np.int16), rgb[..., 2].astype(np.int16)
    zare = ((rgb.min(2) >= 228) & (r - b <= 7)).astype(np.uint8)
    for _ in range(7):
        venku |= cv2.dilate(venku, np.ones((3, 3), np.uint8)) & zare
    m = 1 - venku
    # osamělý šum z komprese pryč, předmět dva pixely dovnitř: na tmavém pozadí pak nesvítí bílý lem
    n, st, s, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    m = np.isin(st, [i for i in range(1, n) if s[i, cv2.CC_STAT_AREA] > 150]).astype(np.uint8)
    return cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))


def zmensi(rgb, maska, meritko):
    """Zmenší kresbu i masku. Barva se počítá jen z bodů předmětu, takže do okraje nepronikne bílá."""
    h, w = maska.shape
    cil = (max(1, round(w * meritko)), max(1, round(h * meritko)))
    a = maska.astype(np.float32)
    barva = cv2.resize(rgb.astype(np.float32) * a[..., None], cil, interpolation=cv2.INTER_AREA)
    alfa = cv2.resize(a, cil, interpolation=cv2.INTER_AREA)
    barva = barva / np.maximum(alfa, 1e-4)[..., None]
    return np.dstack([np.clip(barva, 0, 255), alfa * 255]).round().astype(np.uint8)


def orez(maska):
    ys, xs = np.where(maska > 0)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def ikony(arch, nazvy, vystup='public/ikony'):
    rgb = np.asarray(Image.open(arch).convert('RGB'))
    H, W = rgb.shape[:2]
    for i, nazev in enumerate(nazvy):
        y0, x0 = (i // 2) * (H // 2), (i % 2) * (W // 2)
        kus = rgb[y0:y0 + H // 2, x0:x0 + W // 2]
        m = popredi(kus)
        x1, y1, x2, y2 = orez(m)
        kus, m = kus[y1:y2, x1:x2], m[y1:y2, x1:x2]
        w, h = x2 - x1, y2 - y1
        for vel in (192, 96):
            k = vel / PLATNO
            obr = Image.fromarray(zmensi(kus, m, k * min(NEJVIC / max(w, h), PLOCHA / (w * h) ** 0.5)), 'RGBA')
            platno = Image.new('RGBA', (vel, vel), (0, 0, 0, 0))
            platno.paste(obr, ((vel - obr.width) // 2, (vel - obr.height) // 2))
            platno.save(f'{vystup}/{nazev}-{vel}.webp', 'WEBP', quality=88, method=6)
        print(nazev, f'{w} × {h}', '→', obr.size)


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    ikony(sys.argv[1], sys.argv[2:6])
