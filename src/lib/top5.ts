// Hra Pětiboj (/hry/petiboj/, dřív Top 5 dne): každý den 5 otázek, u každé se vybírá z 5 možností.
// Uvnitř se hra dál jmenuje top5 (id ve skóre, klíče v localStorage, semínko otázek), ať hráčům nic nezmizí.
// Otázky jsou dvojí: nadčasový balík a měsíční aktuální (src/data/top5-balik.ts, src/data/petiboj-aktualni/, hra je stahuje
// jako /data/petiboj-otazky.json) a složené z dat (public/data/hra-top5.json a texty v src/data/top5-otazky.ts).
// Které se dnes hrají, určuje src/lib/top5-vyber.ts podle data v pražském čase, takže mají všichni stejnou hru.
// Body: správně 100, za rychlost až 100, za sérii správných odpovědí v řadě 25 až 100.
// Do celkového skóre všech her (src/lib/hry.ts) jde dvacetina bodů, razítka v Datovém pase jsou „objevy“ hry top5.
import { nactiProfil, zapis, uroven, cislo, sklonuj, zapniFullscreen, vypniFullscreen, jeFullscreen, oznamZmenu } from './hry';
import { spustUcet } from './ucet';
import { zaznam } from './mereni';
import { dnes, doPulnoci, odpocet } from './vyzva';
import { zvuk, jeTicho, nastavTicho } from './zvuky';
import { IC } from './top5-ilustrace';
import { dlazdiceJa, maskotNaKonci, dalsiHry } from './hra-spolecne';
import { TEMATA, HLAVNI_MESTA, MESTA_ZNACEK, ZNACKY_MESTA, ZNACKY_FIRMY, FAKTA, type Format, type Tema } from '../data/top5-otazky';
import type { OtazkaBaliku } from '../data/top5-balik';
import { ZACATEK, planDoDne, planTreninku, seminko, mulberry, zamichej, jeden, denCislo, zCisla, kod, type Balik, type Stav as StavVyberu } from './top5-vyber';

export const EPOCHA = '2026-11-26'; // hra č. 1
export const KOLA = 5;
export const CAS = 12; // sekund na otázku
export const DO_SKORE = 20; // do celkového skóre webu jde body / 20
const K_DNY = 'hra_top5_dny';
const K_ROZEHRANA = 'hra_top5_rozehrana';
const K_CELA = 'hra_top5_cela';

export const cisloHry = (d: string) => denCislo(d) - denCislo(EPOCHA) + 1;
const nacti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const uloz = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/** Výsledek dne: b = body ve hře, ok = správně u jednotlivých otázek, z = kolik šlo do celkového skóre,
 *  a = zvolené odpovědi (null = vypršel čas), br = z čeho se skládaly body; a a br jsou pro přehled otázek po dohrání,
 *  k = klíče otázek (src/lib/top5-vyber.ts), ať přehled ukáže přesně ty, které hráč hrál */
export type VysledekDne = { b: number; ok: boolean[]; pts: number[]; z: number; raz?: string[]; a?: (string | null)[]; br?: any[]; k?: string[] };
export const vysledkyTop5 = () => nacti<Record<string, VysledekDne>>(K_DNY, {});
export const vysledekTop5 = (d: string) => vysledkyTop5()[d] ?? null;
type Rozehrana = { datum: string; i: number; ans: (string | null)[]; pts: number[]; br: any[]; raz: string[]; u?: number[]; k?: string[] };
export const rozehranaTop5 = (d: string) => { const r = nacti<Rozehrana | null>(K_ROZEHRANA, null); return r && r.datum === d ? r : null; };
export function serieTop5() {
  const r = vysledkyTop5(); let n = 0, k = denCislo(dnes());
  if (!r[dnes()]) k--;
  while (r[zCisla(k)]) { n++; k--; }
  return n;
}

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
const obrazek = (p: any) => p.t === 'vlajka'
  ? `<img class="t5-il t5-il--vlajka" src="/vlajky/${p.k}.svg" alt="" />`
  : p.t === 'ic'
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
export type Otazka = {
  kind: 'radky' | 'dlazdice'; tag: string; q: string; sub: string; src: string; ic: string; pic: any; bars?: boolean; win: string; raz: string; exact?: string; opts: Moznost[];
  klic?: string; vic?: string; url?: string; dlouhe?: boolean; soubory?: string[]; // vic = věta po odpovědi, soubory = obrázky k načtení předem
};
const zaokr = (x: number, d = 2) => { const p = Math.pow(10, Math.floor(Math.log10(Math.abs(x))) - d + 1); return Math.round(x / p) * p; };
function moznostiCisel(v: number, r: () => number) {
  for (let i = 0; i < 50; i++) {
    const pos = Math.floor(r() * 5), q = 1.35 + r() * 0.35, vals: number[] = [];
    for (let j = 0; j < 5; j++) vals.push(zaokr(v * Math.pow(q, j - pos)));
    if (new Set(vals).size === 5) return { vals, pos };
  }
  return { vals: [v / 4, v / 2, v, v * 2, v * 4].map((x) => zaokr(x)), pos: 2 };
}

function oNejvic(r: () => number, sady: string[], tema?: Tema): Otazka {
  const tm = tema ?? jeden(TEMATA.filter((x) => sady.includes(x.g)), r);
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
function oHlavni(r: () => number, stat?: string): Otazka {
  const id = stat ?? jeden(Object.keys(HLAVNI_MESTA), r), st = VSE[id], [spravne, ...zaludne] = HLAVNI_MESTA[id];
  const jine = zamichej(Object.entries(HLAVNI_MESTA).filter(([k]) => k !== id).map(([, v]) => v[0]), r);
  const opts = zamichej([spravne, ...zamichej(zaludne, r).slice(0, 2), ...jine].filter((x, i, a) => a.indexOf(x) === i).slice(0, 5), r);
  return { kind: 'radky', tag: 'Hlavní města', q: `Hlavní město státu ${st.n}?`, sub: 'Pozor, největší město nemusí být hlavní', src: '', ic: 'city', pic: { t: 'obrys', id }, win: spravne, raz: id, opts: opts.map((x) => ({ id: x, label: x })) };
}
function oKolik(r: () => number, co?: 'mesto' | 'stat' | (typeof FAKTA)[number]): Otazka {
  const druh = co ? (typeof co === 'string' ? co : 'fakt') : jeden(['mesto', 'stat', 'fakt', 'fakt'], r);
  let q: string, v: number, u: string, src: string, pic: any, raz = '', sub = 'Vyber nejbližší číslo';
  if (druh === 'mesto') { const m = jeden(MESTA.filter((x) => x.v >= 20000 && x.n !== 'Praha'), r); q = `Kolik obyvatel má ${m.n}?`; v = m.v; u = 'obyvatel'; src = 'ČSÚ, k 1. 1. 2025'; pic = { t: 'ic', k: 'city' }; raz = 'K-' + m.k; }
  else if (druh === 'stat') { const s = jeden(STATY, r); q = `Kolik obyvatel má ${s.n}?`; v = s.obyv; u = 'obyvatel'; src = `Světová banka, ${ROKY.obyv}`; pic = { t: 'obrys', id: s.id }; raz = s.id; }
  else { const f = typeof co === 'object' ? co : jeden(FAKTA, r); q = f.q; v = f.v; u = f.u; src = f.src; pic = { t: 'ic', k: f.ic }; if (f.sub) sub = f.sub + ' · vyber nejbližší číslo'; }
  const { vals, pos } = moznostiCisel(v, r);
  const fm = (x: number) => (x >= 1e6 ? des(x / 1e6, x >= 1e7 ? 0 : 1) + NB + 'mil.' : nf.format(x) + (u ? NB + u : ''));
  return { kind: 'radky', tag: 'Kolik?', q, sub, src, ic: 'abacus', pic, win: 'n' + pos, raz, exact: nf.format(v) + (u ? NB + u : ''), opts: vals.map((x, i) => ({ id: 'n' + i, label: 'asi ' + fm(x) })) };
}
function oZnackaMesto(r: () => number, z?: (typeof ZNACKY_MESTA)[number]): Otazka {
  const [q, spravne, ic] = z ?? jeden(ZNACKY_MESTA, r), jine = zamichej(Object.keys(MESTA_ZNACEK).filter((x) => x !== spravne), r).slice(0, 4);
  return { kind: 'radky', tag: 'Značky', q, sub: 'Vyber město', src: '', ic, pic: { t: 'ic', k: ic }, win: spravne, raz: 'K-' + MESTA_ZNACEK[spravne][2],
    opts: zamichej([spravne, ...jine], r).map((x) => ({ id: x, label: x, img: mapka(MESTA_ZNACEK[x][2], MESTA_ZNACEK[x]) })) };
}
function oFirma(r: () => number, z?: (typeof ZNACKY_FIRMY)[number]): Otazka {
  const [q, spravne, spatne, ic] = z ?? jeden(ZNACKY_FIRMY, r);
  return { kind: 'radky', tag: 'Firmy', q, sub: 'Vyber firmu', src: '', ic, pic: { t: 'ic', k: ic }, win: spravne, raz: '', opts: zamichej([spravne, ...spatne], r).map((x) => ({ id: x, label: x })) };
}
/** Čísla a roky se řadí od nejmenšího, ostatní možnosti se zamíchají */
function serad(m: Moznost[], r: () => number): Moznost[] {
  const cisla = m.map((x) => (x.label.match(/\d[\d\s\u00a0\u202f]*(?:,\d+)?/g) ?? []).map((t) => parseFloat(t.replace(/[^\d,]/g, '').replace(',', '.'))));
  if (!m.every((x) => /^(?:asi |o )?[+−]?\d/.test(x.label))) return zamichej(m, r);
  const zaporne = (x: Moznost) => (/^(?:asi |o )?−/.test(x.label) ? -1 : 1);
  return m.map((x, i) => ({ x, c: cisla[i] })).sort((a, b) => a.c[0] * zaporne(a.x) - b.c[0] * zaporne(b.x) || (a.c[1] ?? 0) - (b.c[1] ?? 0)).map((y) => y.x);
}
const LOGA_NA_TMAVE = new Set(['billa']); // světlé logo, stejně jako v src/lib/loga.ts
/** Otázka z balíku nebo aktuální: možnosti jsou o0 (správná) až o4, ať odpověď uložená u hráče sedí i po zamíchání */
function zBaliku(o: Omit<OtazkaBaliku, 'n' | 'ob'>, tag: string, r: () => number): Otazka {
  const img = (k: string, spravna: boolean) => o.typ === 'vlajky' ? `<img class="t5-vl" src="/vlajky/${k}.svg" alt="" />`
    : o.typ === 'loga' ? `<span class="t5-logo${LOGA_NA_TMAVE.has(k) ? ' t5-logo--tmave' : ''}"><img src="/loga/${k}.png" alt="" /></span>`
    : `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${OBRYSY[k]}"${o.otoc && spravna ? ' transform="rotate(180 50 50)"' : ''}/></svg>`;
  const dlazdice = !!o.typ && o.typ !== 'vlajka';
  const m: Moznost[] = [o.ok, ...o.sp].map((label, i) => ({ id: 'o' + i, label, ...(dlazdice ? { img: img(o.k![i], i === 0) } : {}) }));
  const soubory = o.typ === 'vlajky' ? o.k!.map((k) => `/vlajky/${k}.svg`) : o.typ === 'vlajka' ? [`/vlajky/${o.k![0]}.svg`] : o.typ === 'loga' ? o.k!.map((k) => `/loga/${k}.png`) : [];
  return { kind: dlazdice ? 'dlazdice' : 'radky', tag, q: o.q, sub: '', src: o.src, url: o.url, vic: o.vic, ic: IC[o.ic] ? o.ic : 'noviny', pic: o.typ === 'vlajka' ? { t: 'vlajka', k: o.k![0] } : { t: 'ic', k: IC[o.ic] ? o.ic : 'noviny' },
    win: 'o0', raz: o.stat && VSE[o.stat] ? o.stat : '', dlouhe: m.some((x) => x.label.length > 30), soubory, opts: serad(m, r) };
}
/** Z klíče (b12, a:2026-12:inflace, g:hlavni:AUS…) postaví otázku. Stejný klíč a den = vždycky stejná otázka. */
export function postav(klic: string, den: string, b: Balik): Otazka | null {
  const r = mulberry(seminko(klic + '|' + den)), [druh, x, y] = klic.split(':');
  let o: Otazka | null = null;
  if (druh === 'a') { const v = b.aktualni.find((k) => k.vydani === x)?.otazky.find((k) => k.id === y); if (v) o = zBaliku(v, 'Aktuálně', r); }
  else if (druh !== 'g') { const v = b.balik.find((k) => 'b' + k.n === klic); if (v) o = zBaliku(v, v.ob, r); }
  else if (x === 'tema') { const t = TEMATA.find((k) => `${k.g}-${k.k}` === y); if (t) o = oNejvic(r, [], t); }
  else if (x === 'mesta') o = oMesta(r);
  else if (x === 'lide-mesto') o = oKolik(r, 'mesto');
  else if (x === 'lide-stat') o = oKolik(r, 'stat');
  else if (x === 'fakt') { const f = FAKTA.find((k) => kod(k.q) === y); if (f) o = oKolik(r, f); }
  else if (x === 'hlavni') o = HLAVNI_MESTA[y] ? oHlavni(r, y) : null;
  else if (x === 'znacka') { const z = ZNACKY_MESTA.find((k) => kod(k[0]) === y); if (z) o = oZnackaMesto(r, z); }
  else if (x === 'firma') { const z = ZNACKY_FIRMY.find((k) => kod(k[0]) === y); if (z) o = oFirma(r, z); }
  else if (x === 'obrysy') o = oObrysy(r);
  else if (x === 'tvar') o = oTvar(r);
  else if (x === 'kraj-mesta') o = oKrajMesta(r);
  else if (x === 'kraj') o = oKraj(r);
  return o && { ...o, klic };
}
/** Dnešní otázky. Bez balíku (nenačetl se) a před ZACATEK platí původní výběr jen z dat. */
export function otazkyDne(den: string, b: Balik | null): Otazka[] {
  if (b && den >= ZACATEK) {
    const kola = planDoDne(b, den).at(-1)!.klice.map((k) => postav(k, den, b)).filter((x): x is Otazka => !!x);
    if (kola.length === KOLA) return kola;
  }
  return stareOtazky('datacesky-top5-' + den);
}
/** Původní výběr: data o světě nebo EU, data o Česku, obrázková, hlavní město nebo „kolik“, značky nebo firmy */
export function stareOtazky(seed: string): Otazka[] {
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
// Obrazovky: start (menu hry), kolo (otázka), konec (výsledek), prehled (zpětný průchod otázkami s možnostmi).
// Kolo, konec a přehled se vejdou na jednu obrazovku: velikosti se řídí výškou hry (jednotky cqh v CSS).
type Faze = 'start' | 'kolo' | 'konec' | 'prehled';
const IKONY: Record<string, string> = {
  zpet: '<path d="M15 6l-6 6l6 6"/>',
  dal: '<path d="M9 6l6 6l-6 6"/>',
  vol: '<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>',
  voloff: '<path d="M15 8a5 5 0 0 1 1.912 4.934m-1.377 2.602a5 5 0 0 1 -.535 .464"/><path d="M17.7 5a9 9 0 0 1 2.362 11.086m-1.676 2.299a9 9 0 0 1 -.686 .615"/><path d="M9.069 5.054l.431 -.554a.8 .8 0 0 1 1.5 .5v2m0 4v8a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l1.294 -1.664"/><path d="M3 3l18 18"/>',
  celaZap: '<path d="M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5"/>',
  celaVyp: '<path d="M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5"/>',
  pas: '<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M12 8a3 3 0 1 0 0 6a3 3 0 1 0 0-6"/><path d="M9 17h6"/>',
  zavrit: '<path d="M6 6l12 12 M18 6L6 18"/>',
  sdilet: '<path d="M8 9h-1a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-8a2 2 0 0 0 -2 -2h-1"/><path d="M12 14v-11"/><path d="M9 6l3 -3l3 3"/>',
};
const ik = (k: string, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[k]}</svg>`;

export function spust(koren: HTMLElement, data: any, balik: Balik | null = null) {
  pripravData(data);
  const app = koren.querySelector<HTMLElement>('[data-t5-app]')!;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEN = dnes(), CISLO = cisloHry(DEN);
  type Stav = {
    faze: Faze; kola: Otazka[]; i: number; ans: (string | null)[]; pts: number[]; br: any[]; raz: string[];
    u: number[]; // kolik sekund z času na otázku už uplynulo (krok zpět do menu čas zastaví, po návratu běží dál)
    trenink: boolean; zobrazeno: number; t0: number; casovac: number; nove: string | null; p: number; tik: number;
  };
  const G: Stav = { faze: 'start', kola: [], i: 0, ans: [], pts: [], br: [], raz: [], u: [], trenink: false, zobrazeno: 0, t0: 0, casovac: 0, nove: null, p: 0, tik: 0 };
  const skore = () => G.pts.reduce((a, b) => a + (b || 0), 0);
  const serieOtazek = (i: number) => { let n = 0; for (let j = i; j >= 0 && G.ans[j] === G.kola[j].win; j--) n++; return n; };
  const mamRazitko = (id: string) => (nactiProfil().objev.top5 ?? []).includes(id) || G.raz.includes(id);
  const $ = (s: string) => koren.querySelector<HTMLElement>(s);
  const hotovaHra = () => G.ans.length >= KOLA && G.ans.every((x) => x !== undefined);

  const stavTreninku: StavVyberu = new Map(); // ať se v tréninku otázky neopakují, dokud je stránka otevřená
  function otazkyTreninku() {
    const sem = 'trenink-' + Date.now();
    const kola = balik ? planTreninku(balik, DEN, stavTreninku, mulberry(seminko(sem))).map((k) => postav(k, sem, balik)).filter((x): x is Otazka => !!x) : [];
    return kola.length === KOLA ? kola : stareOtazky(sem);
  }
  /** Obrázky (vlajky, loga) se stáhnou předem, ať na ně hráč nečeká, když už běží čas */
  const nactiObrazky = () => G.kola.forEach((Q) => Q.soubory?.forEach((x) => { new Image().src = x; }));
  /** Otázky, které hráč opravdu hrál. Výsledek bez klíčů je z doby před balíkem. */
  const hrane = (klice?: string[]) => {
    if (!klice) return stareOtazky('datacesky-top5-' + DEN);
    return klice.map((k, i) => (balik ? postav(k, DEN, balik) : null) ?? G.kola[i]);
  };
  function nova(trenink: boolean) {
    Object.assign(G, { faze: 'start', kola: trenink ? otazkyTreninku() : otazkyDne(DEN, balik), i: 0, ans: [], pts: [], br: [], raz: [], u: [], trenink, zobrazeno: 0, nove: null, p: 0 });
    nactiObrazky();
  }
  /** Dnešní hra: hotová → výsledek, rozehraná → pokračuje u další otázky, jinak nová */
  function nactiDnesni() {
    nova(false);
    const vysl = vysledekTop5(DEN), roz = rozehranaTop5(DEN);
    if (vysl) {
      G.kola = hrane(vysl.k);
      G.pts = vysl.pts; G.br = vysl.br ?? []; G.raz = vysl.raz ?? [];
      // starší výsledky si nepamatovaly, co hráč zvolil: u chybné odpovědi je pak „?“
      G.kola.forEach((R, i) => { G.ans[i] = vysl.a ? vysl.a[i] : vysl.ok[i] ? R.win : '?'; });
      G.i = KOLA - 1; G.zobrazeno = skore();
      return 'konec' as Faze;
    }
    if (roz) {
      G.kola = hrane(roz.k); nactiObrazky();
      Object.assign(G, { ans: roz.ans, pts: roz.pts, br: roz.br, raz: roz.raz ?? [], u: roz.u ?? [] });
      G.i = Math.min(roz.ans.length, KOLA - 1);
      G.zobrazeno = skore();
    }
    return 'start' as Faze;
  }

  /* celá obrazovka: na telefonu rovnou při startu, jinak tlačítkem */
  let cela = false, apiCela = false;
  let celaPref: boolean = nacti(K_CELA, matchMedia('(max-width: 760px), (pointer: coarse) and (max-height: 560px)').matches);
  function nastavCelou(on: boolean, api = true) {
    cela = on; koren.classList.toggle('cela', on); document.documentElement.classList.toggle('hry-cela', on);
    if (on && api) zapniFullscreen();
    if (!on) vypniFullscreen();
    koren.querySelectorAll<HTMLElement>('[data-a="cela"]').forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.innerHTML = ik(on ? 'celaVyp' : 'celaZap', 19); b.setAttribute('aria-label', on ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'); });
  }
  const zmenaFs = () => { if (jeFullscreen()) apiCela = true; else if (apiCela) { apiCela = false; if (cela) nastavCelou(false, false); } };
  document.addEventListener('fullscreenchange', zmenaFs);
  document.addEventListener('webkitfullscreenchange', zmenaFs);

  const klice = () => (G.kola.every((Q) => Q.klic) ? G.kola.map((Q) => Q.klic!) : undefined);
  function ulozRozehranou() {
    if (G.trenink || hotovaHra()) return;
    uloz(K_ROZEHRANA, { datum: DEN, i: G.i, ans: G.ans, pts: G.pts, br: G.br, raz: G.raz, u: G.u, k: klice() });
  }
  /** Zastaví čas u rozehrané otázky (krok zpět do menu, odchod ze stránky) */
  function zastavCas() {
    clearInterval(G.casovac);
    if (G.faze === 'kolo' && G.ans[G.i] === undefined && G.t0) { G.u[G.i] = Math.min(CAS - 0.5, (performance.now() - G.t0) / 1000); G.t0 = 0; ulozRozehranou(); }
  }
  addEventListener('pagehide', zastavCas);

  /** Přepne obrazovku. Mimo celou obrazovku se hra při hraní vejde pod hlavičku webu (třída hraje). */
  function prejdi(f: Faze) {
    zastavCas();
    G.faze = f;
    koren.classList.toggle('hraje', f !== 'start');
    clearInterval(G.casovac);
    ({ start: kresliStart, kolo: kresliKolo, konec: kresliKonec, prehled: kresliPrehled })[f]();
    app.scrollTop = 0;
    if (!cela) requestAnimationFrame(() => {
      const r = koren.getBoundingClientRect(), h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hlavicka-vyska')) || 64;
      if (f !== 'start' ? Math.abs(r.top - h) > 24 : r.top < 0) scrollTo({ top: scrollY + r.top - (f !== 'start' ? h : h + 8), behavior: RM ? 'auto' : 'smooth' });
    });
  }

  /* ---------- společné kousky obrazovek ---------- */
  const tlZpet = (popis: string) => `<button class="t5-kulate" data-a="zpet" aria-label="${popis}" title="${popis}">${ik('zpet', 21)}</button>`;
  const tlZvuk = () => `<button class="t5-kulate" data-a="zvuk" aria-pressed="${!jeTicho()}" aria-label="${jeTicho() ? 'Zapnout zvuk' : 'Vypnout zvuk'}">${ik(jeTicho() ? 'voloff' : 'vol', 19)}</button>`;
  const tlCela = () => `<button class="t5-kulate t5-kulate--cela" data-a="cela" aria-pressed="${cela}" aria-label="${cela ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'}">${ik(cela ? 'celaVyp' : 'celaZap', 19)}</button>`;
  const stavTecky = (R: Otazka, i: number) => (G.ans[i] === undefined ? '' : G.ans[i] === R.win ? 'w' : 'l');
  const tecky = (cur: number, klik = false) => `<div class="t5-tecky">${G.kola.map((R, i) => klik
    ? `<button class="${stavTecky(R, i)} ${i === cur ? 'cur' : ''}" data-a="prehled" data-i="${i}" aria-label="Otázka ${i + 1}"${i === cur ? ' aria-current="true"' : ''}></button>`
    : `<i class="${stavTecky(R, i)} ${i === cur ? 'cur' : ''}"></i>`).join('')}</div>`;
  const spravnaOdpoved = (Q: Otazka) => Q.opts.find((o) => o.id === Q.win)!.label.replace(/^asi /, '');

  /** Karta s otázkou a pět možností. Po odpovědi (i v přehledu) ukáže hodnoty, správnou a tvoji volbu. */
  function otazka(i: number, hotovo: boolean, prehled = false) {
    const Q = G.kola[i], volba = G.ans[i], ok = volba === Q.win;
    const st = (o: Moznost) => (!hotovo ? '' : o.id === Q.win ? 'win' : o.id === volba ? 'bad' : '');
    const telo = Q.kind === 'dlazdice'
      ? `<div class="t5-dlazdice ${hotovo ? 'done' : ''}" data-moznosti>${Q.opts.map((o, k) => `<button class="t5-dl ${st(o)} ${hotovo && !st(o) ? 'dim' : ''}" data-id="${o.id}" ${hotovo ? 'disabled' : ''} aria-label="${hotovo ? o.label : `Možnost ${k + 1}`}">${o.img}<span class="tl">${hotovo ? o.label : ''}</span>${prehled && o.id === volba && !ok ? '<span class="t5-tvoje">tvoje</span>' : ''}</button>`).join('')}</div>`
      : `<div class="t5-moznosti ${hotovo ? 'done' : ''} ${Q.dlouhe ? 't5-moznosti--dlouhe' : ''}" data-moznosti>${Q.opts.map((o) => `<button class="t5-m ${o.img ? '' : 'ni'} ${st(o)}" data-id="${o.id}" ${hotovo ? 'disabled' : ''}><span class="fill" style="width:${hotovo && Q.bars ? o.bar!.toFixed(1) : 0}%"></span>${o.img || ''}<span class="on">${o.label}${prehled && o.id === volba && !ok ? ' <small class="t5-tvoje">tvoje</small>' : ''}</span><span class="ov">${o.val || ''}</span></button>`).join('')}</div>`;
    const it = hotovo && ok && Q.raz ? VSE[Q.raz] : null;
    const sub = !it ? Q.sub
      : prehled ? `Razítko: ${it.n}`
      : G.nove === it.id ? `Nové razítko do pasu: <b>${it.n}</b>` : G.trenink ? 'Trénink: razítko se nepřipisuje' : `${it.n} už v pasu máš`;
    const karta = `<div class="t5-karta ${it ? 'ma-raz' : ''}">${KARTA_VRST}${obrazek(Q.pic)}${it ? `<div class="t5-karta__raz ${G.nove === it.id && !prehled ? 'nove' : ''}">${razitko(it, false, -8)}</div>` : ''}<div class="t5-karta__text"><div class="t5-otazka ${Q.q.length > 50 ? 't5-otazka--delsi' : Q.q.length > 34 ? 't5-otazka--dlouha' : ''}">${Q.q}</div>${sub || !Q.klic ? `<div class="t5-sub">${sub}</div>` : ''}<span class="t5-tag">${Q.tag} · ${i + 1}/${KOLA}${G.trenink ? ' · trénink' : ''}</span></div><div class="t5-cas"><i data-cas style="width:${hotovo ? 0 : 100}%"></i></div></div>`;
    return { karta, telo };
  }
  /** Body za otázku po odpovědi: velké číslo a z čeho se skládá */
  function vysledekOtazky(i: number) {
    const Q = G.kola[i], volba = G.ans[i], ok = volba === Q.win, b = G.br[i] || {};
    const odkaz = Q.src ? `Zdroj: ${Q.url ? `<a href="${Q.url}" target="_blank" rel="noopener">${Q.src}</a>` : Q.src}` : '';
    const zdroj = [Q.exact ? `Přesně ${Q.exact}` : '', odkaz].filter(Boolean).join(' · ');
    const radek = ok
      ? `<span class="t5-celkem">+${cislo(G.pts[i] || 0)}</span><span class="t5-rozpad">${b.zaklad != null ? `+${b.zaklad} správně · +${b.rychlost} rychlost${b.serie ? ` · +${b.serie} série ${b.n}×` : ''}` : 'Správně'}</span>`
      : `<span class="t5-celkem t5-celkem--ne">${volba === null ? 'Čas vypršel' : 'Vedle'} +0</span><span class="t5-rozpad">Správně: <b>${spravnaOdpoved(Q)}</b></span>`;
    return `<div class="t5-vysledek">${radek}</div><div class="t5-zdroj">${Q.vic ? `<b>${Q.vic}</b> ` : ''}${zdroj || '&nbsp;'}</div>`;
  }

  /* ---------- start (menu hry) ---------- */
  function kresliStart() {
    const p = nactiProfil(), u = uroven(p.skore), maRaz = (p.objev.top5 ?? []).length;
    const r = mulberry(seminko('hero' + DEN)), hrdinove = zamichej(STATY, r).slice(0, 3), poz = [[38, 4, -12], [56, -2, 8], [74, 6, -4]];
    const dnesHotovo = !!vysledekTop5(DEN), rozehrano = (G.ans.length > 0 || (G.u[G.i] ?? 0) > 0) && !hotovaHra();
    const tlacitka = G.trenink
      ? `<button class="t5-btn t5-btn--hlavni" data-a="hraj">${rozehrano ? `Pokračovat v tréninku · ${G.i + 1}/${KOLA}` : hotovaHra() ? 'Další trénink' : 'Hrát trénink'}</button>${dnesHotovo ? '<button class="t5-btn t5-btn--obrys" data-a="dnesni">Dnešní výsledek</button>' : ''}`
      : dnesHotovo
        ? `<button class="t5-btn t5-btn--hlavni" data-a="vysledek">Dnešní výsledek</button><button class="t5-btn t5-btn--obrys" data-a="trenink">Trénink</button>`
        : `<button class="t5-btn t5-btn--hlavni" data-a="hraj">${rozehrano ? `Pokračovat · otázka ${G.i + 1} z ${KOLA}` : 'Hrát'}</button>`;
    app.innerHTML = `<div class="t5-obr t5-obr--start"><div class="t5-karta t5-start__karta">${KARTA_VRST}<div class="t5-start__obsah"><div class="t5-start__razitka" aria-hidden="true">${hrdinove.map((it, i) => razitko(it, false, poz[i][2], `left:${poz[i][0]}%;top:${poz[i][1]}px;`)).join('')}</div><h2>Pětiboj</h2><p>Pět otázek denně, každá z jiné oblasti: historie, svět, příroda, sport, kultura, technika i nejnovější čísla. Rychlost a série přidávají body.</p></div></div>
      <div class="t5-start__tlacitka">${tlacitka}</div>
      <div class="t5-dnes" aria-label="Dnešní oblasti">${G.kola.map((Q, i) => `<div class="${stavTecky(Q, i)}">${mini(Q.ic)}<span>${Q.tag.split(' · ')[0]}</span></div>`).join('')}</div>
      <div class="t5-cisla"><div><b>#${CISLO}</b><span>${G.trenink ? 'trénink' : 'dnešní hra'}</span></div><div><b>${maRaz}/${pocetRazitek()}</b><span>razítek v pasu</span></div>${dlazdiceJa()}</div>
      <p class="t5-jak">Za správnou odpověď dostaneš razítko státu nebo kraje do Datového pasu. Body se připíšou i do celkového skóre všech her. Nová hra každý den o půlnoci.</p></div>`;
  }

  /* ---------- kolo ---------- */
  function kresliKolo() {
    const hotovo = G.ans[G.i] !== undefined;
    const { karta, telo } = otazka(G.i, hotovo);
    const zbyva = Math.max(0.5, CAS - (G.u[G.i] || 0));
    const spodek = hotovo
      ? `${vysledekOtazky(G.i)}<button class="t5-btn" data-a="dalsi">${G.i < KOLA - 1 ? 'Další otázka' : 'Výsledek'}${ik('dal', 20)}</button>`
      : `<p class="t5-napoveda"><b data-sekundy>${Math.ceil(zbyva)}</b> s<span> · ťukni na jednu z pěti možností</span><span class="t5-klavesy"> · klávesy 1–5</span></p>`;
    app.innerHTML = `<div class="t5-obr t5-obr--kolo"><div class="t5-lista">${tlZpet('Zpět do menu hry')}${tecky(G.i)}<div class="t5-lista__vpravo"><div class="t5-pill" data-pill><span data-skore>${cislo(G.zobrazeno)}</span>${NB}b.</div>${tlZvuk()}${tlCela()}</div></div>
      <div class="t5-stred">${karta}${telo}<div class="t5-spodek ${hotovo ? 'po' : ''}">${spodek}</div></div></div>`;
    if (hotovo) return;
    G.t0 = performance.now() - (G.u[G.i] || 0) * 1000;
    G.tik = Math.ceil(zbyva);
    const bar = $('[data-cas]')!, sek = $('[data-sekundy]');
    bar.style.width = `${(zbyva / CAS) * 100}%`;
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${zbyva}s linear`; bar.style.width = '0%'; }));
    G.casovac = window.setInterval(() => {
      const zb = CAS - (performance.now() - G.t0) / 1000, cele = Math.max(0, Math.ceil(zb));
      if (cele !== G.tik) { G.tik = cele; if (sek) sek.textContent = String(cele); if (cele <= 3 && cele > 0) { zvuk('tik'); sek?.parentElement?.classList.add('dochazi'); } }
      if (zb <= 0) odpovez(null);
    }, 100);
  }

  const pocitej = (el: HTMLElement | null, od: number, kam: number, ms: number) => {
    if (!el) return;
    if (RM) { el.textContent = cislo(kam); return; }
    const t0 = performance.now();
    const krok = (now: number) => { const p = Math.min(1, (now - t0) / ms), e = 1 - (1 - p) ** 3; el.textContent = cislo(Math.round(od + (kam - od) * e)); if (p < 1) requestAnimationFrame(krok); };
    requestAnimationFrame(krok);
  };
  const konfety = (el?: HTMLElement, n = 18) => {
    if (RM || !el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width * 0.4, cy = r.top + r.height / 2, barvy = ['#F08829', '#E8B04B', '#1B2A4A', '#E0664F', '#8FA7C4'];
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'); d.className = 't5-konfeta'; d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.style.background = barvy[i % barvy.length]; document.body.appendChild(d);
      const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * (n > 20 ? 160 : 90);
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist - 30}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => d.remove();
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
    G.ans[G.i] = id; G.nove = null; G.t0 = 0;
    let n = 0;
    if (ok) { n = serieOtazek(G.i); const b = { zaklad: 100, rychlost: Math.round((100 * Math.max(0, CAS - s)) / CAS), n, serie: n >= 2 ? Math.min(100, 25 * (n - 1)) : 0 }; G.br[G.i] = b; G.pts[G.i] = b.zaklad + b.rychlost + b.serie; }
    else { G.br[G.i] = {}; G.pts[G.i] = 0; }
    if (ok && !G.trenink && Q.raz && !mamRazitko(Q.raz)) { G.raz.push(Q.raz); G.nove = Q.raz; }
    ulozRozehranou();
    if (hotovaHra()) ulozVysledek();
    zvuk(ok ? 'ano' : id === null ? 'cas' : 'ne', n);
    if (G.nove) setTimeout(() => zvuk('razitko'), RM ? 0 : 520);
    const pred = G.zobrazeno;
    kresliKolo();
    const o = $('[data-moznosti]')!;
    o.classList.remove('done');
    o.querySelectorAll<HTMLElement>('.fill').forEach((f) => { const w = f.style.width; f.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = w; })); });
    requestAnimationFrame(() => o.classList.add('done'));
    const vEl = [...o.children].find((c) => (c as HTMLElement).dataset.id === Q.win) as HTMLElement | undefined;
    if (ok) { konfety(vEl); letiBody(vEl, G.pts[G.i], () => { zvuk('mince'); G.zobrazeno = skore(); pocitej($('[data-skore]'), pred, G.zobrazeno, 600); const p = $('[data-pill]'); if (p) { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); } }); }
    else G.zobrazeno = skore();
    ($('[data-a="dalsi"]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Po poslední odpovědi se výsledek uloží hned (i kdyby hráč stránku zavřel dřív, než klikne na Výsledek) */
  function ulozVysledek() {
    if (G.trenink || vysledekTop5(DEN)) return;
    const b = skore(), ok = G.kola.map((R, i) => G.ans[i] === R.win), z = Math.round(b / DO_SKORE);
    zapis({ hra: 'top5', skore: z, her: 1, spravne: ok.filter(Boolean).length, odpovedi: KOLA, cisla: { hry: 1, body: b }, rekordy: { rekord: b }, objev: G.raz });
    const r = vysledkyTop5(); r[DEN] = { b, ok, pts: G.pts, z, raz: G.raz, a: G.ans.slice(0, KOLA), br: G.br, k: klice() }; uloz(K_DNY, r); uloz(K_ROZEHRANA, null);
    oznamZmenu(); // přihlášenému hráči se výsledek uloží i k účtu
  }
  function dalsi() {
    if (G.i < KOLA - 1) { G.i++; G.zobrazeno = skore(); ulozRozehranou(); prejdi('kolo'); return; }
    prejdi('konec');
    const spravne = G.kola.filter((R, i) => G.ans[i] === R.win).length;
    zvuk(spravne === 5 ? 'perfekt' : 'konec');
    if (spravne === 5) konfety($('.t5-souhrn') ?? undefined, 40);
  }

  /* ---------- konec ---------- */
  const ctverce = () => G.kola.map((R, i) => (G.ans[i] === R.win ? '🟩' : '🟥')).join('');
  function kresliKonec() {
    const p = nactiProfil(), u = uroven(p.skore), sc = skore(), vysl = G.trenink ? null : vysledekTop5(DEN), spravne = G.kola.filter((R, i) => G.ans[i] === R.win).length;
    const ziskane = G.trenink ? [] : [...new Set(vysl?.raz ?? G.raz)].map((id) => VSE[id]).filter(Boolean);
    const titul = spravne === 5 ? 'Perfektní den!' : spravne >= 3 ? 'Dobrá práce' : 'Zítra to vyjde líp';
    const ser = serieTop5(), z = vysl ? vysl.z : Math.round(sc / DO_SKORE);
    const radky = G.kola.map((R, i) => { const ok = G.ans[i] === R.win; return `<button class="t5-recap__radek" data-a="prehled" data-i="${i}">${mini(R.ic)}<span class="t5-recap__text"><span>${R.q}</span><small class="${ok ? 'w' : 'l'}">${ok ? 'Správně' : G.ans[i] === null ? 'Čas vypršel, správně' : 'Správně bylo'}: ${spravnaOdpoved(R)}</small></span><b class="${ok ? 'w' : 'l'}">+${cislo(G.pts[i] || 0)}</b>${ik('dal', 18)}</button>`; }).join('');
    app.innerHTML = `<div class="t5-obr t5-obr--konec"><div class="t5-lista">${tlZpet('Zpět do menu hry')}${tecky(-1)}<div class="t5-lista__vpravo">${tlZvuk()}${tlCela()}</div></div>
      <div class="t5-stred">
      <div class="t5-karta t5-souhrn">${KARTA_VRST}<div class="t5-souhrn__obsah">
        <div class="t5-souhrn__hlava"><span class="hry-konec-maskot" data-konec-maskot></span><div class="t5-souhrn__nadpis"><h2>${titul}</h2><p>${G.trenink ? 'Trénink · do skóre se nepočítá' : `#${CISLO} · ${spravne} z ${KOLA} správně`}</p></div><div class="t5-skore"><span data-konec-skore>${RM ? cislo(sc) : 0}</span><small>b.</small></div></div>
        <div class="t5-souhrn__radek"><span class="t5-ctverce" aria-label="${spravne} z ${KOLA} správně">${ctverce()}</span>${ziskane.length ? `<span class="t5-souhrn__raz" title="Nová razítka do pasu">${ziskane.slice(0, 5).map((it, i) => razitko(it, false, i % 2 ? 7 : -7)).join('')}<small>+${ziskane.length} ${sklonuj(ziskane.length, 'razítko', 'razítka', 'razítek')}</small></span>` : ''}</div>
        ${G.trenink ? '' : `<div class="t5-souhrn__uroven"><span><b>+${cislo(z)}</b> do skóre všech her · úroveň ${u.cislo}</span><span class="hry-pruh"><i style="width:${(u.podil * 100).toFixed(1)}%"></i></span></div>`}
      </div></div>
      <div class="t5-recap"><p class="t5-recap__nadpis">Otázky · klepni a projdi si všechny možnosti</p>${radky}</div>
      <div class="t5-tlacitka"><button class="t5-btn t5-btn--hlavni" data-a="sdilej">${ik('sdilet', 19)}Sdílet výsledek</button><button class="t5-btn t5-btn--obrys" data-a="trenink">${G.trenink ? 'Další trénink' : 'Trénink'}</button></div>
      <div class="t5-dole"><button class="t5-odkaz" data-a="pas">${ik('pas', 17)}Datový pas · ${(p.objev.top5 ?? []).length}/${pocetRazitek()}</button><span>${ser && !G.trenink ? `${ser} ${sklonuj(ser, 'den', 'dny', 'dní')} v řadě · ` : ''}nová hra za <b data-odpocet>${odpocet(doPulnoci())}</b></span></div>
      ${dalsiHry('top5')}
      </div></div>`;
    if (!RM) pocitej($('[data-konec-skore]'), 0, sc, 1200);
    maskotNaKonci(app.querySelector<HTMLElement>('[data-konec-maskot]'), spravne / KOLA);
  }
  setInterval(() => { const el = $('[data-odpocet]'); if (el) el.textContent = odpocet(doPulnoci()); }, 1000);

  /* ---------- přehled otázek po dohrání ---------- */
  function kresliPrehled() {
    const i = G.p, { karta, telo } = otazka(i, true, true);
    app.innerHTML = `<div class="t5-obr t5-obr--prehled"><div class="t5-lista">${tlZpet('Zpět na výsledek')}${tecky(i, true)}<div class="t5-lista__vpravo"><span class="t5-pill t5-pill--male">${i + 1}/${KOLA}</span>${tlCela()}</div></div>
      <div class="t5-stred">${karta}${telo}<div class="t5-spodek po">${vysledekOtazky(i)}<div class="t5-listovani"><button class="t5-btn t5-btn--obrys" data-a="predchozi" ${i === 0 ? 'disabled' : ''} aria-label="Předchozí otázka">${ik('zpet', 20)}</button><button class="t5-btn" data-a="${i < KOLA - 1 ? 'nasledujici' : 'zpet'}">${i < KOLA - 1 ? `Další otázka${ik('dal', 20)}` : 'Zpět na výsledek'}</button></div></div></div></div>`;
  }
  function listuj(k: number) {
    const n = Math.max(0, Math.min(KOLA - 1, G.p + k));
    if (n === G.p) return;
    G.p = n; zvuk('list'); kresliPrehled();
    const s = $('.t5-stred');
    if (s && !RM) s.animate([{ opacity: 0, transform: `translateX(${Math.sign(k) * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }

  /* ---------- Datový pas (vrstva přes hru) ---------- */
  function otevriPas() {
    const moje = new Set(nactiProfil().objev.top5 ?? []);
    const el = document.createElement('div');
    el.className = 't5-vrstva'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Datový pas');
    el.innerHTML = `<div class="t5-vrstva__hlava"><div><h3>Datový pas</h3><p>${moje.size} z ${pocetRazitek()} razítek. Každá správná odpověď o státu nebo kraji přidá razítko.</p></div><button class="t5-kulate" data-a="zavrit" aria-label="Zavřít">${ik('zavrit', 19)}</button></div><div class="t5-pas"><div class="t5-pas__mrizka">${vsechnyRazitka().sort((a, b) => Number(moje.has(b.id)) - Number(moje.has(a.id))).map((it) => razitko(it, !moje.has(it.id))).join('')}</div></div>`;
    app.appendChild(el);
    requestAnimationFrame(() => el.classList.add('je-videt'));
    (el.querySelector('[data-a="zavrit"]') as HTMLElement).focus({ preventScroll: true });
  }
  const zavriPas = () => { const el = app.querySelector<HTMLElement>('.t5-vrstva'); if (!el) return false; el.remove(); return true; };

  /* ---------- ovládání ---------- */
  function zpet() {
    if (zavriPas()) return;
    zvuk('klik');
    if (G.faze === 'prehled') { prejdi('konec'); return; }
    if (cela) nastavCelou(false);
    prejdi('start');
  }
  app.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const o = t.closest<HTMLButtonElement>('.t5-m,.t5-dl'); if (o && !o.disabled && G.faze === 'kolo') { odpovez(o.dataset.id!); return; }
    const b = t.closest<HTMLElement>('[data-a]'); if (!b || (b as HTMLButtonElement).disabled) return;
    const a = b.dataset.a;
    if (a === 'hraj') {
      if (G.trenink && hotovaHra()) nova(true);
      if (G.i === 0) zaznam('hra-start', { hra: 'petiboj', rezim: G.trenink ? 'trenink' : 'denni-hra' }); // ne při pokračování rozehrané hry
      if (celaPref && !cela) nastavCelou(true);
      zvuk('start'); prejdi('kolo');
    }
    else if (a === 'dalsi') { zvuk('klik'); dalsi(); }
    else if (a === 'zpet') zpet();
    else if (a === 'zvuk') { nastavTicho(!jeTicho()); koren.querySelectorAll<HTMLElement>('[data-a="zvuk"]').forEach((x) => { x.outerHTML = tlZvuk(); }); zvuk('klik'); }
    else if (a === 'cela') { celaPref = !cela; uloz(K_CELA, celaPref); nastavCelou(!cela); }
    else if (a === 'trenink') { nova(true); zaznam('hra-start', { hra: 'petiboj', rezim: 'trenink' }); if (celaPref && !cela) nastavCelou(true); zvuk('start'); prejdi('kolo'); }
    else if (a === 'vysledek') { if (celaPref && !cela) nastavCelou(true); zvuk('klik'); prejdi('konec'); }
    else if (a === 'dnesni') { const f = nactiDnesni(); if (f !== 'start' && celaPref && !cela) nastavCelou(true); zvuk('klik'); prejdi(f); }
    else if (a === 'prehled') { const i = Number(b.dataset.i ?? 0); if (G.faze === 'prehled') listuj(i - G.p); else { G.p = i; zvuk('list'); prejdi('prehled'); } }
    else if (a === 'predchozi') listuj(-1);
    else if (a === 'nasledujici') listuj(1);
    else if (a === 'pas') { zvuk('klik'); otevriPas(); }
    else if (a === 'zavrit') zavriPas();
    else if (a === 'sdilej') {
      const txt = `Pětiboj #${CISLO} · ${cislo(skore())} b.\n${ctverce()}\ndatacesky.cz/hry/petiboj/`;
      const hotovo = () => { b.innerHTML = `${ik('sdilet', 19)}Zkopírováno`; };
      const zalozni = () => { if (app.querySelector('.t5-kopie')) return; const ta = document.createElement('textarea'); ta.className = 't5-kopie'; ta.value = txt; ta.readOnly = true; app.querySelector('.t5-stred')?.appendChild(ta); ta.select(); };
      const kopiruj = () => { try { navigator.clipboard.writeText(txt).then(hotovo, zalozni); } catch { zalozni(); } };
      // Na telefonu nabídka sdílení (WhatsApp, Instagram…), jinde zkopírování
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text: txt }).catch((err) => { if (err?.name !== 'AbortError') kopiruj(); });
      else kopiruj();
    }
  });
  // Přehled otázek: na telefonu přejetím prstem do strany
  let dotyk: { x: number; y: number } | null = null;
  app.addEventListener('touchstart', (e) => { dotyk = G.faze === 'prehled' ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (!dotyk) return;
    const dx = e.changedTouches[0].clientX - dotyk.x, dy = e.changedTouches[0].clientY - dotyk.y;
    dotyk = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) listuj(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.closest?.('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { if (zavriPas()) return; if (G.faze !== 'start') { e.preventDefault(); zpet(); } return; }
    if (G.faze === 'prehled') { if (e.key === 'ArrowLeft') listuj(-1); else if (e.key === 'ArrowRight') listuj(1); return; }
    if (G.faze !== 'kolo') return;
    const k = +e.key;
    if (k >= 1 && k <= 5 && G.ans[G.i] === undefined) odpovez(G.kola[G.i].opts[k - 1].id);
    else if (e.key === 'Enter' && G.ans[G.i] !== undefined && !(e.target as HTMLElement)?.closest?.('button')) dalsi();
  });

  // Start: dnešní hra hotová → výsledek (na telefonu rovnou přes celou obrazovku), rozehraná → menu s tlačítkem Pokračovat, jinak menu
  const prvni = nactiDnesni();
  if (prvni !== 'start' && celaPref) nastavCelou(true, false);
  prejdi(prvni);
  // Přihlášený hráč: výsledky se ukládají i k účtu (src/lib/ucet.ts). Když z jiného zařízení dorazí,
  // že je dnešní hra odehraná, menu se přepne na výsledek.
  spustUcet();
  addEventListener('dc-skore-nacteno', () => {
    if (G.faze !== 'start' || G.trenink) return;
    prejdi(nactiDnesni());
  });
  if (import.meta.env.DEV) (window as any).__top5 = { otazkyDne, postav, planDoDne, balik, G, kresli: () => prejdi(G.faze) };
}
