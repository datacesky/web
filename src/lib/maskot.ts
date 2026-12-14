// Maskot data.cesky: kreslený český lev Václav (dva ocasy, koruna) podle Adamovy předlohy.
// Obrázky podob jsou v public/maskot/ (postava-N.webp), která podoba patří k úrovni, říká src/lib/maskot-data.ts.
// Tady je jen život: lev dýchá, pohupuje se, naklání se za myší, po klepnutí zamává nebo poskočí, při nové
// podobě se otočí a vybuchne ohňostroj. Od 6. podoby má za sebou zlatou záři, od 7. jiskry, od 9. paprsky
// a poslední podoba (se žezlem) ohňostroj, jako v předloze.
import { JMENO, podoba, obrazekMaskota, type Pohled } from './maskot-data';
export { PROMENY, MAX_UROVEN, obrazekMaskota } from './maskot-data';

export type Akce = 'mavani' | 'radost' | 'smutek' | 'levelup' | 'kyvnuti';
export type Maskot = {
  akce: (a: Akce) => void;
  uroven: (n: number, sOslavou?: boolean) => void;
  znic: () => void;
};

const klidne = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const omez = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const plynule = (t: number) => t * t * (3 - 2 * t);
const hrb = (t: number, nabeh = 0.2, dobeh = 0.25) => (t <= 0 || t >= 1 ? 0 : t < nabeh ? plynule(t / nabeh) : t > 1 - dobeh ? plynule((1 - t) / dobeh) : 1);
const DELKY: Record<Akce, number> = { mavani: 1.2, radost: 1.1, smutek: 2.0, levelup: 1.6, kyvnuti: 0.8 };

type Castice = { x: number; y: number; vx: number; vy: number; zivot: number; delka: number; barva: string; r: number };
const BARVY_OHNE = ['#F7C948', '#F08829', '#E8483B', '#FFF1B8', '#F5A623'];

/** Živý maskot v prvku el (obrázek .maskot__obr v něm už může být z maskot-misto.ts). */
export async function vytvorMaskota(el: HTMLElement, volby: { uroven: number; pohled?: Pohled; interaktivni?: boolean; uvitani?: boolean; natoceni?: number }): Promise<Maskot> {
  const pohled = volby.pohled ?? 'cely';
  el.classList.add('maskot');
  let img = el.querySelector<HTMLImageElement>('.maskot__obr');
  if (!img) { img = new Image(); img.className = 'maskot__obr'; img.alt = ''; el.appendChild(img); }
  const obr = img;
  // rozložení i bez src/styles/hry.css (třeba v dílně): obrázek přes celý prvek, nohy dole, efekty za ním
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  Object.assign(obr.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'contain', objectPosition: pohled === 'portret' ? '50% 50%' : '50% 100%', transformOrigin: '50% 97%', pointerEvents: 'none' });
  obr.setAttribute('role', 'img');
  obr.setAttribute('aria-label', `Lev ${JMENO}`);
  let n = podoba(volby.uroven);
  obr.src = obrazekMaskota(volby.uroven, pohled);
  // plátno na efekty za lvem (záře, paprsky, jiskry, ohňostroj)
  const cv = document.createElement('canvas');
  cv.className = 'maskot__efekt';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  el.insertBefore(cv, obr);
  const c = cv.getContext('2d')!;
  const klid = klidne();
  let w = 1, h = 1, dpr = 1;
  const velikost = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = Math.max(1, el.clientWidth); h = Math.max(1, el.clientHeight);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  };
  const ro = new ResizeObserver(() => { velikost(); if (klid) kresli(0); });
  ro.observe(el);
  velikost();

  // jiskry kolem lva (pevná místa, třpytí se)
  let nahoda = 7;
  const rnd = () => ((nahoda = (nahoda * 16807) % 2147483647) / 2147483647);
  const jiskry = Array.from({ length: 14 }, () => ({ x: 0.12 + rnd() * 0.76, y: 0.06 + rnd() * 0.7, f: rnd() * 6.28, v: 1.5 + rnd() * 2, s: 0.5 + rnd() * 0.6 }))
    .filter((j) => Math.hypot(j.x - 0.5, (j.y - 0.42) * 0.9) > 0.26); // ne přes obličej
  let castice: Castice[] = [];
  let dalsiOhen = 1.2;
  const ohnostroj = (x: number, y: number, pocet = 26, sila = 1) => {
    if (klid) return;
    const barva = BARVY_OHNE[Math.floor(rnd() * BARVY_OHNE.length)];
    for (let i = 0; i < pocet; i++) {
      const a = (i / pocet) * Math.PI * 2 + rnd() * 0.2, v = (0.12 + rnd() * 0.1) * sila;
      castice.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, zivot: 0, delka: 0.9 + rnd() * 0.5, barva: rnd() < 0.3 ? '#FFF1B8' : barva, r: 1.6 + rnd() * 1.4 });
    }
  };
  const hvezda = (x: number, y: number, r: number, a: number) => {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, u = (i / 8) * Math.PI * 2; c.lineTo(Math.cos(u) * rr, Math.sin(u) * rr); }
    c.closePath(); c.fill(); c.restore();
  };

  function kresli(t: number) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h * (pohled === 'portret' ? 0.5 : 0.42), R = Math.min(w, h * 0.8) * 0.62;
    // zlatá záře (od 6. podoby), paprsky (od 9.)
    if (n >= 9) {
      c.save(); c.translate(cx, cy); c.rotate(t * 0.08);
      const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.15);
      g.addColorStop(0, 'rgba(255,214,110,0.55)'); g.addColorStop(1, 'rgba(255,214,110,0)');
      c.fillStyle = g;
      for (let i = 0; i < 18; i++) {
        c.rotate((Math.PI * 2) / 18);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 1.2, -R * 0.09); c.lineTo(R * 1.2, R * 0.09); c.closePath(); c.fill();
      }
      c.restore();
    }
    if (n >= 6) {
      const puls = 0.5 + 0.5 * Math.sin(t * 1.6);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
      const a = (n >= 9 ? 0.5 : n >= 8 ? 0.4 : 0.3) + puls * 0.08;
      g.addColorStop(0, `rgba(255,222,140,${a})`); g.addColorStop(0.55, `rgba(255,214,120,${a * 0.45})`); g.addColorStop(1, 'rgba(255,214,120,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    // jiskry (od 7. podoby, s každou další přibývají)
    if (n >= 7) {
      const kolik = Math.min(jiskry.length, 5 + (n - 7) * 3);
      jiskry.slice(0, kolik).forEach((j) => {
        const o = klid ? 0.8 : Math.max(0, Math.sin(t * j.v + j.f));
        if (o < 0.05) return;
        c.fillStyle = `rgba(255,236,170,${0.95 * o})`;
        hvezda(j.x * w, j.y * h, (5 + j.s * 7) * (0.6 + o * 0.5) * Math.min(1.4, w / 260), t * 0.5);
      });
    }
    // ohňostroj: u poslední podoby sám od sebe, jinak při oslavě
    if (n >= 10 && !klid && t > dalsiOhen) { dalsiOhen = t + 1.3 + rnd() * 1.2; ohnostroj((0.15 + rnd() * 0.7) * w, (0.08 + rnd() * 0.3) * h, 22, Math.min(1.6, w / 300)); }
    castice = castice.filter((p) => p.zivot < p.delka);
    for (const p of castice) {
      const q = p.zivot / p.delka;
      c.globalAlpha = 1 - q;
      c.fillStyle = p.barva;
      c.beginPath(); c.arc(p.x, p.y, p.r * (1 - q * 0.5), 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ---------- pohyb ----------
  const st = { akce: null as Akce | null, od: 0, delka: 1, px: 0, py: 0, natoceni: volby.natoceni ?? 0 };
  let cas = 0, posledni = performance.now(), novyObrazek: string | null = null;
  const akce = (a: Akce) => {
    st.akce = a; st.od = cas; st.delka = DELKY[a];
    if (a === 'radost') ohnostroj(w * 0.5, h * 0.3, 24, Math.min(1.4, w / 320));
    if (a === 'levelup') { ohnostroj(w * 0.3, h * 0.25, 28, Math.min(1.6, w / 300)); ohnostroj(w * 0.7, h * 0.2, 28, Math.min(1.6, w / 300)); }
  };
  function poza(t: number) {
    const a = st.akce, ta = a ? omez((t - st.od) / st.delka, 0, 1) : 0;
    if (a && ta >= 1) st.akce = null;
    const dech = klid ? 0 : Math.sin(t * 2.3);
    let sx = 1 - dech * 0.006, sy = 1 + dech * 0.012, rz = (klid ? 0 : Math.sin(t * 0.9) * 0.8) + st.px * 3, ry = st.px * 10 + st.natoceni * 20, ty = 0, sytost = 1;
    if (a === 'mavani') {
      rz += Math.sin(ta * Math.PI * 6) * 4 * hrb(ta, 0.1, 0.3);
      ty -= Math.sin(ta * Math.PI) * 3;
    } else if (a === 'radost') {
      // dva poskoky s přikrčením
      const f = (ta * 2) % 1, s = Math.sin(f * Math.PI);
      ty -= s * 12; sy *= 1 + s * 0.05 - (f < 0.15 ? (0.15 - f) * 0.6 : 0); sx *= 1 - s * 0.03;
    } else if (a === 'levelup') {
      // výskok a otočka, uprostřed otočky se vymění obrázek za novou podobu
      ry += plynule(omez(ta / 0.8, 0, 1)) * 360;
      ty -= Math.sin(omez(ta / 0.8, 0, 1) * Math.PI) * 16;
      if (novyObrazek && ta > 0.25) { obr.src = novyObrazek; novyObrazek = null; }
    } else if (a === 'smutek') {
      const w2 = hrb(ta, 0.2, 0.3);
      sy *= 1 - 0.05 * w2; sx *= 1 + 0.02 * w2; rz -= 4 * w2; sytost = 1 - 0.35 * w2;
    } else if (a === 'kyvnuti') {
      sy *= 1 - Math.sin(ta * Math.PI * 2) * 0.025 * hrb(ta, 0.2, 0.3);
    }
    obr.style.transform = `perspective(900px) translateY(${ty.toFixed(2)}%) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    obr.style.filter = sytost < 1 ? `saturate(${sytost.toFixed(2)})` : '';
  }

  let viditelny = true, bezi = false, raf = 0, zniceno = false;
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; spust(); }, { rootMargin: '60px' });
  io.observe(el);
  const naSkryti = () => spust();
  document.addEventListener('visibilitychange', naSkryti);
  function krok() {
    if (!bezi) return;
    if (!el.isConnected) { api.znic(); return; }
    const ted = performance.now(), dt = Math.min(0.05, (ted - posledni) / 1000);
    posledni = ted; cas += dt;
    for (const p of castice) { p.zivot += dt; p.x += p.vx * w * dt; p.y += p.vy * w * dt; p.vy += 0.25 * dt; p.vx *= 0.985; p.vy *= 0.985; }
    poza(cas);
    kresli(cas);
    raf = requestAnimationFrame(krok);
  }
  function spust() {
    const ma = viditelny && document.visibilityState === 'visible' && !zniceno;
    if (ma && !bezi) { bezi = true; posledni = performance.now(); raf = requestAnimationFrame(krok); }
    else if (!ma && bezi) { bezi = false; cancelAnimationFrame(raf); }
  }
  poza(0); kresli(0);
  spust();

  const naPohyb = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    st.px = omez((e.clientX - (b.left + b.width / 2)) / Math.max(300, innerWidth / 2), -1, 1);
    st.py = omez((e.clientY - (b.top + b.height / 2)) / Math.max(300, innerHeight / 2), -1, 1);
  };
  const naOdchod = () => { st.px = 0; st.py = 0; };
  if (volby.interaktivni !== false && !klid && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', naPohyb, { passive: true });
    document.documentElement.addEventListener('pointerleave', naOdchod);
  }
  let klik = 0;
  const naKlik = () => { if (st.akce) return; akce(klik++ % 3 === 2 ? 'radost' : 'mavani'); };
  if (volby.interaktivni !== false) { el.addEventListener('click', naKlik); el.style.cursor = 'pointer'; }
  if (volby.uvitani && !klid) setTimeout(() => akce('mavani'), 500);

  const api: Maskot = {
    akce: (a) => { if (!klid) akce(a); },
    uroven: (u, sOslavou) => {
      const nova = podoba(u);
      if (nova === n) return;
      const src = obrazekMaskota(u, pohled);
      if (sOslavou && nova > n && !klid) { new Image().src = src; novyObrazek = src; n = nova; akce('levelup'); }
      else { n = nova; obr.src = src; if (klid) kresli(0); }
    },
    znic: () => {
      if (zniceno) return;
      zniceno = true;
      bezi = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', naSkryti);
      removeEventListener('pointermove', naPohyb);
      document.documentElement.removeEventListener('pointerleave', naOdchod);
      el.removeEventListener('click', naKlik);
      obr.style.transform = ''; obr.style.filter = '';
      cv.remove();
    },
  };
  return api;
}
