"""Obrázky maskota lva Václava z Adamovy předlohy (10 kreslených podob lva v mřížce 5 × 2, s popisky dole).

Z každého políčka vyřízne postavu bez pozadí (rembg, dva modely, jejich masky se sloučí a vyčistí),
uloží celou postavu public/maskot/postava-N.webp (480 × 640, všechny ve stejném měřítku, nohy na stejné
čáře, ať je vidět, jak lev roste) a hlavu public/maskot/portret-N.webp (256 × 256).
Popisky úrovní z předlohy se nepoužívají (jména proměn jsou v src/lib/maskot-data.ts).

Spuštění:  pip install "rembg[cpu]" opencv-python-headless
           python3 skripty/maskot_obrazky.py predloha.jpg public/maskot
"""
import sys
import numpy as np
import cv2
from PIL import Image
from rembg import remove, new_session

PREDLOHA, VYSTUP = sys.argv[1], sys.argv[2]
# políčka předlohy (x a y v pixelech předlohy 2576 × 1449, bez dělicích čar a bez popisků)
SLOUPCE = [(0, 537), (541, 1036), (1040, 1535), (1539, 2034), (2038, 2576)]
RADKY = [(0, 655), (728, 1362)]
SIRKA, VYSKA, PATA = 480, 640, 626  # plátno postavy a výška, kde stojí nohy

im = Image.open(PREDLOHA).convert('RGB')
modely = [new_session('isnet-anime'), new_session('isnet-general-use')]

def maska(policko):
    """Sloučí masky dvou modelů a odstraní zbytky pozadí (záře, jiskry, šum)."""
    a = np.max([np.asarray(remove(policko, session=s, only_mask=True), np.float32) / 255 for s in modely], axis=0)
    rgb = np.asarray(policko, np.float32)
    # odhad pozadí: to, co oba modely nechaly venku, rozmazané přes postavu
    pozadi_maska = (a < 0.05).astype(np.uint8)
    pozadi = cv2.inpaint(np.asarray(policko), (1 - pozadi_maska) * 255, 9, cv2.INPAINT_TELEA).astype(np.float32)
    podobne = np.linalg.norm(rgb - pozadi, axis=2) < 28
    a[(a < 0.97) & podobne] = 0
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

for r, (y0, y1) in enumerate(RADKY):
    for s, (x0, x1) in enumerate(SLOUPCE):
        n = r * 5 + s + 1
        policko = im.crop((x0, y0, x1, y1))
        a = maska(policko)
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
