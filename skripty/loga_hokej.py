#!/usr/bin/env python3
"""Loga hokejových klubů jako nálepky (bílý okraj podle tvaru) pro /zebricky/hokejove-tituly/.

Zdroje: skripty/loga-hokej/{id}.png, průhledné pozadí, ideálně 500 px a víc (id = klíč v src/data/hokej-mistri.ts).
Oficiální loga dodává Adam, nekreslíme je. Výstup: public/loga/hokej/{id}.webp, oříznuté na kresbu.
Velikost výstupu nese optické vyrovnání (100 % rámečku = STRANA px, počítá s ní src/components/HokejLogo.astro).
Když logo chybí, stránka místo něj ukáže puk se zkratkou klubu.

Spuštění: python3 skripty/loga_hokej.py
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

KOREN = Path(__file__).resolve().parent.parent
VSTUP, VYSTUP = KOREN / 'skripty/loga-hokej', KOREN / 'public/loga/hokej'
STRANA = 240      # rámeček nálepky v px (na webu nejvýš 100 px)
OKRAJ = 9         # bílý okraj
PLOCHA = 0.50     # podíl plochy rámečku, ať jsou široká i vysoká loga opticky stejná

VYSTUP.mkdir(parents=True, exist_ok=True)
for soubor in sorted(VSTUP.glob('*.png')):
    im = Image.open(soubor).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    p = im.width / im.height
    mez = STRANA - 2 * OKRAJ - 4
    h = min((PLOCHA * STRANA * STRANA / p) ** 0.5, mez, mez / p)
    im = im.resize((round(h * p), round(h)), Image.LANCZOS)
    a = Image.new('RGBA', (STRANA, STRANA))
    a.paste(im, ((STRANA - im.width) // 2, (STRANA - im.height) // 2))
    alfa = np.array(a.getchannel('A'))
    jadro = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * OKRAJ + 1, 2 * OKRAJ + 1))
    podklad = cv2.dilate(alfa, jadro)
    # díry uvnitř loga vyplnit bíle, ať nálepka drží pohromadě
    obrysy, _ = cv2.findContours((podklad > 127).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    vypln = np.zeros_like(podklad)
    cv2.drawContours(vypln, obrysy, -1, 255, -1)
    podklad = cv2.GaussianBlur(np.maximum(podklad, cv2.erode(vypln, np.ones((3, 3), 'uint8'))), (3, 3), 0)
    bila = Image.new('RGBA', a.size, (255, 255, 255, 255))
    bila.putalpha(Image.fromarray(podklad))
    bila.alpha_composite(a)
    bila = bila.crop(bila.getchannel('A').getbbox())
    bila.save(VYSTUP / f'{soubor.stem}.webp', quality=88, method=6)
    print(f'{soubor.stem}: {im.width}×{im.height}')
