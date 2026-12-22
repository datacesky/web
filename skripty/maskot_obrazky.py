"""Obrázky maskota lva Václava. Číslo v názvu souboru = úroveň hráče (1–12).

Úrovně 1–8, 10 a 12 jsou z Adamovy předlohy (10 kreslených podob lva v mřížce 5 × 2, s popisky dole),
úrovně 9 a 11 a pózy mimo hry (vaclav-lupa, vaclav-zmateny) ze samostatných obrázků na bílém pozadí.

Z každého políčka vyřízne postavu bez pozadí (políčka 1–4 vyplněním krémového pozadí od okrajů, ostatní
přes rembg, dva modely, jejich masky se sloučí a vyčistí), uloží celou postavu public/maskot/postava-N.webp
(480 × 640, všechny ve stejném měřítku, nohy na stejné čáře, ať je vidět, jak lev roste), hlavu
public/maskot/portret-N.webp (256 × 256) a mapu hloubky public/maskot/hloubka-N.webp, kterou
src/lib/maskot.ts kresbu vytlačí do 3D (zaoblený objem siluety + koule hlavy s hřívou + vystouplý
obličej a čumák). Popisky úrovní z předlohy se nepoužívají.

Samostatný obrázek se zmenší tak, aby měl lev stejně velkou hřívu jako na předloze. Bílá uvnitř kresby zůstává,
průhledné jsou jen okolí a mezery mezi rukou a tělem: do každé mezery se zadá jeden bod x,y v pixelech obrázku.

Spuštění:  pip install "rembg[cpu]" opencv-python-headless
           python3 skripty/maskot_obrazky.py predloha.jpg public/maskot
           python3 skripty/maskot_obrazky.py --uroven 9 rytir.jpg public/maskot 1191,1500   (jedna úroveň)
           python3 skripty/maskot_obrazky.py --poza vaclav-lupa lupa.jpg public/maskot 670,1250   (jen postava)
           python3 skripty/maskot_obrazky.py --male public/maskot          (malé postavy do patičky webu, postava-N-440.webp)
           python3 skripty/maskot_obrazky.py --jen-hloubka public/maskot   (jen přepočítá mapy hloubky)
"""
import sys
import numpy as np
import cv2
from PIL import Image
from ikony_archy import popredi, zmensi, orez

REZIM = sys.argv[1] if sys.argv[1].startswith('--') else '--predloha'
VYSTUP = sys.argv[4] if REZIM in ('--uroven', '--poza') else sys.argv[2]
UROVNE = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12]  # úrovně podob v pořadí políček předlohy
# políčka předlohy (x a y v pixelech předlohy 2576 × 1449, bez dělicích čar a bez popisků)
SLOUPCE = [(0, 537), (541, 1036), (1040, 1535), (1539, 2034), (2038, 2576)]
RADKY = [(0, 655), (728, 1362)]
SIRKA, VYSKA, PATA = 480, 640, 626  # plátno postavy a výška, kde stojí nohy
PATICKA = [4, 6, 7, 8, 10]  # podoby, které stojí v patičce webu (pruvodce v src/lib/maskot-data.ts)
HRIVA = 260  # průměr hřívy dospělého lva na plátně

if REZIM == '--predloha':
    from rembg import remove, new_session
    im = Image.open(sys.argv[1]).convert('RGB')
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

def hriva(alfa, rgb, zaceleni=9):
    """Obdélník hřívy (oranžový kruh). zaceleni: jak široké tahy pastelky přes hřívu se mají přemostit."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    oranzova = ((hsv[..., 0] >= 5) & (hsv[..., 0] <= 22) & (hsv[..., 1] > 150) & (hsv[..., 2] > 170) & (alfa > 0.5)).astype(np.uint8)
    oranzova = cv2.morphologyEx(oranzova, cv2.MORPH_CLOSE, np.ones((zaceleni, zaceleni), np.uint8))
    oranzova = cv2.morphologyEx(oranzova, cv2.MORPH_OPEN, np.ones((25, 25), np.uint8))  # pryč tenké ocasy, zbude kruh hřívy
    n, stitky, st, _ = cv2.connectedComponentsWithStats(oranzova, 8)
    # hříva je největší oranžová plocha v horní polovině postavy
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    return [int(v) for v in st[i, :4]]

def hlava(alfa, rgb):
    """Čtverec kolem hřívy s korunou nahoře."""
    x, y, w, h = hriva(alfa, rgb)
    strana = int(max(w, h) * 1.42)
    cx, cy = x + w / 2, y + h / 2 - max(w, h) * 0.06
    return int(cx - strana / 2), int(cy - strana / 2), strana

def vyrez():
    for r, (y0, y1) in enumerate(RADKY):
        for s, (x0, x1) in enumerate(SLOUPCE):
            n = UROVNE[r * 5 + s]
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


def jedna(nazev, obrazek, diry, portret):
    """Postava (a portrét) ze samostatného obrázku na bílém pozadí ve stejném měřítku jako předloha."""
    rgb = np.asarray(Image.open(obrazek).convert('RGB'))
    m = popredi(rgb, diry)
    x1, y1, x2, y2 = orez(m)
    rgb, m = rgb[y1:y2, x1:x2], m[y1:y2, x1:x2]
    k = 0.28  # hříva se měří na zmenšené kresbě, na plné velikosti by ji tahy pastelky rozdělily
    hx, hy, sirka, _ = hriva(cv2.resize(m, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32), cv2.resize(rgb, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), 21)
    lev = zmensi(rgb, m, HRIVA / sirka * k)
    h, w = lev.shape[:2]
    platno = Image.new('RGBA', (SIRKA, VYSKA), (0, 0, 0, 0))
    platno.paste(Image.fromarray(lev, 'RGBA'), ((SIRKA - w) // 2, PATA + 1 - h))
    platno.save(f'{VYSTUP}/{nazev}.webp', 'WEBP', quality=90, method=6)
    print(nazev, 'postava', platno.getbbox(), 'měřítko', round(HRIVA / sirka * k, 3))
    if portret:
        z = HRIVA / sirka  # stejný výřez jako hlava(), jen podle šířky hřívy (dole ji zakrývá oblečení)
        strana = int(HRIVA * 1.42)
        px = int((SIRKA - w) // 2 + hx * z + HRIVA / 2 - strana / 2)
        py = int(PATA + 1 - h + hy * z + HRIVA / 2 - HRIVA * 0.06 - strana / 2)
        platno.crop((px, py, px + strana, py + strana)).resize((256, 256), Image.LANCZOS).save(f'{VYSTUP}/{portret}.webp', 'WEBP', quality=90, method=6)
        print(portret, 'hlava', (px, py, strana))


def uloz_hloubku(n):
    Image.fromarray((hloubka(n) * 255).astype(np.uint8)).save(f'{VYSTUP}/hloubka-{n}.webp', 'WEBP', lossless=True, method=6)


def male():
    for n in PATICKA:
        Image.open(f'{VYSTUP}/postava-{n}.webp').convert('RGBA').resize((330, 440), Image.LANCZOS).save(f'{VYSTUP}/postava-{n}-440.webp', 'WEBP', quality=86, method=6)


if REZIM == '--male':
    male()
elif REZIM in ('--uroven', '--poza'):
    kdo, body = sys.argv[2], [tuple(int(v) for v in b.split(',')) for b in sys.argv[5:]]
    if REZIM == '--uroven':
        jedna(f'postava-{kdo}', sys.argv[3], body, f'portret-{kdo}')
        uloz_hloubku(kdo)
    else:
        jedna(kdo, sys.argv[3], body, None)
else:
    if REZIM == '--predloha':
        vyrez()
        male()
    for n in range(1, 13):
        uloz_hloubku(n)
