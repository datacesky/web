// Hra Top 5 dne (/hry/top-5-dne/): každý den 5 otázek, u každé se vybírá z 5 možností.
// Otázky se skládají z dat (public/data/hra-top5.json) a z textů v src/data/top5-otazky.ts.
// Výběr je deterministický podle data v pražském čase, takže mají všichni stejnou hru a nic se nemusí ukládat na server.
// Body: správně 100, za rychlost až 100, za sérii správných odpovědí v řadě 25 až 100.
// Do celkového skóre všech her (src/lib/hry.ts) jde dvacetina bodů, razítka v Datovém pase jsou „objevy“ hry top5.
import { nactiProfil, zapis, uroven, cislo, sklonuj, zapniFullscreen, vypniFullscreen, jeFullscreen } from './hry';
import { dnes, doPulnoci, odpocet } from './vyzva';
import { IC } from './top5-ilustrace';
import { TEMATA, HLAVNI_MESTA, MESTA_ZNACEK, ZNACKY_MESTA, ZNACKY_FIRMY, FAKTA, type Format } from '../data/top5-otazky';

export const EPOCHA = '2026-11-26'; // hra č. 1
export const KOLA = 5;
export const CAS = 12; // sekund na otázku
export const DO_SKORE = 20; // do celkového skóre webu jde body / 20
const K_DNY = 'hra_top5_dny';
const K_ROZEHRANA = 'hra_top5_rozehrana';
const K_CELA = 'hra_top5_cela';

const denCislo = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
export const cisloHry = (d: string) => denCislo(d) - denCislo(EPOCHA) + 1;
const nacti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const uloz = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/** Výsledek dne: b = body ve hře, ok = správně u jednotlivých otázek, z = kolik šlo do celkového skóre */
export type VysledekDne = { b: number; ok: boolean[]; pts: number[]; z: number; raz?: string[] };
export const vysledkyTop5 = () => nacti<Record<string, VysledekDne>>(K_DNY, {});
export const vysledekTop5 = (d: string) => vysledkyTop5()[d] ?? null;
type Rozehrana = { datum: string; i: number; ans: (string | null)[]; pts: number[]; br: any[]; raz: string[] };
export const rozehranaTop5 = (d: string) => { const r = nacti<Rozehrana | null>(K_ROZEHRANA, null); return r && r.datum === d ? r : null; };
export function serieTop5() {
  const r = vysledkyTop5(); let n = 0, k = denCislo(dnes());
  if (!r[dnes()]) k--;
  while (r[new Date(k * 864e5).toISOString().slice(0, 10)]) { n++; k--; }
  return n;
}

/* ---------- náhodnost podle data ---------- */
function seminko(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
function mulberry(a: number) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const zamichej = <T,>(a0: T[], r: () => number) => { const a = a0.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const jeden = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];

/* ---------- formáty čísel ---------- */
const nf = new Intl.NumberFormat('cs-CZ');
const des = (v: number, d: number) => new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const NB = ' ';
const FORMATY: Record<Format, (v: number) => string> = {
  velke: (v) => (v >= 1e9 ? des(v / 1e9, 2) + NB + 'mld.' : v >= 1e6 ? des(v / 1e6, 1) + NB + 'mil.' : nf.format(v)),
  usd: (v) => nf.format(Math.round(v)) + NB + 'USD', let: (v) => des(v, 1) + NB + 'let', proc: (v) => des(v, 1) + NB + '%',
  eu: (v) => nf.format(Math.round(v)) + NB + '% EU', aut: (v) => nf.format(v) + NB + 'aut', tuny: (v) => nf.format(v) + NB + 't',
  kusy: (v) => nf.format(Math.round(v)), motorek: (v) => nf.format(v) + NB + 'motorek', des2: (v) => des(v, 2), dne: (v) => des(v, 1) + NB + 'dne',
  kc: (v) => nf.format(v) + NB + 'Kč',
};

/* ---------- kreslení ---------- */
let MAPA: any, OBRYSY: Record<string, string>;
const KRAJE_PORADI = ['Praha', 'Středočeský', 'Jihočeský', 'Plzeňský', 'Karlovarský', 'Ústecký', 'Liberecký', 'Královéhradecký', 'Pardubický', 'Vysočina', 'Jihomoravský', 'Olomoucký', 'Zlínský', 'Moravskoslezský'];
const krajeCesty = (hl?: string) => KRAJE_PORADI.map((k) => `<path class="${k === hl ? 'a' : ''}" d="${MAPA.kraje[k]}"/>`).join('');
const proj = (lat: number, lon: number) => [(lon * MAPA.proj.k - MAPA.proj.minx) * MAPA.proj.s, (-lat - MAPA.proj.miny) * MAPA.proj.s];
const mapka = (hl?: string, tecka?: [number, number, string]) => {
  let d = '';
  if (tecka) { const [x, y] = proj(tecka[0], tecka[1]); d = `<circle class="tecka" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="38"/>`; }
  return `<svg class="t5-cz" viewBox="-10 -10 ${MAPA.w + 20} ${MAPA.h + 20}" aria-hidden="true">${krajeCesty(hl)}${d}</svg>`;
};
const obrys = (id: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${OBRYSY[id]}"/></svg>`;
const vrstevnice = (w: number, h: number, st: [number, number][], n: number, krok: number, cls: string) => {
  let d = '';
  st.forEach(([cx, cy], ci) => { for (let i = 1; i <= n; i++) { const R = i * krok, p: string[] = []; for (let a = 0; a <= 36; a++) { const t = (a / 36) * Math.PI * 2, rr = R * (1 + 0.13 * Math.sin(3 * t + i * 0.7 + ci) + 0.06 * Math.cos(5 * t + i)); p.push((cx + rr * Math.cos(t)).toFixed(1) + ',' + (cy + rr * 0.72 * Math.sin(t)).toFixed(1)); } d += 'M' + p.join('L') + 'Z'; } });
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${d}"/></svg>`;
};
const KARTA_VRST = vrstevnice(500, 260, [[420, 40], [40, 240]], 10, 22, 't5-vrst');
const obrazek = (p: any) => p.t === 'ic'
  ? `<svg class="t5-il" viewBox="0 0 120 120" aria-hidden="true"><circle class="t5-zare" cx="60" cy="62" r="58"/><ellipse cx="60" cy="102" rx="36" ry="6" fill="#000" opacity=".22"/>${IC[p.k]}</svg>`
  : p.t === 'obrys'
    ? `<svg class="t5-il t5-il--siroka" viewBox="0 0 120 120" aria-hidden="true"><circle class="t5-zare" cx="60" cy="60" r="58"/><path class="t5-il__obrys" transform="translate(16 16) scale(.88)" d="${OBRYSY[p.id]}"/></svg>`
    : `<svg class="t5-il t5-il--siroka" viewBox="-40 -150 680 640" aria-hidden="true"><circle class="t5-zare" cx="300" cy="170" r="330"/><g class="t5-il__cz">${krajeCesty(p.hl)}</g></svg>`;
export const mini = (k: string) => `<svg viewBox="-6 -6 132 132" aria-hidden="true"><circle cx="60" cy="62" r="58" fill="url(#t5-zare)"/>${IC[k]}</svg>`;

/* ---------- data ---------- */
type Polozka = { id: string; n: string; kind: 'c' | 'k'; short?: string; reg?: string; [k: string]: any };
let STATY: Polozka[] = [], EU: Polozka[] = [], KRAJE: Polozka[] = [], MESTA: { n: string; v: number; k: string }[] = [], VSE: Record<string, Polozka> = {}, ROKY: Record<string, number> = {};
const EU_KODY = ['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE'];
export const pocetRazitek = () => STATY.length + KRAJE.length || 74;
const obrazekPolozky = (x: Polozka) => (x.kind === 'c' ? obrys(x.id) : mapka(x.short));

export const razitko = (it: Polozka, vypnute = false, rot = 0, styl = '') => {
  const jm = (it.kind === 'k' ? it.short! : it.n).toUpperCase(), fs = Math.min(9.5, 150 / jm.length);
  const uvnitr = it.kind === 'c' ? `<path class="obr" transform="translate(30 34) scale(.4)" d="${OBRYSY[it.id]}"/>` : `<g class="cz" transform="translate(24 40) scale(${(52 / MAPA.w).toFixed(4)})">${krajeCesty(it.short)}</g>`;
  return `<svg class="t5-raz ${vypnute ? 'vyp' : ''}" viewBox="0 0 100 100" style="${styl}transform:rotate(${rot}deg)" role="img" aria-label="Razítko ${it.n}"><circle class="r1" cx="50" cy="50" r="46"/><circle class="r2" cx="50" cy="50" r="40"/>${uvnitr}<text text-anchor="middle" style="font-size:${fs}px"><textPath href="#t5-oblouk" startOffset="50%">${jm}</textPath></text></svg>`;
};

/* ---------- otázky ---------- */
type Moznost = { id: string; label: string; img?: string; val?: string; bar?: number };
export type Otazka = { kind: 'radky' | 'dlazdice'; tag: string; q: string; sub: string; src: string; ic: string; pic: any; bars?: boolean; win: string; raz: string; exact?: string; opts: Moznost[] };
const zaokr = (x: number, d = 2) => { const p = Math.pow(10, Math.floor(Math.log10(Math.abs(x))) - d + 1); return Math.round(x / p) * p; };
function moznostiCisel(v: number, r: () => number) {
  for (let i = 0; i < 50; i++) {
    const pos = Math.floor(r() * 5), q = 1.35 + r() * 0.35, vals: number[] = [];
    for (let j = 0; j < 5; j++) vals.push(zaokr(v * Math.pow(q, j - pos)));
    if (new Set(vals).size === 5) return { vals, pos };
  }
  return { vals: [v / 4, v / 2, v, v * 2, v * 4].map((x) => zaokr(x)), pos: 2 };
}

function oNejvic(r: () => number, sady: string[]): Otazka {
  const tm = jeden(TEMATA.filter((x) => sady.includes(x.g)), r);
  const set = tm.g === 'W' ? STATY : tm.g === 'E' ? EU : KRAJE;
  const smer = tm.qmin && r() < 0.35 ? -1 : 1, f = FORMATY[tm.f];
  const pool = set.filter((x) => x[tm.k] != null);
  for (let n = 0; n < 500; n++) {
    let vyber: Polozka[];
    if (pool.length <= 14) vyber = zamichej(pool, r).slice(0, 5);
    else { const so = pool.slice().sort((a, b) => b[tm.k] - a[tm.k]), w = Math.min(12, so.length), s = Math.floor(r() * (so.length - w + 1)); vyber = zamichej(so.slice(s, s + w), r).slice(0, 5); }
    const v = vyber.map((x) => x[tm.k]).sort((a, b) => smer * (b - a));
    if (tm.abs ? Math.abs(v[0] - v[1]) < tm.abs : Math.max(v[0], v[1]) / Math.min(v[0], v[1]) < 1.03) continue;
    const mx = Math.max(...vyber.map((x) => x[tm.k])), vit = vyber.find((x) => x[tm.k] === v[0])!;
    return { kind: 'radky', tag: tm.tag, q: smer > 0 ? tm.q : tm.qmin!, sub: tm.sub, src: tm.src.replace('{rok}', String(ROKY[tm.k] ?? '')), ic: tm.ic, pic: { t: 'ic', k: tm.ic }, bars: true, win: vit.id, raz: vit.id,
      opts: vyber.map((x) => ({ id: x.id, label: x.n, img: obrazekPolozky(x), val: f(x[tm.k]), bar: (x[tm.k] / mx) * 100 })) };
  }
  return oKraj(r);
}
function oMesta(r: () => number): Otazka {
  const so = MESTA.slice(1);
  for (let n = 0; n < 200; n++) {
    const s = Math.floor(r() * (so.length - 14)), vyber = zamichej(so.slice(s, s + 14), r).slice(0, 5), v = vyber.map((x) => x.v).sort((a, b) => b - a);
    if (v[0] / v[1] < 1.04) continue;
    const vit = vyber.find((x) => x.v === v[0])!;
    return { kind: 'radky', tag: 'Česko · města', q: 'Které město má nejvíc obyvatel?', sub: 'Počet obyvatel k 1. 1. 2025', src: 'ČSÚ, k 1. 1. 2025', ic: 'city', pic: { t: 'ic', k: 'city' }, bars: true, win: vit.n, raz: 'K-' + vit.k,
      opts: vyber.map((x) => ({ id: x.n, label: x.n, img: mapka(x.k), val: nf.format(x.v), bar: (x.v / v[0]) * 100 })) };
  }
  return oKraj(r);
}
const podobne = (t: Polozka, r: () => number) => zamichej([t, ...zamichej(STATY.filter((x) => x.reg === t.reg && x.id !== t.id), r).slice(0, 4), ...zamichej(STATY.filter((x) => x.reg !== t.reg), r)].slice(0, 5), r);
function oObrysy(r: () => number): Otazka {
  const t = jeden(STATY, r);
  return { kind: 'dlazdice', tag: 'Obrázky', q: `Který z obrysů je ${t.n}?`, sub: 'Ťukni na správný tvar státu', src: 'Obrysy: Natural Earth', ic: 'shape', pic: { t: 'ic', k: 'shape' }, win: t.id, raz: t.id,
    opts: podobne(t, r).map((x) => ({ id: x.id, label: x.n, img: obrys(x.id) })) };
}
function oTvar(r: () => number): Otazka {
  const t = jeden(STATY, r);
  return { kind: 'radky', tag: 'Obrázky', q: 'Který stát má tenhle tvar?', sub: 'Obrys státu bez měřítka', src: 'Obrysy: Natural Earth', ic: 'shape', pic: { t: 'obrys', id: t.id }, win: t.id, raz: t.id,
    opts: podobne(t, r).map((x) => ({ id: x.id, label: x.n })) };
}
function oKrajMesta(r: () => number): Otazka {
  const m = jeden(MESTA.slice(1, 90), r), kr = VSE['K-' + m.k], dalsi = zamichej(KRAJE.filter((x) => x.short !== m.k), r).slice(0, 4);
  return { kind: 'dlazdice', tag: 'Česko · mapa', q: `Ve kterém kraji leží ${m.n}?`, sub: 'Ťukni na správnou mapu', src: 'ČSÚ', ic: 'pin', pic: { t: 'ic', k: 'pin' }, win: kr.id, raz: kr.id,
    opts: zamichej([kr, ...dalsi], r).map((x) => ({ id: x.id, label: x.short!, img: mapka(x.short) })) };
}
function oKraj(r: () => number): Otazka {
  const kr = jeden(KRAJE, r), opts = zamichej([kr, ...zamichej(KRAJE.filter((x) => x !== kr), r).slice(0, 4)], r);
  return { kind: 'radky', tag: 'Česko · mapa', q: 'Který kraj je vyznačený na mapě?', sub: 'Oranžově je jeden ze 14 krajů', src: '', ic: 'pin', pic: { t: 'kraj', hl: kr.short }, win: kr.id, raz: kr.id, opts: opts.map((x) => ({ id: x.id, label: x.n })) };
}
function oHlavni(r: () => number): Otazka {
  const id = jeden(Object.keys(HLAVNI_MESTA), r), st = VSE[id], [spravne, ...zaludne] = HLAVNI_MESTA[id];
  const jine = zamichej(Object.entries(HLAVNI_MESTA).filter(([k]) => k !== id).map(([, v]) => v[0]), r);
  const opts = zamichej([spravne, ...zamichej(zaludne, r).slice(0, 2), ...jine].filter((x, i, a) => a.indexOf(x) === i).slice(0, 5), r);
  return { kind: 'radky', tag: 'Hlavní města', q: `Hlavní město státu ${st.n}?`, sub: 'Pozor, největší město nemusí být hlavní', src: '', ic: 'city', pic: { t: 'obrys', id }, win: spravne, raz: id, opts: opts.map((x) => ({ id: x, label: x })) };
}
function oKolik(r: () => number): Otazka {
  const druh = jeden(['mesto', 'stat', 'fakt', 'fakt'], r);
  let q: string, v: number, u: string, src: string, pic: any, raz = '', sub = 'Vyber nejbližší číslo';
  if (druh === 'mesto') { const m = jeden(MESTA.filter((x) => x.v >= 20000 && x.n !== 'Praha'), r); q = `Kolik obyvatel má ${m.n}?`; v = m.v; u = 'obyvatel'; src = 'ČSÚ, k 1. 1. 2025'; pic = { t: 'ic', k: 'city' }; raz = 'K-' + m.k; }
  else if (druh === 'stat') { const s = jeden(STATY, r); q = `Kolik obyvatel má ${s.n}?`; v = s.obyv; u = 'obyvatel'; src = `Světová banka, ${ROKY.obyv}`; pic = { t: 'obrys', id: s.id }; raz = s.id; }
  else { const f = jeden(FAKTA, r); q = f.q; v = f.v; u = f.u; src = f.src; pic = { t: 'ic', k: f.ic }; if (f.sub) sub = f.sub + ' · vyber nejbližší číslo'; }
  const { vals, pos } = moznostiCisel(v, r);
  const fm = (x: number) => (x >= 1e6 ? des(x / 1e6, x >= 1e7 ? 0 : 1) + NB + 'mil.' : nf.format(x) + (u ? NB + u : ''));
  return { kind: 'radky', tag: 'Kolik?', q, sub, src, ic: 'abacus', pic, win: 'n' + pos, raz, exact: nf.format(v) + (u ? NB + u : ''), opts: vals.map((x, i) => ({ id: 'n' + i, label: 'asi ' + fm(x) })) };
}
function oZnackaMesto(r: () => number): Otazka {
  const [q, spravne, ic] = jeden(ZNACKY_MESTA, r), jine = zamichej(Object.keys(MESTA_ZNACEK).filter((x) => x !== spravne), r).slice(0, 4);
  return { kind: 'radky', tag: 'Značky', q, sub: 'Vyber město', src: '', ic, pic: { t: 'ic', k: ic }, win: spravne, raz: 'K-' + MESTA_ZNACEK[spravne][2],
    opts: zamichej([spravne, ...jine], r).map((x) => ({ id: x, label: x, img: mapka(MESTA_ZNACEK[x][2], MESTA_ZNACEK[x]) })) };
}
function oFirma(r: () => number): Otazka {
  const [q, spravne, spatne, ic] = jeden(ZNACKY_FIRMY, r);
  return { kind: 'radky', tag: 'Firmy', q, sub: 'Vyber firmu', src: '', ic, pic: { t: 'ic', k: ic }, win: spravne, raz: '', opts: zamichej([spravne, ...spatne], r).map((x) => ({ id: x, label: x })) };
}
/** 5 otázek: data o světě nebo EU, data o Česku, obrázková, hlavní město nebo „kolik“, značky nebo firmy */
export function otazkyDne(seed: string): Otazka[] {
  const r = mulberry(seminko(seed));
  for (let i = 0; i < 4; i++) r();
  const sloty = [
    () => oNejvic(r, ['W', 'E']),
    () => (r() < 0.3 ? oMesta(r) : oNejvic(r, ['K'])),
    () => jeden([oObrysy, oTvar, oKrajMesta, oKraj], r)(r),
    () => (r() < 0.45 ? oHlavni(r) : oKolik(r)),
    () => (r() < 0.6 ? oZnackaMesto(r) : oFirma(r)),
  ];
  return zamichej(sloty.map((f) => f()), r);
}

export function pripravData(d: any) {
  MAPA = d.mapa; OBRYSY = d.obrysy; ROKY = d.roky; MESTA = d.mesta;
  STATY = d.staty.map((x: any) => ({ ...x, kind: 'c' }));
  EU = STATY.filter((x) => EU_KODY.includes(x.id));
  KRAJE = d.kraje.map((x: any) => ({ ...x, id: 'K-' + x.id, short: x.id, n: x.nom, kind: 'k' }));
  VSE = Object.fromEntries([...STATY, ...KRAJE].map((x) => [x.id, x]));
}
export const polozka = (id: string) => VSE[id];
export const vsechnyRazitka = () => [...STATY, ...KRAJE];

/* ---------- hra ---------- */
export function spust(koren: HTMLElement, data: any) {
  pripravData(data);
  const app = koren.querySelector<HTMLElement>('[data-t5-app]')!;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEN = dnes(), CISLO = cisloHry(DEN);
  type Stav = { faze: 'start' | 'kolo' | 'konec'; kola: Otazka[]; i: number; ans: (string | null)[]; pts: number[]; br: any[]; raz: string[]; trenink: boolean; zobrazeno: number; t0: number; casovac: number; nove: string | null; zisk: number };
  const G: Stav = { faze: 'start', kola: [], i: 0, ans: [], pts: [], br: [], raz: [], trenink: false, zobrazeno: 0, t0: 0, casovac: 0, nove: null, zisk: 0 };
  const skore = () => G.pts.reduce((a, b) => a + (b || 0), 0);
  const serieOtazek = (i: number) => { let n = 0; for (let j = i; j >= 0 && G.ans[j] === G.kola[j].win; j--) n++; return n; };
  const mamRazitko = (id: string) => (nactiProfil().objev.top5 ?? []).includes(id) || G.raz.includes(id);
  const $ = (s: string) => koren.querySelector<HTMLElement>(s);

  function nova(trenink: boolean) {
    Object.assign(G, { faze: 'start', kola: otazkyDne(trenink ? 'trenink-' + Date.now() : 'datacesky-top5-' + DEN), i: 0, ans: [], pts: [], br: [], raz: [], trenink, zobrazeno: 0, nove: null });
  }

  /* celá obrazovka: na telefonu rovnou při startu, jinak tlačítkem */
  let cela = false, apiCela = false;
  let celaPref: boolean = nacti(K_CELA, matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 560px)').matches);
  function nastavCelou(on: boolean, api = true) {
    cela = on; koren.classList.toggle('cela', on); document.documentElement.classList.toggle('hry-cela', on);
    if (on && api) zapniFullscreen();
    if (!on) { vypniFullscreen(); requestAnimationFrame(() => koren.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })); }
    koren.querySelectorAll<HTMLElement>('[data-a="cela"]').forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.innerHTML = ikCela(on); b.setAttribute('aria-label', on ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'); });
  }
  const ikCela = (on: boolean) => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${on ? 'M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5' : 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5'}"/></svg>`;
  const zmenaFs = () => { if (jeFullscreen()) apiCela = true; else if (apiCela) { apiCela = false; if (cela) nastavCelou(false, false); } };
  document.addEventListener('fullscreenchange', zmenaFs);
  document.addEventListener('webkitfullscreenchange', zmenaFs);

  function ulozRozehranou() {
    if (G.trenink) return;
    uloz(K_ROZEHRANA, { datum: DEN, i: G.i, ans: G.ans, pts: G.pts, br: G.br, raz: G.raz });
  }

  const vykresli = () => { clearInterval(G.casovac); ({ start: kresliStart, kolo: kresliKolo, konec: kresliKonec })[G.faze](); };

  function kresliStart() {
    const p = nactiProfil(), u = uroven(p.skore), maRaz = (p.objev.top5 ?? []).length;
    const r = mulberry(seminko('hero' + DEN)), hrdinove = zamichej(STATY, r).slice(0, 3), poz = [[58, -4, -12], [74, 34, 10], [50, 46, 4]];
    const roz = !G.trenink && rozehranaTop5(DEN);
    app.innerHTML = `<div class="t5-start"><div class="t5-karta">${KARTA_VRST}<div class="t5-start__obsah"><div class="t5-start__razitka" aria-hidden="true">${hrdinove.map((it, i) => razitko(it, false, poz[i][2], `left:${poz[i][0]}%;top:${poz[i][1]}px;`)).join('')}<h2>Top 5<br><span>dne</span></h2></div><p>Pět otázek, vždycky ťukneš na jednu z pěti možností. Rychlost a série správných odpovědí přidávají body.</p></div></div>
      <button class="t5-btn t5-btn--hlavni t5-start__hraj" data-a="hraj">${G.trenink ? 'Hrát trénink' : roz ? 'Pokračovat' : 'Hrát'}</button>
      <div class="t5-dnes" aria-label="Dnešní otázky">${G.kola.map((Q) => `<div>${mini(Q.ic)}<span>${Q.tag.split(' · ')[0]}</span></div>`).join('')}</div>
      <div class="t5-cisla"><div><b>#${CISLO}</b><span>${G.trenink ? 'trénink' : 'dnešní hra'}</span></div><div><b>${maRaz}/${pocetRazitek()}</b><span>razítek v pasu</span></div><div><b>${u.nazev}</b><span>úroveň ${u.cislo} na webu</span></div></div>
      <p class="t5-jak">Za správnou odpověď dostaneš razítko státu nebo kraje do Datového pasu. Body se ti připíšou i do celkového skóre všech her.</p></div>`;
  }

  function kresliKolo() {
    const Q = G.kola[G.i], hotovo = G.ans[G.i] !== undefined, ok = G.ans[G.i] === Q.win, b = G.br[G.i] || {};
    const tecky = G.kola.map((R, i) => `<i class="${G.ans[i] === undefined ? '' : G.ans[i] === R.win ? 'w' : 'l'} ${i === G.i ? 'cur' : ''}"></i>`).join('');
    const st = (o: Moznost) => (!hotovo ? '' : o.id === Q.win ? 'win' : o.id === G.ans[G.i] ? 'bad' : '');
    const telo = Q.kind === 'dlazdice'
      ? `<div class="t5-dlazdice ${hotovo ? 'done' : ''}" data-moznosti>${Q.opts.map((o) => `<button class="t5-dl ${st(o)} ${hotovo && !st(o) ? 'dim' : ''}" data-id="${o.id}" ${hotovo ? 'disabled' : ''} aria-label="Možnost">${o.img}<span class="tl">${hotovo ? o.label : ''}</span></button>`).join('')}</div>`
      : `<div class="t5-moznosti ${hotovo ? 'done' : ''}" data-moznosti>${Q.opts.map((o) => `<button class="t5-m ${o.img ? '' : 'ni'} ${st(o)}" data-id="${o.id}" ${hotovo ? 'disabled' : ''}><span class="fill" style="width:${hotovo && Q.bars ? o.bar!.toFixed(1) : 0}%"></span>${o.img || ''}<span class="on">${o.label}</span><span class="ov">${o.val || ''}</span></button>`).join('')}</div>`;
    const it = Q.raz ? VSE[Q.raz] : null;
    const spravne = Q.opts.find((o) => o.id === Q.win)!.label.replace(/^asi /, '');
    const chipy = !hotovo ? '' : ok
      ? `<span class="t5-chip" style="animation-delay:.1s">Správně <b>+${b.zaklad}</b></span><span class="t5-chip" style="animation-delay:.25s">Rychlost <b>+${b.rychlost}</b></span>${b.serie ? `<span class="t5-chip" style="animation-delay:.4s">Série ${b.n}× <b>+${b.serie}</b></span>` : ''}<span class="t5-chip t5-chip--celkem" style="animation-delay:.55s">Celkem <b>+${b.zaklad + b.rychlost + b.serie}</b></span>`
      : `<span class="t5-chip t5-chip--ne">${G.ans[G.i] === null ? 'Čas vypršel' : 'Vedle'} · <b>+0</b></span><span class="t5-chip" style="animation-delay:.15s">Správně: <b>${spravne}</b></span>`;
    app.innerHTML = `<div class="t5-lista"><div class="t5-tecky">${tecky}</div><div class="t5-lista__vpravo"><div class="t5-pill" data-pill><i></i><span data-skore>${cislo(G.zobrazeno)}</span>${NB}b.</div><button class="t5-kulate" data-a="cela" aria-pressed="${cela}" aria-label="${cela ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'}">${ikCela(cela)}</button></div></div>
      <div class="t5-karta">${KARTA_VRST}${obrazek(Q.pic)}<div class="t5-karta__text"><span class="t5-tag">${Q.tag} · ${G.i + 1}/${KOLA}${G.trenink ? ' · trénink' : ''}</span><div class="t5-otazka">${Q.q}</div><div class="t5-sub">${Q.sub}</div></div><div class="t5-cas"><i data-cas style="width:${hotovo ? 0 : 100}%"></i></div></div>
      ${telo}
      ${hotovo ? `<div class="t5-po"><div class="t5-chipy">${chipy}${Q.exact ? `<span class="t5-chip" style="animation-delay:.7s">Přesně <b>${Q.exact}</b></span>` : ''}</div>${Q.src ? `<div class="t5-zdroj">Zdroj: ${Q.src}</div>` : ''}
      ${ok && it ? `<div class="t5-zisk">${razitko(it)}<span>${G.nove === it.id ? `Nové razítko do pasu: <b>${it.n}</b>` : G.trenink ? 'Trénink: razítko se nepřipisuje' : `${it.n} už v pasu máš`}</span></div>` : ''}
      <button class="t5-btn" data-a="dalsi">${G.i < KOLA - 1 ? 'Další otázka' : 'Výsledek'}</button></div>` : ''}`;
    if (hotovo) return;
    G.t0 = performance.now();
    const bar = $('[data-cas]')!;
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${CAS}s linear`; bar.style.width = '0%'; }));
    G.casovac = window.setInterval(() => { if ((performance.now() - G.t0) / 1000 >= CAS) odpovez(null); }, 100);
  }

  const pocitej = (el: HTMLElement | null, od: number, kam: number, ms: number) => {
    if (!el) return;
    if (RM) { el.textContent = cislo(kam); return; }
    const t0 = performance.now();
    const krok = (now: number) => { const p = Math.min(1, (now - t0) / ms), e = 1 - (1 - p) ** 3; el.textContent = cislo(Math.round(od + (kam - od) * e)); if (p < 1) requestAnimationFrame(krok); };
    requestAnimationFrame(krok);
  };
  const konfety = (el?: HTMLElement) => {
    if (RM || !el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width * 0.4, cy = r.top + r.height / 2, barvy = ['#F08829', '#E8B04B', '#1B2A4A', '#E0664F', '#8FA7C4'];
    for (let i = 0; i < 18; i++) {
      const d = document.createElement('i'); d.className = 't5-konfeta'; d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.style.background = barvy[i % barvy.length]; document.body.appendChild(d);
      const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 90;
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist - 30}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => d.remove();
    }
  };
  const letiBody = (z: HTMLElement | undefined, body: number, hotovo: () => void) => {
    const cil = $('[data-pill]');
    if (RM || !z || !cil) { hotovo(); return; }
    const a = z.getBoundingClientRect(), b = cil.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 't5-let'; f.textContent = '+' + body; document.body.appendChild(f);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
    f.style.left = x0 + 'px'; f.style.top = y0 + 'px';
    f.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.3)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-80%) scale(1)', opacity: 1, offset: 0.55 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.3)`, opacity: 0.3 }], { duration: 1200, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => { f.remove(); hotovo(); };
  };

  function odpovez(id: string | null) {
    if (G.faze !== 'kolo' || G.ans[G.i] !== undefined) return;
    clearInterval(G.casovac);
    const Q = G.kola[G.i], s = (performance.now() - G.t0) / 1000, ok = id === Q.win;
    G.ans[G.i] = id; G.nove = null;
    if (ok) { const n = serieOtazek(G.i), b = { zaklad: 100, rychlost: Math.round((100 * Math.max(0, CAS - s)) / CAS), n, serie: n >= 2 ? Math.min(100, 25 * (n - 1)) : 0 }; G.br[G.i] = b; G.pts[G.i] = b.zaklad + b.rychlost + b.serie; }
    else { G.br[G.i] = {}; G.pts[G.i] = 0; }
    if (ok && !G.trenink && Q.raz && !mamRazitko(Q.raz)) { G.raz.push(Q.raz); G.nove = Q.raz; }
    ulozRozehranou();
    const pred = G.zobrazeno;
    kresliKolo();
    const o = $('[data-moznosti]')!;
    o.classList.remove('done');
    o.querySelectorAll<HTMLElement>('.fill').forEach((f) => { const w = f.style.width; f.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = w; })); });
    requestAnimationFrame(() => o.classList.add('done'));
    const vEl = [...o.children].find((c) => (c as HTMLElement).dataset.id === Q.win) as HTMLElement | undefined;
    if (ok) { konfety(vEl); letiBody(vEl, G.pts[G.i], () => { G.zobrazeno = skore(); pocitej($('[data-skore]'), pred, G.zobrazeno, 600); const p = $('[data-pill]'); if (p) { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); } }); }
    else G.zobrazeno = skore();
  }

  function dalsi() {
    if (G.i < KOLA - 1) { G.i++; G.zobrazeno = skore(); ulozRozehranou(); vykresli(); app.scrollTop = 0; if (!cela) koren.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    G.faze = 'konec';
    if (!G.trenink && !vysledekTop5(DEN)) {
      const b = skore(), ok = G.kola.map((R, i) => G.ans[i] === R.win), z = Math.round(b / DO_SKORE);
      zapis({ hra: 'top5', skore: z, her: 1, spravne: ok.filter(Boolean).length, odpovedi: KOLA, cisla: { hry: 1, body: b }, rekordy: { rekord: b }, objev: G.raz });
      const r = vysledkyTop5(); r[DEN] = { b, ok, pts: G.pts, z, raz: G.raz }; uloz(K_DNY, r); uloz(K_ROZEHRANA, null);
    }
    vykresli(); app.scrollTop = 0;
  }

  const ctverce = () => G.kola.map((R, i) => (G.ans[i] === R.win ? '🟩' : '🟥')).join('');
  function kresliKonec() {
    const p = nactiProfil(), u = uroven(p.skore), sc = skore(), vysl = vysledekTop5(DEN), spravne = G.kola.filter((R, i) => G.ans[i] === R.win).length;
    const ziskane = [...new Set(vysl?.raz ?? G.raz)].map((id) => VSE[id]).filter(Boolean);
    const titul = spravne === 5 ? 'Perfektní den!' : spravne >= 3 ? 'Dobrá práce' : 'Zítra to vyjde líp';
    const ser = serieTop5(), mojeRaz = new Set(p.objev.top5 ?? []);
    app.innerHTML = `<div class="t5-lista"><div class="t5-tecky">${G.kola.map((R, i) => `<i class="${G.ans[i] === R.win ? 'w' : 'l'}"></i>`).join('')}</div><div class="t5-lista__vpravo"><button class="t5-kulate" data-a="cela" aria-pressed="${cela}" aria-label="${cela ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'}">${ikCela(cela)}</button></div></div>
      <div class="t5-konec"><div class="t5-karta">${KARTA_VRST}<div class="t5-konec__hlava"><h2>${titul}</h2><div class="t5-skore"><span data-konec-skore>0</span><small>bodů</small></div><div class="t5-ctverce">${ctverce()}</div>${G.trenink ? '<p>Trénink, do skóre se nepočítá.</p>' : `<p>Do celkového skóre všech her: <b>+${vysl ? vysl.z : Math.round(sc / DO_SKORE)}</b></p>`}</div></div>
      <div class="t5-recap">${G.kola.map((R, i) => { const ok = G.ans[i] === R.win; return `<div>${mini(R.ic)}<span>${R.q}<small>${ok ? 'Správně' : 'Správně bylo'}: ${R.opts.find((o) => o.id === R.win)!.label.replace(/^asi /, '')}</small></span><b class="${ok ? 'w' : 'l'}">+${G.pts[i] || 0}</b></div>`; }).join('')}</div>
      ${G.trenink ? '' : `<div class="t5-blok"><h3>Dnes do pasu</h3><p>${ziskane.length ? `${ziskane.length} ${sklonuj(ziskane.length, 'nové razítko', 'nová razítka', 'nových razítek')} z dnešní hry` : spravne ? 'Dnes žádné nové razítko, tyhle už v pasu máš.' : 'Dnes bez razítka.'}</p>${ziskane.length ? `<div class="t5-nova">${ziskane.map((it, i) => razitko(it, false, i % 2 ? 7 : -7)).join('')}</div>` : ''}</div>`}
      <div class="hry-profil"><span class="hry-uroven" style="--p:${u.podil.toFixed(3)}"><b>${u.cislo}</b></span><span class="hry-profil__text"><b>${u.nazev}</b><small>Úroveň ${u.cislo} · další za ${cislo(u.chybi)} ${sklonuj(u.chybi, 'bod', 'body', 'bodů')}</small><span class="hry-pruh"><i style="width:${(u.podil * 100).toFixed(1)}%"></i></span></span><span class="hry-profil__cislo"><b>${cislo(p.skore)}</b><small>${sklonuj(p.skore, 'bod', 'body', 'bodů')} celkem</small></span></div>
      <details class="t5-blok"><summary><h3>Datový pas · ${mojeRaz.size} z ${pocetRazitek()}</h3><p>Klepni a prohlédni si sbírku razítek.</p></summary><div class="t5-pas">${vsechnyRazitka().map((it) => razitko(it, !mojeRaz.has(it.id))).join('')}</div></details>
      <div class="t5-tlacitka"><button class="t5-btn t5-btn--hlavni" data-a="sdilej">Zkopírovat výsledek</button><button class="t5-btn t5-btn--obrys" data-a="trenink">${G.trenink ? 'Další trénink' : 'Trénink · nepočítá se'}</button></div>
      <p class="t5-dole">${ser ? `Série: ${ser} ${sklonuj(ser, 'den', 'dny', 'dní')} v řadě · ` : ''}Nová hra za <span data-odpocet>${odpocet(doPulnoci())}</span></p></div>`;
    pocitej($('[data-konec-skore]'), 0, sc, 1200);
  }
  setInterval(() => { const el = $('[data-odpocet]'); if (el) el.textContent = odpocet(doPulnoci()); }, 1000);

  app.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const o = t.closest<HTMLButtonElement>('.t5-m,.t5-dl'); if (o && !o.disabled) { odpovez(o.dataset.id!); return; }
    const b = t.closest<HTMLElement>('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'hraj') { if (celaPref && !cela) nastavCelou(true); G.faze = 'kolo'; vykresli(); }
    else if (a === 'dalsi') dalsi();
    else if (a === 'cela') { celaPref = !cela; uloz(K_CELA, celaPref); nastavCelou(!cela); }
    else if (a === 'trenink') { nova(true); vykresli(); app.scrollTop = 0; }
    else if (a === 'sdilej') {
      const txt = `Top 5 dne #${CISLO} · ${cislo(skore())} b.\n${ctverce()}\ndatacesky.cz/hry/top-5-dne/`;
      const zalozni = () => { if (app.querySelector('.t5-kopie')) return; const ta = document.createElement('textarea'); ta.className = 't5-kopie'; ta.value = txt; b.after(ta); ta.select(); };
      try { navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Zkopírováno'; }, zalozni); } catch { zalozni(); }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (G.faze !== 'kolo' || (e.target as HTMLElement)?.closest?.('input,textarea')) return;
    const k = +e.key;
    if (k >= 1 && k <= 5 && G.ans[G.i] === undefined) odpovez(G.kola[G.i].opts[k - 1].id);
    else if (e.key === 'Enter' && G.ans[G.i] !== undefined) dalsi();
    else if (e.key === 'Escape' && cela) nastavCelou(false);
  });

  // Start: dnešní hra hotová → výsledek, rozehraná → pokračování u další otázky, jinak úvod
  nova(false);
  const vysl = vysledekTop5(DEN), roz = rozehranaTop5(DEN);
  if (vysl) { G.faze = 'konec'; G.pts = vysl.pts; G.kola.forEach((R, i) => { G.ans[i] = vysl.ok[i] ? R.win : 'x'; }); }
  else if (roz) {
    Object.assign(G, { ans: roz.ans, pts: roz.pts, br: roz.br, raz: roz.raz ?? [] });
    G.i = Math.min(roz.ans.length, KOLA - 1);
    if (roz.ans.length > roz.i && roz.ans.length < KOLA) G.i = roz.ans.length;
    G.zobrazeno = skore();
  }
  vykresli();
  if (import.meta.env.DEV) (window as any).__top5 = { otazkyDne, G };
}
