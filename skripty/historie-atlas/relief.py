"""Historické okénko: stínovaný reliéf pod mapu (Natural Earth SR_HR, public domain) v projekci mapy.
Šedá 128 = rovina (nic nemění), světlejší a tmavší svahy zesvětlí nebo ztmaví barvu území (hard-light).

    python3 skripty/historie-atlas/relief.py /cesta/SR_HR.tif /tmp/historie-data
"""
import sys, math, os, json
import numpy as np, cv2, rasterio
from rasterio.windows import Window
L0, F0 = math.radians(15.5), math.radians(50)
X0, Y0, MER, W, H = -0.12542994111377162, -0.10990035982489144, 5340.395869362236, 1400, 1239
q = 2
X, Y = np.meshgrid((np.arange(W * q) + .5) / q, (np.arange(H * q) + .5) / q)
x, y = X / MER + X0, -(Y / MER + Y0)
rho = np.maximum(np.hypot(x, y), 1e-12); c = 2 * np.arcsin(rho / 2)
lat = np.degrees(np.arcsin(np.cos(c) * math.sin(F0) + y * np.sin(c) * math.cos(F0) / rho))
lon = np.degrees(L0 + np.arctan2(x * np.sin(c), rho * math.cos(F0) * np.cos(c) - y * math.sin(F0) * np.sin(c)))
with rasterio.open(sys.argv[1]) as r:
    px = 360 / r.width; a, b = int(180 / px), int((90 - 60) / px)
    g = r.read(1, window=Window(a, b, int(34 / px), int(20 / px))).astype(np.float32)
s = cv2.remap(g, (lon / px - .5).astype(np.float32), ((60 - lat) / px - .5).astype(np.float32), cv2.INTER_CUBIC)
ROV = float(np.median(s[(s > 180) & (s < 250)]))
d = s - ROV
o = np.where(d < 0, 128 + d * 0.80, 128 + d * (62 / (255 - ROV)))
o = np.clip(o, 26, 198)
D = np.load(f'{sys.argv[2]}/dily.npy')[72:-72, 72:-72]
more = cv2.resize((D == 0).astype(np.uint8), (W * q, H * q), interpolation=cv2.INTER_AREA).astype(np.float32)
o = np.where(cv2.GaussianBlur(more, (0, 0), 1) > .5, 128, o).astype(np.uint8)
v = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'historie')
cv2.imwrite(f'{v}/relief.webp', cv2.resize(o, (2100, round(2100 * H / W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 72])
cv2.imwrite(f'{v}/relief-mobil.webp', cv2.resize(o, (1200, round(1200 * H / W)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 70])
print('rovina', ROV, [os.path.getsize(f'{v}/{n}') // 1024 for n in ('relief.webp', 'relief-mobil.webp')], 'kB')
