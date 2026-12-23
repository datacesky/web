// Letem světem: kreslená mapa postupu. Letadlo stoupá za body klikatou cestou od střech až k Měsíci (600 bodů),
// vlajky na cestě ukazují, kam hráč ten den doletěl. Kreslí se do SVG podle velikosti místa, kam se vejde.
import { ZEME } from '../data/letenky-zeme';
import { MAXIMUM, PASMA, type Let } from './letenky-body';

const INK = '#231C17', F = "font-family=\"'Grandstander Variable',Grandstander,sans-serif\"";
const BARVY = ['#D3EBF3', '#ABD7EB', '#7FBBDD', '#466F9E', '#1B2A4A'];
const vlna = (w: number, y: number, a: number, f: number) => { let d = `M-4 ${y.toFixed(1)}`; for (let x = 0; x <= w + 12; x += 12) d += `L${x} ${(y + Math.sin(x / 26 + f) * a + Math.sin(x / 11 + f * 2) * a * 0.35).toFixed(1)}`; return d; };
const mrak = (x: number, y: number, s: number) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})"><path d="M20 66c-9 0-15-6-15-14 0-9 7-15 16-14 0-12 8-20 19-20 6 0 11 2 15 7C59 12 69 5 82 5c14 0 24 9 27 21 4-1 8-1 12 0 14 2 23 11 23 22 0 11-8 19-20 19z" fill="#FFFDF6" stroke="${INK}" stroke-width="${(2.2 / s).toFixed(1)}" stroke-linejoin="round"/></g>`;
const dum = (x: number, y: number, v: number) => `<path d="M${x} ${y}v${-v * 0.62}l${v * 0.46} ${-v * 0.5}l${v * 0.5} ${v * 0.48}v${v * 0.64}z" fill="#FBF1DA" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${x - 2} ${y - v * 0.6}l${v * 0.48} ${-v * 0.54}l${v * 0.54} ${v * 0.52}z" fill="#D9473A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
const strom = (x: number, y: number, r: number) => `<path d="M${x} ${y}v${-r}" stroke="${INK}" stroke-width="2.2"/><circle cx="${x}" cy="${y - r * 1.5}" r="${r}" fill="#7FA650" stroke="${INK}" stroke-width="1.8"/>`;
const hvezda = (x: number, y: number, r: number) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72}l${r * 0.72} ${r * 0.28}l${-r * 0.72} ${r * 0.28}l${-r * 0.28} ${r * 0.72}l${-r * 0.28} ${-r * 0.72}l${-r * 0.72} ${-r * 0.28}l${r * 0.72} ${-r * 0.28}z" fill="#FFE9A8"/>`;

export type StavNebe = { lety: Let[]; vlajka: (a2: string) => string; letadlo: string };
export type Nebe = ReturnType<typeof nebe>;

export function nebe(el: HTMLElement) {
  let w = 0, h = 0, stav: StavNebe | null = null, body = 0, animId = 0;
  const okraj = () => ({ dole: h - Math.max(34, h * 0.09), nahore: Math.max(46, h * 0.12) });
  const bod = (t: number): [number, number] => {
    const { dole, nahore } = okraj(), a = w * 0.27 * Math.min(1, 0.35 + t * 3) * (t > 0.9 ? 1 - (t - 0.9) * 5 : 1);
    return [w / 2 - Math.sin(t * Math.PI * 3.6) * a, dole - t * (dole - nahore)];
  };
  const usek = (od: number, na: number) => { const n = Math.max(2, Math.round((na - od) * 170)); let d = ''; for (let i = 0; i <= n; i++) { const t = od + ((na - od) * i) / n, [x, y] = bod(t); d += `${i ? 'L' : 'M'}${(x + Math.sin(t * 90) * 0.9).toFixed(1)} ${(y + Math.cos(t * 70) * 0.7).toFixed(1)}`; } return d; };

  function kresli() {
    if (!stav || w < 40 || h < 60) return;
    const { dole, nahore } = okraj(), y = (b: number) => bod(b / MAXIMUM)[1], velke = h > 330;
    let s = `<defs><pattern id="lt-ns" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M4 14l18-10M30 26l24-14M8 44l26-15M40 52l20-12M12 62l12-7M46 8l12-7M52 36l9-5" stroke="#fff" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/></pattern><clipPath id="lt-nc"><path d="M9 4Q${w / 2} 1 ${w - 8} 5Q${w - 3} 6 ${w - 4} 14L${w - 3} ${h - 12}Q${w - 5} ${h - 3} ${w - 14} ${h - 4}L12 ${h - 3}Q3 ${h - 4} 4 ${h - 13}L3 12Q3 5 9 4Z"/></clipPath></defs><g clip-path="url(#lt-nc)">`;
    s += `<rect width="${w}" height="${h}" fill="${BARVY[4]}"/>`;
    for (let i = 3; i >= 0; i--) s += `<path d="${vlna(w, y(PASMA[i + 1][0]), 4, i * 1.7)}V${h}H-4Z" fill="${BARVY[i]}"/>`;
    s += `<rect width="${w}" height="${h}" fill="url(#lt-ns)"/>`;
    // vesmír: hvězdy, planeta, Měsíc v cíli
    const y5 = y(PASMA[4][0]);
    for (const [a, b, r] of [[0.07, 0.1, 5], [0.86, 0.2, 6], [0.27, 0.62, 4], [0.72, 0.62, 4], [0.92, 0.72, 5], [0.42, 0.5, 4.5], [0.34, 0.24, 3.5], [0.62, 0.32, 3]]) s += hvezda(w * a, y5 * b, r);
    const rp = Math.min(13, w * 0.045), px = w * 0.17, py = y5 * 0.36;
    if (velke) s += `<circle cx="${px}" cy="${py}" r="${rp}" fill="#F0A04B" stroke="${INK}" stroke-width="2"/><ellipse cx="${px}" cy="${py}" rx="${rp * 1.8}" ry="${rp * 0.5}" fill="none" stroke="#FFE9A8" stroke-width="2.6" transform="rotate(-18 ${px} ${py})"/>`;
    const [mx, my] = bod(1), rm = Math.min(30, h * 0.062, w * 0.12);
    s += `<circle cx="${mx}" cy="${my - rm * 0.4}" r="${rm}" fill="#F6EFD9" stroke="${INK}" stroke-width="2.6"/><g fill="#D9CDAE"><circle cx="${mx - rm * 0.4}" cy="${my - rm * 0.75}" r="${rm * 0.2}"/><circle cx="${mx + rm * 0.38}" cy="${my - rm * 0.5}" r="${rm * 0.26}"/><circle cx="${mx - rm * 0.2}" cy="${my + rm * 0.12}" r="${rm * 0.15}"/></g>`;
    // stratosféra: balon, nad oblaky: slunce
    const y4 = (y(PASMA[3][0]) + y5) / 2, y3 = (y(PASMA[2][0]) + y(PASMA[3][0])) / 2, y2 = (y(PASMA[1][0]) + y(PASMA[2][0])) / 2;
    const strana = (yy: number) => (bod((dole - yy) / (dole - nahore))[0] > w / 2 ? 0 : 1); // 0 = volno vlevo
    if (velke && y(PASMA[3][0]) - y5 > 78) {
      const bx = strana(y4) ? w * 0.9 : w * 0.1, by = y4 - (y4 - y5) * 0.5, r = Math.min(12, w * 0.045);
      s += `<g stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"><path d="M${bx - r * 0.5} ${by + r * 0.3}l${r * 0.25} ${r * 1.5}h${r * 0.5}l${r * 0.25} ${-r * 1.5}" fill="none"/><circle cx="${bx}" cy="${by - r * 0.4}" r="${r}" fill="#D9473A"/><path d="M${bx - r * 0.35} ${by + r * 1.75}h${r * 0.7}v${r * 0.55}h${-r * 0.7}z" fill="#E9B95A"/></g>`;
    }
    const sx = strana(y3) ? w - 2 : 2, rs = Math.min(26, w * 0.095);
    let paprsky = ''; for (let i = 0; i < 14; i++) { const u = (i / 14) * Math.PI * 2; paprsky += `M${(sx + Math.cos(u) * rs * 1.25).toFixed(1)} ${(y3 + Math.sin(u) * rs * 1.25).toFixed(1)}L${(sx + Math.cos(u) * rs * 1.6).toFixed(1)} ${(y3 + Math.sin(u) * rs * 1.6).toFixed(1)}`; }
    s += `<circle cx="${sx}" cy="${y3}" r="${rs}" fill="#FFC93C" stroke="${INK}" stroke-width="2.3"/><path d="${paprsky}" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`;
    const sm = Math.min(0.5, w / 560);
    s += mrak(w * 0.02, y2 - 34 * sm, sm) + (velke ? mrak(w * 0.95 - 129 * sm, y2 - 78 * sm, sm * 0.86) + mrak(w * 0.34, y2 + 74 * sm, sm * 0.7) + mrak(w * 0.42, y2 - 100 * sm, sm * 0.55) : '');
    // země: kopce, domy, stromy
    const z = h - (h - dole) * 0.72, v = Math.min(24, w * 0.085, h * 0.055);
    s += `<path d="M-4 ${z + 2}Q${w * 0.2} ${z - v * 1.3} ${w * 0.46} ${z + 1}T${w + 6} ${z - v * 0.3}V${h + 4}H-4Z" fill="#A8C66C" stroke="${INK}" stroke-width="2.3"/><path d="M-4 ${z + 2}Q${w * 0.2} ${z - v * 1.3} ${w * 0.46} ${z + 1}T${w + 6} ${z - v * 0.3}V${h + 4}H-4Z" fill="url(#lt-ns)"/>`;
    s += dum(w * 0.09, z + 4, v) + dum(w * 0.09 + v * 1.35, z + 9, v * 0.8) + dum(w * 0.8, z + 7, v * 0.95) + strom(w * 0.73, z + 9, v * 0.32) + strom(w * 0.94, z + 8, v * 0.36) + strom(w * 0.32, z + 10, v * 0.3);
    s += `<path d="M${w / 2 - v * 1.5} ${dole + v * 0.75}h${v * 3}l${v * 0.5} ${v * 0.8}h${-v * 4}z" fill="#8A8578" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M${w / 2 - v * 1.1} ${dole + v * 1.16}h${v * 2.2}" stroke="#FFFDF6" stroke-width="2" stroke-dasharray="6 5"/>`;
    // názvy pásem na volné straně cesty
    const ted = PASMA.filter(([b]) => body >= b).length - 1, vel = Math.min(17, Math.max(13, w * 0.056));
    PASMA.slice(0, 5).forEach(([b, n], i) => {
      const yy = y(b) - (y(b) - y(PASMA[i + 1][0])) * [0.34, 0.24, 0.2, 0.2, 0.22][i], vlevo = !strana(yy), tm = i >= 3;
      s += `<g ${F} font-weight="800" font-size="${vel}" text-anchor="${vlevo ? 'start' : 'end'}" stroke-linejoin="round" paint-order="stroke" stroke-width="4" stroke="${i === ted ? '#FFC93C' : tm ? BARVY[i] : BARVY[i]}" fill="${i === ted || !tm ? INK : '#FFFDF6'}"><text x="${vlevo ? 13 : w - 13}" y="${yy.toFixed(1)}">${n}</text></g>`;
    });
    // cesta
    s += `<path d="${usek(0, 1)}" fill="none" stroke="${INK}" stroke-width="5.6" stroke-dasharray="1 9" stroke-linecap="round"/><path d="${usek(0, 1)}" fill="none" stroke="#FFFDF6" stroke-width="2.6" stroke-dasharray="1 9" stroke-linecap="round"/><path data-hotovo-obrys fill="none" stroke="${INK}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path data-hotovo fill="none" stroke="#F28A1E" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    // vlajky dosavadních letů
    let suma = 0, px0 = 0, py0 = -99;
    stav.lety.forEach((l, i) => {
      suma += l.body;
      if (!l.ok) return;
      const [x, yy] = bod(suma / MAXIMUM), sm2 = (x > w / 2 ? 1 : -1) * (Math.abs(yy - py0) < 23 && px0 === (x > w / 2 ? 1 : -1) ? -1 : 1), vx = x + sm2 * 16, kr = vx + sm2 * 13; px0 = sm2; py0 = yy;
      s += `<g><path d="M${x} ${yy}L${vx} ${yy - 4}" stroke="${INK}" stroke-width="2"/><image href="${stav!.vlajka(ZEME[l.a3][0])}" x="${kr - 13}" y="${yy - 14}" width="26" height="19" preserveAspectRatio="xMidYMid slice"/><rect x="${kr - 13}" y="${yy - 14}" width="26" height="19" rx="4" fill="none" stroke="${INK}" stroke-width="2.2"/><circle cx="${x}" cy="${yy}" r="8.500" fill="#FFFDF6" stroke="${INK}" stroke-width="2"/><text x="${x}" y="${yy + 4.4}" ${F} font-weight="800" font-size="12" text-anchor="middle" fill="${INK}">${i + 1}</text></g>`;
    });
    const lw = Math.min(84, w * 0.3);
    s += `<image data-letadlo href="${stav.letadlo}" width="${lw}" height="${lw * 0.784}"/></g><path d="M9 4Q${w / 2} 1 ${w - 8} 5Q${w - 3} 6 ${w - 4} 14L${w - 3} ${h - 12}Q${w - 5} ${h - 3} ${w - 14} ${h - 4}L12 ${h - 3}Q3 ${h - 4} 4 ${h - 13}L3 12Q3 5 9 4Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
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
