"""Obrázky maskota lva Václava z Adamovy předlohy (10 kreslených podob lva v mřížce 5 × 2, s popisky dole).

Z každého políčka vyřízne postavu bez pozadí (políčka 1–4 vyplněním krémového pozadí od okrajů, ostatní
přes rembg, dva modely, jejich masky se sloučí a vyčistí), uloží celou postavu public/maskot/postava-N.webp
(480 × 640, všechny ve stejném měřítku, nohy na stejné čáře, ať je vidět, jak lev roste), hlavu
public/maskot/portret-N.webp (256 × 256) a mapu hloubky public/maskot/hloubka-N.webp, kterou
src/lib/maskot.ts kresbu vytlačí do 3D (zaoblený objem siluety + koule hlavy s hřívou + vystouplý
obličej a čumák). Popisky úrovní z předlohy se nepoužívají.

Spuštění:  pip install "rembg[cpu]" opencv-python-headless
           python3 skripty/maskot_obrazky.py predloha.jpg public/maskot
           python3 skripty/maskot_obrazky.py --jen-hloubka public/maskot   (jen přepočítá mapy hloubky)
"""
import sys
import numpy as np
import cv2
from PIL import Image
from rembg import remove, new_session

JEN_HLOUBKA = sys.argv[1] == '--jen-hloubka'
PREDLOHA, VYSTUP = sys.argv[1], sys.argv[2]
# políčka předlohy (x a y v pixelech předlohy 2576 × 1449, bez dělicích čar a bez popisků)
SLOUPCE = [(0, 537), (541, 1036), (1040, 1535), (1539, 2034), (2038, 2576)]
RADKY = [(0, 655), (728, 1362)]
SIRKA, VYSKA, PATA = 480, 640, 626  # plátno postavy a výška, kde stojí nohy

if not JEN_HLOUBKA:
    im = Image.open(PREDLOHA).convert('RGB')
    modely = [new_session('isnet-anime'), new_session('isnet-general-use')]

def maska_vyplni(policko, tol=12):
    """Políčka bez záře: pozadí = krém spojený s okrajem políčka (vyplnění od okrajů s pevnou tolerancí).
    Bílé plochy uvnitř obrysu (brada, bryndák) tak zůstanou, i když se barvou pozadí podobají."""
    rgb = np.ascontiguousarray(np.asarray(policko))
    h, w = rgb.shape[:2]
    m = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(0, w, 40):
        for y in (1, h - 2):
            if m[y + 1, x + 1] == 0:
                cv2.floodFill(rgb.copy(), m, (x, y), (0, 0, 0), (tol,) * 3, (tol,) * 3, 4 | cv2.FLOODFILL_FIXED_RANGE | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    for y in range(0, h, 40):
        for x in (1, w - 2):
            if m[y + 1, x + 1] == 0:
                cv2.floodFill(rgb.copy(), m, (x, y), (0, 0, 0), (tol,) * 3, (tol,) * 3, 4 | cv2.FLOODFILL_FIXED_RANGE | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    pevna = (m[1:-1, 1:-1] == 0).astype(np.uint8)
    pevna = cv2.morphologyEx(pevna, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, stitky, st, _ = cv2.connectedComponentsWithStats(pevna, 8)
    nejvetsi = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    blizko = cv2.dilate((stitky == nejvetsi).astype(np.uint8), np.ones((15, 15), np.uint8))
    pevna = np.isin(stitky, [i for i in range(1, n) if i == nejvetsi or (st[i, cv2.CC_STAT_AREA] > 120 and blizko[stitky == i].any())]).astype(np.uint8)
    vnitrek = cv2.erode(pevna, np.ones((3, 3), np.uint8)).astype(np.float32)
    return np.clip(cv2.GaussianBlur(vnitrek, (3, 3), 0.8), 0, 1)

def maska(policko):
    """Sloučí masky dvou modelů a odstraní zbytky pozadí (záře, jiskry, šum)."""
    masky = [np.asarray(remove(policko, session=s, only_mask=True), np.float32) / 255 for s in modely]
    a = np.max(masky, axis=0)
    jiste = masky[1] > 0.9  # obecný model si je jistý: tam pozadí nemazat ani když je barva podobná (bílý čumák)
    rgb = np.asarray(policko, np.float32)
    # odhad pozadí: to, co oba modely nechaly venku, rozmazané přes postavu
    pozadi_maska = (a < 0.05).astype(np.uint8)
    pozadi = cv2.inpaint(np.asarray(policko), (1 - pozadi_maska) * 255, 9, cv2.INPAINT_TELEA).astype(np.float32)
    podobne = np.linalg.norm(rgb - pozadi, axis=2) < 28
    a[(a < 0.97) & podobne & ~jiste] = 0
    # oblasti uzavřené tmavým obrysem kresby patří k postavě, pokud je aspoň jeden model trochu bral (bílý čumák, bryndák)
    tmave = (cv2.cvtColor(np.asarray(policko), cv2.COLOR_RGB2GRAY) < 95).astype(np.uint8)
    tmave = cv2.dilate(tmave, np.ones((3, 3), np.uint8))
    venku = np.zeros((tmave.shape[0] + 2, tmave.shape[1] + 2), np.uint8)
    pruchozi = (1 - tmave).copy()
    for (yy, xx) in [(0, 0), (0, pruchozi.shape[1] - 1), (pruchozi.shape[0] - 1, 0), (pruchozi.shape[0] - 1, pruchozi.shape[1] - 1)]:
        if pruchozi[yy, xx]:
            cv2.floodFill(pruchozi, venku, (xx, yy), 2)
    uvnitr = (pruchozi == 1).astype(np.uint8)
    n, stitky, statistiky, _ = cv2.connectedComponentsWithStats(uvnitr, 4)
    for i in range(1, n):
        oblast = stitky == i
        if a[oblast].mean() > 0.12:
            a[oblast] = np.maximum(a[oblast], 1.0)
    a[tmave.astype(bool) & (cv2.dilate((a > 0.5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)] = np.maximum(a[tmave.astype(bool) & (cv2.dilate((a > 0.5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)], 1.0)
    pevna = (a > 0.5).astype(np.uint8)
    n, stitky, statistiky, _ = cv2.connectedComponentsWithStats(pevna, 8)
    if n > 1:
        nejvetsi = 1 + int(np.argmax(statistiky[1:, cv2.CC_STAT_AREA]))
        blizko = cv2.dilate((stitky == nejvetsi).astype(np.uint8), np.ones((15, 15), np.uint8))
        nechat = np.zeros(n, bool)
        for i in range(1, n):
            plocha = statistiky[i, cv2.CC_STAT_AREA]
            nechat[i] = i == nejvetsi or (plocha > 120 and blizko[stitky == i].any())
        pevna = nechat[stitky].astype(np.uint8)
    # drobné díry (do 40 px) zalepit, větší mezery (mezi ocasy a tělem) nechat
    diry = (1 - pevna).astype(np.uint8)
    n, stitky, statistiky, _ = cv2.connectedComponentsWithStats(diry, 4)
    for i in range(1, n):
        if statistiky[i, cv2.CC_STAT_AREA] < 40:
            pevna[stitky == i] = 1
    # okraj o pixel dovnitř a změkčit: na tmavém pozadí pak nesvítí světlý lem
    vnitrek = cv2.erode(pevna, np.ones((3, 3), np.uint8)).astype(np.float32)
    return np.clip(cv2.GaussianBlur(vnitrek, (3, 3), 0.8), 0, 1)

def hlava(alfa, rgb):
    """Čtverec kolem hřívy (oranžový kruh) s korunou nahoře."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    oranzova = ((hsv[..., 0] >= 5) & (hsv[..., 0] <= 22) & (hsv[..., 1] > 150) & (hsv[..., 2] > 170) & (alfa > 0.5)).astype(np.uint8)
    oranzova = cv2.morphologyEx(oranzova, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    oranzova = cv2.morphologyEx(oranzova, cv2.MORPH_OPEN, np.ones((25, 25), np.uint8))  # pryč tenké ocasy, zbude kruh hřívy
    n, stitky, st, _ = cv2.connectedComponentsWithStats(oranzova, 8)
    # hříva je největší oranžová plocha v horní polovině postavy
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    x, y, w, h = st[i, :4]
    strana = int(max(w, h) * 1.42)
    cx, cy = x + w / 2, y + h / 2 - max(w, h) * 0.06
    return int(cx - strana / 2), int(cy - strana / 2), strana

def vyrez():
    for r, (y0, y1) in enumerate(RADKY):
        for s, (x0, x1) in enumerate(SLOUPCE):
            n = r * 5 + s + 1
            policko = im.crop((x0, y0, x1, y1))
            a = maska_vyplni(policko) if n <= 4 else maska(policko)
            rgba = np.dstack([np.asarray(policko), (a * 255).astype(np.uint8)])
            ys, xs = np.where(a > 0.5)
            # postava: střed políčka na střed plátna, spodek postavy na čáru PATA
            dx = SIRKA // 2 - (x1 - x0) // 2
            dy = PATA - ys.max()
            platno = Image.new('RGBA', (SIRKA, VYSKA), (0, 0, 0, 0))
            platno.alpha_composite(Image.fromarray(rgba, 'RGBA'), (max(dx, 0), max(dy, 0)), (max(-dx, 0), max(-dy, 0)))
            platno.save(f'{VYSTUP}/postava-{n}.webp', 'WEBP', quality=90, method=6)
            hx, hy, strana = hlava(a, np.asarray(policko))
            port = Image.new('RGBA', (strana, strana), (0, 0, 0, 0))
            port.alpha_composite(Image.fromarray(rgba, 'RGBA').crop((hx, hy, hx + strana, hy + strana)))
            port.resize((256, 256), Image.LANCZOS).save(f'{VYSTUP}/portret-{n}.webp', 'WEBP', quality=90, method=6)
            print(n, 'postava', platno.getbbox(), 'hlava', (hx, hy, strana))


def hloubka(i):
    """Mapa hloubky postavy: 1 = nejblíž (čumák), 0 = pozadí."""
    im = np.asarray(Image.open(f'{VYSTUP}/postava-{i}.webp').convert('RGBA'))
    a = (im[..., 3] > 127).astype(np.uint8)
    rgb = im[..., :3]
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    H, S, V = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    # 1) celý objem: vzdálenost od okraje, odmocnina = zaoblení
    dt = cv2.distanceTransform(a, cv2.DIST_L2, 5)
    objem = np.sqrt(np.clip(dt / 28.0, 0, 1))
    # 2) hlava: největší oranžová plocha (hříva) a díry v ní (obličej) = kotouč hlavy
    oranz = ((H >= 5) & (H <= 20) & (S > 140) & (V > 150) & (a > 0)).astype(np.uint8)
    oranz = cv2.morphologyEx(oranz, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, st, stats, _ = cv2.connectedComponentsWithStats(oranz, 8)
    k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    hriva = (st == k).astype(np.uint8)
    x, y, w, h = stats[k, :4]
    cx, cy, R = x + w / 2, y + h / 2, max(w, h) / 2
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    r = np.hypot(xx - cx, yy - cy) / R
    kotouc = (r < 1.02).astype(np.float32) * a
    koule = np.clip(1 - r ** 2, 0, 1) ** 0.6 * kotouc
    # 3) obličej: neoranžové pixely uvnitř kotouče a bílá brada pod ním; vystoupí dopředu, čumák nejvíc
    oblicej = ((kotouc > 0) & (hriva == 0)).astype(np.uint8)
    bila = ((S < 40) & (V > 200) & (a > 0)).astype(np.uint8)
    brada = cv2.dilate(oblicej, np.ones((25, 25), np.uint8)) & bila & (yy < cy + R * 1.45).astype(np.uint8)
    oblicej = cv2.morphologyEx(oblicej | brada, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    dto = cv2.distanceTransform(oblicej, cv2.DIST_L2, 5)
    vystup = np.sqrt(np.clip(dto / (R * 0.35), 0, 1))
    # čumák: střed obličeje posunutý k nosu (růžová) dopředu
    ruzova = ((H >= 165) | (H <= 4)) & (S > 60) & (V > 170) & (oblicej > 0)
    if ruzova.sum() > 20:
        ny, nx = np.mean(np.where(ruzova), axis=1)
        cumak = np.exp(-((xx - nx) ** 2 + (yy - ny) ** 2) / (2 * (R * 0.28) ** 2)) * oblicej
    else:
        cumak = 0
    d = 0.42 * objem + 0.38 * koule + 0.22 * vystup + 0.18 * cumak
    d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 2.2)
    # za okraj siluety se hloubka jen protáhne (nespadne k nule), jinak by se při natočení okraj kresby rozmazal po stěně
    uvnitr = im[..., 3] > 127
    d[~uvnitr] = 0
    for _ in range(16):
        d = np.where(uvnitr, d, cv2.dilate(d, np.ones((3, 3), np.uint8)))
    return np.clip(d / max(d.max(), 1e-6), 0, 1)


if not JEN_HLOUBKA:
    vyrez()
for n in range(1, 11):
    Image.fromarray((hloubka(n) * 255).astype(np.uint8)).save(f'{VYSTUP}/hloubka-{n}.webp', 'WEBP', lossless=True, method=6)
