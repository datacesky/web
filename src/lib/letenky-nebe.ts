// Letem světem: mapa postupu. Letadlo stoupá za body klikatou cestou od pražských střech až k Měsíci (600 bodů),
// vlajky na cestě ukazují, kam hráč ten den doletěl. Kreslí se do SVG podle velikosti místa, kam se vejde.
// Plochá kresba bez obrysů, stejná jako plakáty měst (src/lib/plakaty-mest.ts). Je to obrázek, v tmavém režimu se nemění.
import { ZEME } from '../data/letenky-zeme';
import { MAXIMUM, PASMA, type Let } from './letenky-body';

const N = '#1B2A4A', N2 = '#2E416B', K = '#F6EFE0', K2 = '#DCCFB4', O = '#F08829', BILA = '#FFFFFF';
const F = 'font-family="\'Archivo Variable\',Archivo,system-ui,sans-serif"';
const NEBE = ['#C4DEEC', '#94C0DD', '#5F96C2', '#34588C', N];
const x1 = (n: number) => n.toFixed(1);
const kruh = (x: number, y: number, r: number, f: string, o = 1) => `<circle cx="${x1(x)}" cy="${x1(y)}" r="${x1(r)}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const cesta = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
// Okraj vrstvy ovzduší: mírný oblouk přes celou šířku
const vrstva = (w: number, h: number, y: number, f: string) => cesta(`M0 ${x1(y + 7)}Q${x1(w / 2)} ${x1(y - 9)} ${w} ${x1(y + 7)}V${h}H0Z`, f);
const mrak = (x: number, y: number, s: number, o = 1) => `<g transform="translate(${x1(x)} ${x1(y)}) scale(${s.toFixed(3)})"${o < 1 ? ` opacity="${o}"` : ''}><path d="M20 66c-9 0-15-6-15-14 0-9 7-15 16-14 0-12 8-20 19-20 6 0 11 2 15 7C59 12 69 5 82 5c14 0 24 9 27 21 4-1 8-1 12 0 14 2 23 11 23 22 0 11-8 18-20 18z" fill="${BILA}"/><path d="M20 66c-9 0-15-6-15-14 0-2 0-4 1-6 6 7 20 8 32 5 10 7 28 8 41 1 14 7 40 6 62-9 2 4 3 7 3 11 0 7-8 12-20 12z" fill="#DCEDF6"/></g>`;
// Domek se štítem, y = pata
const dum = (x: number, y: number, v: number, zed: string, strecha: string) => `<rect x="${x1(x)}" y="${x1(y - v * 0.62)}" width="${x1(v)}" height="${x1(v * 0.62)}" fill="${zed}"/>${cesta(`M${x1(x - v * 0.08)} ${x1(y - v * 0.6)}L${x1(x + v / 2)} ${x1(y - v * 1.14)}L${x1(x + v * 1.08)} ${x1(y - v * 0.6)}Z`, strecha)}${[0.2, 0.6].map((q) => `<rect x="${x1(x + v * q)}" y="${x1(y - v * 0.42)}" width="${x1(v * 0.18)}" height="${x1(v * 0.22)}" fill="${N}"/>`).join('')}`;
const strom = (x: number, y: number, r: number) => `<rect x="${x1(x - r * 0.12)}" y="${x1(y - r)}" width="${x1(r * 0.24)}" height="${x1(r)}" fill="#4A3B36"/>${kruh(x, y - r * 1.5, r, '#3F6B4C')}`;
// Hradčany na obzoru, y = pata, v = šířka
const hrad = (x: number, y: number, v: number, f: string) => { const p = (a: number, b: number) => `${x1(x + a * v)} ${x1(y - b * v)}`; return cesta(`M${p(0, 0)}L${p(0, 0.13)}L${p(0.34, 0.13)}L${p(0.36, 0.34)}L${p(0.39, 0.5)}L${p(0.42, 0.34)}L${p(0.44, 0.34)}L${p(0.47, 0.5)}L${p(0.5, 0.34)}L${p(0.52, 0.27)}L${p(0.58, 0.27)}L${p(0.58, 0.4)}L${p(0.61, 0.44)}L${p(0.625, 0.56)}L${p(0.64, 0.44)}L${p(0.67, 0.4)}L${p(0.67, 0.24)}L${p(0.76, 0.24)}L${p(0.79, 0.13)}L${p(1, 0.13)}L${p(1, 0)}Z`, f); };

let platno: CanvasRenderingContext2D | null = null;
const sirkaTextu = (s: string, px: number) => { platno ??= document.createElement('canvas').getContext('2d'); if (!platno) return s.length * px * 0.55; platno.font = `700 ${px}px 'Archivo Variable', Archivo, system-ui, sans-serif`; return platno.measureText(s).width; };

export type StavNebe = { lety: Let[]; vlajka: (a2: string) => string; letadlo: string };
export type Nebe = ReturnType<typeof nebe>;

export function nebe(el: HTMLElement) {
  let w = 0, h = 0, stav: StavNebe | null = null, body = 0, animId = 0;
  const okraj = () => ({ dole: h - Math.max(34, h * 0.09), nahore: Math.max(46, h * 0.12) });
  const bod = (t: number): [number, number] => {
    const { dole, nahore } = okraj(), a = w * 0.27 * Math.min(1, 0.35 + t * 3) * (t > 0.9 ? 1 - (t - 0.9) * 5 : 1);
    return [w / 2 - Math.sin(t * Math.PI * 3.6) * a, dole - t * (dole - nahore)];
  };
  const usek = (od: number, na: number) => { const n = Math.max(2, Math.round((na - od) * 170)); let d = ''; for (let i = 0; i <= n; i++) { const [x, y] = bod(od + ((na - od) * i) / n); d += `${i ? 'L' : 'M'}${x1(x)} ${x1(y)}`; } return d; };

  function kresli() {
    if (!stav || w < 40 || h < 60) return;
    const { dole, nahore } = okraj(), y = (b: number) => bod(b / MAXIMUM)[1], velke = h > 330;
    let s = `<rect width="${w}" height="${h}" fill="${NEBE[4]}"/>`;
    // vesmír: Měsíc v cíli s kruhy světla, hvězdy, planeta
    const y5 = y(PASMA[4][0]), [mx, my] = bod(1), rm = Math.min(30, h * 0.062, w * 0.12), mesY = my - rm * 0.4;
    s += kruh(mx, mesY, rm * 3.1, '#22345A') + kruh(mx, mesY, rm * 2, '#2B4070');
    for (const [a, b, r] of [[0.07, 0.1, 1.7], [0.86, 0.2, 2.1], [0.27, 0.62, 1.4], [0.76, 0.66, 1.5], [0.94, 0.72, 1.7], [0.42, 0.78, 1.5], [0.34, 0.2, 1.3], [0.68, 0.1, 1.2], [0.06, 0.74, 1.4]]) s += kruh(w * a, y5 * b, r, '#FBE7BE');
    if (velke) { const rp = Math.min(13, w * 0.045), px = w * 0.17, py = y5 * 0.36; s += `${kruh(px, py, rp, O)}<ellipse cx="${x1(px)}" cy="${x1(py)}" rx="${x1(rp * 1.8)}" ry="${x1(rp * 0.5)}" fill="none" stroke="#FBD79F" stroke-width="2.2" transform="rotate(-18 ${x1(px)} ${x1(py)})"/>`; }
    s += kruh(mx, mesY, rm, K) + [[-0.4, -0.35, 0.2], [0.38, -0.1, 0.26], [-0.2, 0.52, 0.15]].map(([a, b, r]) => kruh(mx + rm * a, mesY + rm * b, rm * r, K2)).join('');
    // vrstvy ovzduší
    for (let i = 3; i >= 0; i--) s += vrstva(w, h, y(PASMA[i + 1][0]), NEBE[i]);
    const y4 = (y(PASMA[3][0]) + y5) / 2, y3 = (y(PASMA[2][0]) + y(PASMA[3][0])) / 2, y2 = (y(PASMA[1][0]) + y(PASMA[2][0])) / 2;
    const strana = (yy: number) => (bod((dole - yy) / (dole - nahore))[0] > w / 2 ? 0 : 1); // 0 = volno vlevo
    // nad oblaky: slunce za okrajem
    const sx = strana(y3) ? w : 0, pas = y(PASMA[2][0]) - y(PASMA[3][0]), rs = Math.min(30, w * 0.1, pas * 0.24), sy = y3 - pas * 0.12;
    s += kruh(sx, sy, rs * 2, '#79AACF') + kruh(sx, sy, rs * 1.45, '#F6CE74', 0.55) + kruh(sx, sy, rs, '#F5B83D');
    // stratosféra: balon
    if (velke && y(PASMA[3][0]) - y5 > 78) {
      const bx = strana(y4) ? w * 0.9 : w * 0.1, by = y4 - (y4 - y5) * 0.5, r = Math.min(13, w * 0.048);
      s += `<path d="M${x1(bx - r * 0.55)} ${x1(by + r * 0.4)}L${x1(bx - r * 0.28)} ${x1(by + r * 1.7)}M${x1(bx + r * 0.55)} ${x1(by + r * 0.4)}L${x1(bx + r * 0.28)} ${x1(by + r * 1.7)}" stroke="${K}" stroke-width="1.2"/>${kruh(bx, by - r * 0.4, r, O)}<ellipse cx="${x1(bx)}" cy="${x1(by - r * 0.4)}" rx="${x1(r * 0.42)}" ry="${x1(r)}" fill="${K}"/><rect x="${x1(bx - r * 0.35)}" y="${x1(by + r * 1.65)}" width="${x1(r * 0.7)}" height="${x1(r * 0.55)}" fill="${N}"/>`;
    }
    const sm = Math.min(0.5, w / 560);
    s += mrak(w * 0.02, y2 - 34 * sm, sm) + (velke ? mrak(w * 0.95 - 129 * sm, y2 - 78 * sm, sm * 0.86) + mrak(w * 0.34, y2 + 74 * sm, sm * 0.7, 0.9) + mrak(w * 0.42, y2 - 100 * sm, sm * 0.55, 0.9) : '');
    // země: Hradčany na obzoru, svahy, domky, stromy a dráha
    const z = h - (h - dole) * 0.72, v = Math.min(24, w * 0.085, h * 0.055);
    if (velke) s += hrad(w * 0.02, z - v * 0.2, Math.min(w * 0.3, 180), '#8FB6D2');
    s += cesta(`M0 ${x1(z)}Q${x1(w * 0.2)} ${x1(z - v * 1.3)} ${x1(w * 0.46)} ${x1(z)}T${w} ${x1(z - v * 0.3)}V${h}H0Z`, '#7FA57C') + cesta(`M0 ${x1(z + v * 0.7)}Q${x1(w * 0.3)} ${x1(z - v * 0.1)} ${x1(w * 0.6)} ${x1(z + v * 0.55)}T${w} ${x1(z + v * 0.35)}V${h}H0Z`, '#5B7A5A');
    s += strom(w * 0.32, z + 8, v * 0.3) + strom(w * 0.73, z + 7, v * 0.32) + strom(w * 0.94, z + 7, v * 0.36) + dum(w * 0.09, z + 6, v, K, '#C4502E') + dum(w * 0.09 + v * 1.3, z + 9, v * 0.8, K2, '#D9673A') + dum(w * 0.8, z + 8, v * 0.95, K, '#D9673A');
    s += cesta(`M${x1(w / 2 - v * 1.4)} ${x1(dole + v * 0.75)}h${x1(v * 2.8)}L${x1(w / 2 + v * 2.4)} ${h}H${x1(w / 2 - v * 2.4)}Z`, N2) + `<path d="M${x1(w / 2)} ${x1(dole + v * 0.95)}V${h}" stroke="${K}" stroke-width="2" stroke-dasharray="5 5"/>`;
    // cesta: zbytek tečkovaně, doletěná část oranžově se světlým okrajem (jako trasa na glóbu)
    s += `<path d="${usek(0, 1)}" fill="none" stroke="${BILA}" stroke-width="3.4" stroke-dasharray="0.1 9" stroke-linecap="round"/><path data-hotovo-obrys fill="none" stroke="${BILA}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path data-hotovo fill="none" stroke="${O}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // názvy pásem na volné straně cesty, dosažené v bílé pilulce
    const ted = PASMA.filter(([b]) => body >= b).length - 1, vel = Math.min(15, Math.max(13, w * 0.045));
    PASMA.slice(0, 5).forEach(([b, n], i) => {
      const yy = y(b) - (y(b) - y(PASMA[i + 1][0])) * [0.34, 0.24, 0.2, 0.2, 0.22][i], vlevo = !strana(yy), sir = sirkaTextu(n, vel), x = vlevo ? 16 : w - 16;
      if (i === ted) s += `<rect x="${x1(vlevo ? x - 9 : x - sir - 9)}" y="${x1(yy - vel * 1.18)}" width="${x1(sir + 18)}" height="${x1(vel * 1.7)}" rx="${x1(vel * 0.85)}" fill="${BILA}"/>`;
      s += `<text ${F} font-weight="700" font-size="${x1(vel)}" text-anchor="${vlevo ? 'start' : 'end'}" x="${x}" y="${x1(yy)}" fill="${i === ted || i < 2 ? N : BILA}">${n}</text>`;
    });
    // vlajky dosavadních letů
    let suma = 0, px0 = 0, py0 = -99;
    stav.lety.forEach((l, i) => {
      suma += l.body;
      if (!l.ok) return;
      const [x, yy] = bod(suma / MAXIMUM), sm2 = (x > w / 2 ? 1 : -1) * (Math.abs(yy - py0) < 23 && px0 === (x > w / 2 ? 1 : -1) ? -1 : 1), kr = x + sm2 * 29; px0 = sm2; py0 = yy;
      s += `<g><path d="M${x1(x)} ${x1(yy)}H${x1(kr)}" stroke="${BILA}" stroke-width="2"/><rect x="${x1(kr - 15)}" y="${x1(yy - 11.5)}" width="30" height="23" fill="${BILA}"/><image href="${stav!.vlajka(ZEME[l.a3][0])}" x="${x1(kr - 13)}" y="${x1(yy - 9.5)}" width="26" height="19" preserveAspectRatio="xMidYMid slice"/>${kruh(x, yy, 9.5, BILA)}${kruh(x, yy, 8, N)}<text x="${x1(x)}" y="${x1(yy + 4.1)}" ${F} font-weight="800" font-size="12" text-anchor="middle" fill="${BILA}">${i + 1}</text></g>`;
    });
    const lw = Math.min(84, w * 0.3, h * 0.19);
    s += `<image data-letadlo href="${stav.letadlo}" width="${lw}" height="${lw * 0.784}"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Postup: ${Math.round(body)} z ${MAXIMUM} bodů, ${PASMA[ted][1].toLowerCase()}">${s}</svg>`;
    umisti(body);
  }
  function umisti(b: number) {
    const t = Math.min(1, b / MAXIMUM), l = el.querySelector<SVGImageElement>('[data-letadlo]');
    if (!l) return;
    const d = t > 0.002 ? usek(0, t) : '';
    el.querySelector('[data-hotovo]')!.setAttribute('d', d); el.querySelector('[data-hotovo-obrys]')!.setAttribute('d', d);
    const [x, y] = bod(t), [x2] = bod(Math.min(1, t + 0.012)), lw = Number(l.getAttribute('width')), smer = x2 >= x - 0.05 ? 1 : -1;
    l.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - lw * 0.42).toFixed(1)}) rotate(${-9 * smer}) scale(${smer} 1) translate(${-lw / 2} ${-lw * 0.39})`);
  }
  new ResizeObserver(() => { const nw = Math.floor(el.clientWidth), nh = Math.floor(el.clientHeight); if (nw === w && nh === h) return; w = nw; h = nh; kresli(); }).observe(el);
  return {
    /** Překreslí mapu a letadlo přesune (plynule, pokud ms > 0) na daný počet bodů */
    ukaz(s: StavNebe, cil: number, ms = 0) {
      cancelAnimationFrame(animId);
      const od = body; stav = s;
      if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { body = cil; kresli(); return; }
      kresli();
      const t0 = performance.now();
      const krok = () => { const u = Math.min(1, (performance.now() - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; body = od + (cil - od) * e; if (u < 1) { umisti(body); animId = requestAnimationFrame(krok); } else { body = cil; kresli(); } };
      krok();
    },
    od(b: number) { body = b; },
  };
}
