// Hra Spojky (/hry/spojky/): 16 slov, najdi 4 skupiny po čtyřech. Česká obdoba Connections z New York Times.
// Každý den jedna hádanka, pro všechny stejná, mění se o půlnoci (Praha). Hádanky jsou v src/data/spojky.ts.
// Zhruba každý třetí den je hádanka malinko lehčí (hadanka.lehci), hráčům se to neoznačuje.
// Skupiny jsou seřazené podle obtížnosti 0–3 a mají barvy hořčicová, tyrkysová, modrá, korálová a vlastní ikonu.
// Hráč má 4 chyby. Když se trefí do tří slov ze čtyř, hra mu řekne „o jedno vedle“. Stejnou čtveřici nejde zkusit dvakrát.
// Nápovědy (každá jednou, stojí body): obrázek skupiny, jedno obarvené slovo, označené chytáky, téma skupiny.
// Body: za skupinu 100/150/200/250, za každou nevyužitou chybu při vyřešení 75, minus nápovědy. Nejvíc 1000.
// Do celkového skóre webu jde body / DO_SKORE. Archiv (starší hádanky) se počítá taky, ale do žebříčku má denní limit
// (LIMITY.spojky v src/lib/hry.ts), ať si nikdo nenahraje celý archiv za jeden den.
// Ukládá se do prohlížeče: výsledky (K_VYSL, klíč = číslo hádanky) a rozehrané hádanky (K_ROZ).
import type { HadankaSpojek } from '../data/spojky';
import {
  K_VYSL, K_ROZ, type DruhTipu, type Tip, type VysledekSpojek, type Rozehrana, nacti, uloz, cisloDne, datumHadanky, hadanka, dnesniCislo, hezkeDatum,
  vysledkySpojek, vysledekSpojek, rozehrane, serieSpojek, statistikySpojek,
} from './spojky-stav';
export { dnesniCislo, vysledekSpojek, serieSpojek, statistikySpojek } from './spojky-stav';
import { IKONY_SPOJEK } from '../data/spojky-ikony';
import { nactiProfil, zapis, uroven, cislo, sklonuj, zapniFullscreen, vypniFullscreen, jeFullscreen, oznamZmenu } from './hry';
import { spustUcet } from './ucet';
import { dnes, doPulnoci, odpocet } from './vyzva';
import { zvuk, jeTicho, nastavTicho } from './zvuky';
import { zaznam } from './mereni';
import { dlazdiceJa, maskotNaKonci, dalsiHry } from './hra-spolecne';

export const CHYB = 4;
export const BODY_SKUPINA = [100, 150, 200, 250];
export const BODY_ZIVOT = 75;
export const DO_SKORE = 20; // do celkového skóre webu jde body / 20, tedy nejvýš 50 za hádanku
export const BARVY = ['#E8B04B', '#1E9E91', '#3F7FBF', '#E0664F'];
const NAZVY_BAREV = ['nejlehčí', 'lehčí', 'těžší', 'nejtěžší'];

/** Nápovědy v pořadí, v jakém jsou v nabídce. Každou jde použít jednou. */
export const TIPY: { t: DruhTipu; nazev: string; popis: string; cena: number }[] = [
  { t: 'obr', nazev: 'Obrázek', popis: 'Ikona jedné skupiny, bez slov', cena: 50 },
  { t: 'slovo', nazev: 'Jedno slovo', popis: 'Obarví slovo z jedné skupiny', cena: 75 },
  { t: 'past', nazev: 'Chytáky', popis: 'Označí slova, co sedí do víc skupin', cena: 75 },
  { t: 'tema', nazev: 'Téma', popis: 'Prozradí název jedné skupiny', cena: 100 },
];
const cenaTipu = (t: DruhTipu) => TIPY.find((x) => x.t === t)!.cena;

const K_CELA = 'hra_spojky_cela';

/* ---------- náhodnost podle čísla hádanky (pořadí slov je pro všechny stejné) ---------- */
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
/** Výchozí pořadí: zamíchané tak, aby v žádném řádku nebyla celá jedna skupina */
function vychoziPoradi(c: number, H: HadankaSpojek) {
  const r = mulberry(seminko('datacesky-spojky-' + c)), sk = (w: string) => H.skupiny.findIndex((s) => s.slova.includes(w));
  for (let pokus = 0; pokus < 50; pokus++) {
    const a = zamichej(H.skupiny.flatMap((s) => s.slova), r);
    let ok = true;
    for (let i = 0; i < 16 && ok; i += 4) { const g = sk(a[i]); if ([1, 2, 3].every((j) => sk(a[i + j]) === g)) ok = false; }
    if (ok) return a;
  }
  return zamichej(H.skupiny.flatMap((s) => s.slova), r);
}

/* ---------- ikony ---------- */
const IKONY: Record<string, string> = {
  zpet: '<path d="M15 6l-6 6l6 6"/>',
  vol: '<path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/>',
  voloff: '<path d="M15 8a5 5 0 0 1 1.912 4.934m-1.377 2.602a5 5 0 0 1 -.535 .464"/><path d="M17.7 5a9 9 0 0 1 2.362 11.086m-1.676 2.299a9 9 0 0 1 -.686 .615"/><path d="M9.069 5.054l.431 -.554a.8 .8 0 0 1 1.5 .5v2m0 4v8a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l1.294 -1.664"/><path d="M3 3l18 18"/>',
  celaZap: '<path d="M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5"/>',
  celaVyp: '<path d="M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5"/>',
  zavrit: '<path d="M6 6l12 12 M18 6L6 18"/>',
  michat: '<path d="M18 4l3 3l-3 3"/><path d="M18 20l3 -3l-3 -3"/><path d="M3 7h3a5 5 0 0 1 5 5a5 5 0 0 0 5 5h5"/><path d="M21 7h-5a4.98 4.98 0 0 0 -3 1m-4 8a4.98 4.98 0 0 1 -3 1h-3"/>',
  zarovka: '<path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7"/><path d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3"/><path d="M9.7 17l4.6 0"/>',
  archiv: '<path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12"/><path d="M16 3v4"/><path d="M8 3v4"/><path d="M4 11h16"/><path d="M8 15h2v2h-2z"/>',
  graf: '<path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/>',
  fajfka: '<path d="M5 12l5 5l10 -10"/>',
  lista: '<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2"/><path d="M9 7h6"/><path d="M9 11h6"/><path d="M9 15h4"/>',
  obr: '<path d="M15 8h.01"/><path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12"/><path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"/><path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"/>',
  slovo: '<path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0"/><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>',
  past: '<path d="M12 9v4"/><path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0"/><path d="M12 16h.01"/>',
  tema: '<path d="M4 7v-2h16v2"/><path d="M9 20h6"/><path d="M12 5v15"/>',
};
const ik = (k: string, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[k]}</svg>`;
const ikSkupiny = (nazev: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY_SPOJEK[nazev] ?? IKONY.lista}</svg>`;

// Jemné vrstevnice v tmavé kartě (stejný motiv jako Pětiboj)
const vrstevnice = (w: number, h: number, st: [number, number][], n: number, krok: number) => {
  let d = '';
  for (const [cx, cy] of st) for (let i = 1; i <= n; i++) {
    const r = i * krok, b = 18;
    let p = '';
    for (let k = 0; k <= b; k++) { const a = (k / b) * Math.PI * 2, rr = r * (1 + 0.08 * Math.sin(a * 3 + i) + 0.05 * Math.cos(a * 5 - i)); p += `${k ? 'L' : 'M'}${(cx + Math.cos(a) * rr * 1.25).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }
    d += p + 'Z';
  }
  return `<svg class="sp-vrst" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${d}"/></svg>`;
};
const KARTA_VRST = vrstevnice(500, 260, [[430, 30], [30, 250]], 10, 22);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ilustrace do menu: mřížka 4×4, horní řádek už spojený do skupiny, tři vybrané dlaždice se lehce pohupují */
const ilustrace = () => {
  const vybrane = ['1-1', '2-3', '3-0'];
  let s = `<rect x="4" y="4" width="152" height="30" rx="9" fill="${BARVY[0]}"/><rect x="52" y="13" width="56" height="5" rx="2.5" fill="#1B2A4A" opacity=".75"/><rect x="38" y="22" width="84" height="4" rx="2" fill="#1B2A4A" opacity=".4"/>`;
  for (let r = 1; r <= 3; r++) for (let k = 0; k < 4; k++) {
    const i = vybrane.indexOf(`${r}-${k}`), sel = i >= 0, x = 4 + k * 39, y = 4 + r * 38;
    s += `<g class="${sel ? 'bob' : ''}" style="${sel ? `animation-delay:${i * 0.45}s` : ''}"><rect x="${x}" y="${y}" width="35" height="30" rx="8" fill="${sel ? '#F2EDE3' : 'rgba(242,237,227,.14)'}"/><rect x="${x + 9}" y="${y + 13}" width="17" height="4" rx="2" fill="${sel ? '#1B2A4A' : 'rgba(242,237,227,.35)'}"/></g>`;
  }
  return `<svg class="sp-il" viewBox="-10 -10 180 172" aria-hidden="true"><circle cx="80" cy="76" r="86" fill="url(#sp-zare)"/>${s}</svg>`;
};

export function spust(koren: HTMLElement) {
  const app = koren.querySelector<HTMLElement>('[data-sp-app]')!;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DNES = dnesniCislo();
  type Faze = 'start' | 'hra' | 'konec';
  type Stav = {
    faze: Faze; c: number; H: HadankaSpojek; poradi: string[]; vyber: string[]; nal: number[]; ch: number; p: string[]; n: Tip[]; zkus: string[];
    zamek: boolean; archiv: boolean; zobrazeno: number;
  };
  const G = {} as Stav;
  const $ = (s: string) => koren.querySelector<HTMLElement>(s);
  const skupinaSlova = (w: string) => G.H.skupiny.findIndex((s) => s.slova.includes(w));
  const hotovo = () => G.nal.length === 4 || G.ch >= CHYB;
  const vyhra = () => G.nal.length === 4 && G.ch < CHYB;
  const bodySkupin = () => G.nal.reduce((a, g) => a + BODY_SKUPINA[g], 0);
  const bodyZivoty = () => (vyhra() ? (CHYB - G.ch) * BODY_ZIVOT : 0);
  const bodyTipy = () => G.n.reduce((a, t) => a + cenaTipu(t.t), 0);
  const body = () => Math.max(0, bodySkupin() + bodyZivoty() - bodyTipy());
  const bodyPrubezne = () => Math.max(0, bodySkupin() - bodyTipy());
  const maTip = (t: DruhTipu) => G.n.some((x) => x.t === t);
  /** Slova, která jsou v některé skupině jako chyták */
  const chytaky = () => new Set(G.H.skupiny.flatMap((s) => s.pasti ?? []));
  const lzeTipovat = () => !hotovo() && G.nal.length < 3 && !G.zamek;

  /** Načte hádanku: hotová → výsledek, rozehraná → pokračuje, jinak čistá */
  function nacist(c: number): Faze {
    const H = hadanka(c)!;
    Object.assign(G, { c, H, vyber: [], nal: [], ch: 0, p: [], n: [], zkus: [], zamek: false, archiv: c !== DNES, zobrazeno: 0 });
    G.poradi = vychoziPoradi(c, H);
    const v = vysledekSpojek(c);
    if (v) {
      // z uložených pokusů se dopočítá, které skupiny hráč našel sám
      const nal: number[] = [];
      for (const k of v.p) if (k.split('').every((x) => x === k[0])) nal.push(+k[0]);
      Object.assign(G, { nal, ch: v.ch, p: v.p, n: v.n ?? [], poradi: [] });
      return 'konec';
    }
    const r = rozehrane()[c];
    if (r && r.poradi?.length + r.nal.length * 4 === 16) Object.assign(G, { poradi: r.poradi, nal: r.nal, ch: r.ch, p: r.p, n: r.n ?? [], zkus: r.zkus ?? [] });
    G.zobrazeno = bodyPrubezne();
    return 'start';
  }
  function ulozRozehranou() {
    const r = rozehrane();
    if (hotovo()) delete r[G.c];
    else r[G.c] = { poradi: G.poradi, nal: G.nal, ch: G.ch, p: G.p, n: G.n, zkus: G.zkus };
    uloz(K_ROZ, Object.keys(r).length ? r : null);
  }
  function ulozVysledek() {
    if (vysledekSpojek(G.c)) return;
    const b = body(), z = Math.round(b / DO_SKORE), ok = vyhra();
    zapis({ hra: 'spojky', skore: z, her: 1, spravne: G.nal.length, odpovedi: 4, cisla: { hry: 1, vyhry: ok ? 1 : 0, body: b }, rekordy: { rekord: b }, ...(G.archiv ? { limit: 'spojky' } : {}) });
    const r = vysledkySpojek();
    r[G.c] = { d: dnes(), ok, ch: G.ch, b, z, n: G.n, p: G.p, ...(G.archiv ? { a: 1 as const } : {}) };
    uloz(K_VYSL, r);
    ulozRozehranou();
    oznamZmenu(); // přihlášenému hráči se výsledek uloží i k účtu
  }

  /* celá obrazovka: na telefonu rovnou při startu, jinak tlačítkem (stejně jako Pětiboj) */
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

  function prejdi(f: Faze) {
    G.faze = f;
    koren.classList.toggle('hraje', f !== 'start');
    zavriVrstvu();
    ({ start: kresliStart, hra: kresliHru, konec: kresliKonec })[f]();
    if (!cela) requestAnimationFrame(() => {
      const r = koren.getBoundingClientRect(), h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hlavicka-vyska')) || 64;
      if (f !== 'start' ? Math.abs(r.top - h) > 24 : r.top < 0) scrollTo({ top: scrollY + r.top - (f !== 'start' ? h : h + 8), behavior: RM ? 'auto' : 'smooth' });
    });
  }

  /* ---------- společné kousky ---------- */
  const tlZpet = (popis: string) => `<button class="sp-kulate" data-a="zpet" aria-label="${popis}" title="${popis}">${ik('zpet', 21)}</button>`;
  const tlZvuk = () => `<button class="sp-kulate" data-a="zvuk" aria-pressed="${!jeTicho()}" aria-label="${jeTicho() ? 'Zapnout zvuk' : 'Vypnout zvuk'}">${ik(jeTicho() ? 'voloff' : 'vol', 19)}</button>`;
  const tlCela = () => `<button class="sp-kulate sp-kulate--cela" data-a="cela" aria-pressed="${cela}" aria-label="${cela ? 'Ukončit celou obrazovku' : 'Hra na celou obrazovku'}">${ik(cela ? 'celaVyp' : 'celaZap', 19)}</button>`;
  const stitek = () => `<span class="sp-cislo">#${G.c}${G.archiv ? ` <small>${hezkeDatum(datumHadanky(G.c))}</small>` : ''}</span>`;
  const pruhSkupiny = (g: number, prehled = false, trida = '') => {
    const S = G.H.skupiny[g];
    return `<div class="sp-skup l${g} ${trida}" data-skup="${g}" style="--sb:${BARVY[g]}"><span class="sp-skup__ik">${ikSkupiny(S.ikona)}</span><div class="sp-skup__txt"><b>${esc(S.nazev)}</b><span>${S.slova.map(esc).join(', ')}</span>${prehled && S.proc ? `<small>${esc(S.proc)}</small>` : ''}${prehled && S.pasti?.length ? `<small class="sp-past">Chyták: ${S.pasti.map(esc).join(', ')}</small>` : ''}</div></div>`;
  };
  function dlazdice(w: string) {
    const sel = G.vyber.includes(w), tip = G.n.find((t) => t.t === 'slovo' && t.w === w), past = maTip('past') && chytaky().has(w);
    const popis = [w, tip ? 'nápověda: patří do jedné ze skupin' : '', past ? 'chyták, sedí do víc skupin' : ''].filter(Boolean).join(', ');
    return `<button class="sp-dl ${sel ? 'sel' : ''} ${tip ? 'tipnute' : ''} ${past ? 'chytak' : ''}" data-w="${esc(w)}" aria-pressed="${sel}" aria-label="${esc(popis)}" style="--n:${[...w].length}${tip ? `;--tb:${BARVY[tip.g!]}` : ''}"><span>${esc(w)}</span>${past ? `<i class="sp-dl__past" aria-hidden="true">!</i>` : ''}${tip ? '<i class="sp-dl__tip" aria-hidden="true"></i>' : ''}</button>`;
  }
  /** Všechna slova na desce stejně velkým písmem: velikost se řídí nejdelším slovem, ať se vejde celé na jeden řádek
      (dlouhá česká slova jako NOSOROŽEC). Dřív měla každá dlaždice vlastní velikost a deska působila neklidně. */
  function prizpusobPismo() {
    const spany = [...app.querySelectorAll<HTMLElement>('.sp-dl span')];
    if (!spany.length) return;
    const dl = spany[0].parentElement!, max = Math.min(21, dl.clientHeight * 0.26);
    let velikost = max;
    spany.forEach((s) => {
      const sirka = s.parentElement!.clientWidth - 10;
      s.style.fontSize = max + 'px';
      const w = s.scrollWidth;
      if (w > sirka) velikost = Math.min(velikost, (max * sirka) / w);
    });
    const v = Math.max(9, velikost).toFixed(2) + 'px';
    spany.forEach((s) => (s.style.fontSize = v));
  }
  const pozorovatel = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => prizpusobPismo()) : null;
  const ctverce = (p: string[]) => p.map((k) => `<span class="sp-pokus">${k.split('').map((g) => `<i style="background:${BARVY[+g]}"></i>`).join('')}</span>`).join('');

  /* ---------- menu ---------- */
  function kresliStart() {
    const p = nactiProfil(), u = uroven(p.skore), ser = serieSpojek();
    const v = vysledekSpojek(G.c), roz = !v && (G.nal.length > 0 || G.ch > 0 || G.n.length > 0);
    const hlavni = v
      ? `<button class="sp-btn sp-btn--hlavni" data-a="vysledek">${G.archiv ? 'Výsledek' : 'Dnešní výsledek'}</button>`
      : `<button class="sp-btn sp-btn--hlavni" data-a="hraj">${roz ? `Pokračovat · ${G.nal.length}/4 skupiny` : G.archiv ? `Hrát #${G.c}` : 'Hrát'}</button>`;
    app.innerHTML = `<div class="sp-obr sp-obr--start">
      <div class="sp-karta sp-start__karta">${KARTA_VRST}${ilustrace()}<div class="sp-start__obsah"><h2>Spojky<span>.</span></h2><p>16 slov, 4 skupiny po čtyřech. Najdi, co je spojuje. Pozor, některá slova se hodí do víc skupin.</p></div></div>
      <div class="sp-start__tlacitka">${hlavni}${G.archiv ? '<button class="sp-btn sp-btn--obrys" data-a="dnesni">Zpět na dnešní hádanku</button>' : ''}<div class="sp-dvojice"><button class="sp-btn sp-btn--obrys" data-a="archiv">${ik('archiv', 19)}Archiv</button><button class="sp-btn sp-btn--obrys" data-a="statistiky">${ik('graf', 19)}Statistiky</button></div></div>
      <div class="sp-cisla"><div><b>#${G.c}</b><span>${G.archiv ? 'z archivu' : 'dnešní hádanka'}</span></div><div><b>${ser}</b><span>${sklonuj(ser, 'den', 'dny', 'dní')} v řadě</span></div>${dlazdiceJa()}</div>
      <div class="sp-legenda" aria-label="Barvy skupin podle obtížnosti">${BARVY.map((b, i) => `<span><i style="background:${b}"></i>${NAZVY_BAREV[i]}</span>`).join('')}</div>
      <p class="sp-jak">Vyber čtyři slova a odešli. Máš ${CHYB} chyby. Když se zasekneš, vezmi si nápovědu: obrázek, jedno slovo, chytáky nebo téma. Body se připíšou do celkového skóre všech her, nová hádanka je každý den o půlnoci.</p>
    </div>`;
  }

  /* ---------- hra ---------- */
  const plocha = () => `${G.nal.map((g) => pruhSkupiny(g)).join('')}${G.poradi.map(dlazdice).join('')}`;
  /** Odkryté nápovědy ke skupinám (obrázek, téma) jako štítky pod plochou */
  function napovedy() {
    const sk = [...new Set(G.n.filter((t) => t.t === 'obr' || t.t === 'tema').map((t) => t.g!))];
    if (!sk.length) return '';
    return `<div class="sp-tipy">${sk.map((g) => {
      const obr = G.n.some((t) => t.t === 'obr' && t.g === g), tema = G.n.some((t) => t.t === 'tema' && t.g === g);
      return `<span class="${G.nal.includes(g) ? 'hotovo' : ''}" style="--sb:${BARVY[g]}">${obr ? `<i class="sp-tipy__ik">${ikSkupiny(G.H.skupiny[g].ikona, 18)}</i>` : ''}<span>${tema ? `<b>${esc(G.H.skupiny[g].nazev)}</b>` : 'Najdi skupinu k obrázku'}</span></span>`;
    }).join('')}</div>`;
  }
  const chybyHtml = () => `<span class="sp-chyby" aria-label="Zbývá ${CHYB - G.ch} ${sklonuj(CHYB - G.ch, 'pokus', 'pokusy', 'pokusů')}">Chyby<span>${Array.from({ length: CHYB }, (_, i) => `<i class="${i < G.ch ? 'pryc' : ''}"></i>`).join('')}</span></span>`;
  const tlNapoveda = () => { const zbyva = TIPY.filter((t) => !maTip(t.t)).length; return `<button class="sp-napoveda" data-a="napoveda" ${lzeTipovat() && zbyva ? '' : 'disabled'}>${ik('zarovka', 17)}Nápověda<small>${zbyva}/${TIPY.length}</small></button>`; };
  function kresliHru() {
    app.innerHTML = `<div class="sp-obr sp-obr--hra"><div class="sp-lista">${tlZpet('Zpět do menu hry')}${stitek()}<div class="sp-lista__vpravo"><div class="sp-pill" data-pill><i></i><span data-skore>${cislo(G.zobrazeno)}</span> b.</div>${tlZvuk()}${tlCela()}</div></div>
      <div class="sp-stred">
        <div class="sp-plocha-obal"><div class="sp-plocha" data-plocha role="group" aria-label="Slova">${plocha()}</div><div class="sp-hlaska" data-hlaska aria-live="assertive"></div></div>
        <div class="sp-info" data-info>${chybyHtml()}${tlNapoveda()}</div>
        <div data-tipy>${napovedy()}</div>
        <div class="sp-ovladani"><button class="sp-btn sp-btn--obrys" data-a="michat" aria-label="Zamíchat slova">${ik('michat', 19)}<span>Zamíchat</span></button><button class="sp-btn sp-btn--obrys" data-a="zrusit" ${G.vyber.length ? '' : 'disabled'}>Zrušit výběr</button><button class="sp-btn sp-btn--hlavni" data-a="odeslat" ${G.vyber.length === 4 ? '' : 'disabled'}>Odeslat</button></div>
      </div></div>`;
    prizpusobPismo();
    pozorovatel?.disconnect();
    const pl = $('[data-plocha]'); if (pl) pozorovatel?.observe(pl);
  }
  /** Překreslí jen plochu a ovládání; dlaždice, které se pohnuly, doklouzají na nové místo (FLIP) */
  function obnovPlochu(animuj = true) {
    const pl = $('[data-plocha]');
    if (!pl) return;
    const pred = new Map<string, DOMRect>();
    if (animuj && !RM) pl.querySelectorAll<HTMLElement>('[data-w]').forEach((el) => pred.set(el.dataset.w!, el.getBoundingClientRect()));
    pl.innerHTML = plocha();
    prizpusobPismo();
    if (animuj && !RM) pl.querySelectorAll<HTMLElement>('[data-w]').forEach((el) => {
      const a = pred.get(el.dataset.w!); if (!a) return;
      const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    obnovOvladani();
  }
  function obnovOvladani() {
    const n = G.vyber.length;
    const od = $('[data-a="odeslat"]') as HTMLButtonElement | null, zr = $('[data-a="zrusit"]') as HTMLButtonElement | null;
    if (od) od.disabled = n !== 4 || G.zamek;
    if (zr) zr.disabled = n === 0 || G.zamek;
    const np = $('[data-info] [data-a="napoveda"]'); if (np) np.outerHTML = tlNapoveda();
    const info = $('[data-info] .sp-chyby'); if (info) info.outerHTML = chybyHtml();
    const tipy = $('[data-tipy]'); if (tipy) tipy.innerHTML = napovedy();
  }
  let hlaskaCas = 0;
  function hlaska(text: string) {
    const el = $('[data-hlaska]'); if (!el) return;
    el.textContent = text; el.classList.remove('je-videt'); void el.offsetWidth; el.classList.add('je-videt');
    clearTimeout(hlaskaCas); hlaskaCas = window.setTimeout(() => el.classList.remove('je-videt'), 1700);
  }
  const pocitej = (el: HTMLElement | null, od: number, kam: number, ms: number) => {
    if (!el) return;
    if (RM) { el.textContent = cislo(kam); return; }
    const t0 = performance.now();
    const krok = (now: number) => { const p = Math.min(1, (now - t0) / ms), e = 1 - (1 - p) ** 3; el.textContent = cislo(Math.round(od + (kam - od) * e)); if (p < 1) requestAnimationFrame(krok); };
    requestAnimationFrame(krok);
  };
  function obnovBody() {
    const nove = bodyPrubezne(), el = $('[data-skore]');
    if (nove === G.zobrazeno) return;
    pocitej(el, G.zobrazeno, nove, 600);
    G.zobrazeno = nove;
    const pill = $('[data-pill]'); if (pill && !RM) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }
  }
  const konfety = (el?: Element | null, n = 18) => {
    if (RM || !el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'); d.className = 'sp-konfeta'; d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.style.background = BARVY[i % 4]; document.body.appendChild(d);
      const a = Math.random() * Math.PI * 2, dist = 50 + Math.random() * (n > 20 ? 170 : 100);
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist - 30}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => d.remove();
    }
  };

  function vyberSlovo(w: string) {
    if (G.zamek || hotovo()) return;
    const i = G.vyber.indexOf(w);
    if (i >= 0) G.vyber.splice(i, 1);
    else if (G.vyber.length < 4) G.vyber.push(w);
    else return;
    zvuk('klik');
    const el = app.querySelector<HTMLElement>(`[data-w="${CSS.escape(w)}"]`);
    if (el) { el.classList.toggle('sel', G.vyber.includes(w)); el.setAttribute('aria-pressed', String(G.vyber.includes(w))); if (!RM && G.vyber.includes(w)) el.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
    obnovOvladani();
  }
  const vybraneEl = () => G.vyber.map((w) => app.querySelector<HTMLElement>(`[data-w="${CSS.escape(w)}"]`)).filter(Boolean) as HTMLElement[];
  const cekej = (ms: number) => new Promise((r) => setTimeout(r, RM ? 0 : ms));
  /** Správná čtveřice: dlaždice se postupně otočí a ukážou barvu skupiny */
  const otoc = (els: HTMLElement[], g: number) => Promise.all(els.map((el, i) => new Promise<void>((hotovo) => {
    if (RM) { hotovo(); return; }
    setTimeout(() => {
      el.animate([{ transform: 'perspective(500px) rotateX(0)' }, { transform: 'perspective(500px) rotateX(90deg)' }], { duration: 140, easing: 'ease-in' }).onfinish = () => {
        el.classList.remove('sel'); el.classList.add('odhaleno'); el.style.setProperty('--fb', BARVY[g]); if (g === 0) el.style.color = '#1B2A4A';
        el.animate([{ transform: 'perspective(500px) rotateX(-90deg)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }).onfinish = () => hotovo();
      };
    }, i * 90);
  })));

  async function odeslat() {
    if (G.zamek || G.vyber.length !== 4 || hotovo()) return;
    const klic = [...G.vyber].sort().join('|');
    if (G.zkus.includes(klic)) { zvuk('klik'); hlaska('Tohle už jsi zkoušel'); return; }
    G.zamek = true; obnovOvladani();
    // dlaždice postupně poskočí v pořadí, v jakém jsou na ploše
    const els = vybraneEl().sort((a, b) => G.poradi.indexOf(a.dataset.w!) - G.poradi.indexOf(b.dataset.w!));
    if (!RM) els.forEach((el, i) => el.animate([{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }], { duration: 240, delay: i * 70, easing: 'ease-in-out' }));
    await cekej(els.length * 70 + 200);
    const kody = G.vyber.map(skupinaSlova), pocty = [0, 0, 0, 0];
    kody.forEach((g) => pocty[g]++);
    G.p.push(kody.join(''));
    const nej = Math.max(...pocty);
    if (nej === 4) {
      await otoc(els, kody[0]);
      await cekej(160);
      await najdi(kody[0]);
    } else {
      G.ch++; G.zkus.push(klic);
      zvuk('ne');
      if (!RM) els.forEach((el) => el.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 360, easing: 'ease-in-out' }));
      if (nej === 3) hlaska('O jedno vedle!');
      else if (G.ch < CHYB) hlaska(G.ch === CHYB - 1 ? 'Poslední pokus' : 'Vedle');
      ulozRozehranou();
      obnovOvladani();
      const tecka = app.querySelectorAll<HTMLElement>('.sp-chyby i')[G.ch - 1];
      if (tecka && !RM) tecka.animate([{ transform: 'scale(1.6)', background: '#E0664F' }, { transform: 'scale(.85)' }], { duration: 420, easing: 'ease-out' });
      await cekej(380);
      if (G.ch >= CHYB) { await prohra(); return; }
    }
    G.zamek = false; obnovOvladani();
  }
  async function najdi(g: number, auto = false) {
    G.nal.push(g);
    const S = G.H.skupiny[g];
    G.poradi = G.poradi.filter((w) => !S.slova.includes(w));
    G.vyber = [];
    zvuk('ano', G.nal.length);
    obnovPlochu();
    const pruh = app.querySelector<HTMLElement>(`[data-skup="${g}"]`);
    if (pruh && !RM) pruh.animate([{ transform: 'scale(.92)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    obnovBody();
    ulozRozehranou();
    if (G.nal.length === 3 && !auto) {
      // poslední čtveřice už je jasná, dosadí se sama
      await cekej(650);
      const zbyva = [0, 1, 2, 3].find((x) => !G.nal.includes(x))!;
      G.p.push(String(zbyva).repeat(4));
      G.vyber = [...G.poradi];
      obnovPlochu(false);
      await otoc(vybraneEl(), zbyva);
      await cekej(160);
      await najdi(zbyva, true);
      return;
    }
    if (G.nal.length === 4) await vyhrano();
  }
  async function vyhrano() {
    ulozVysledek();
    await cekej(500);
    konfety($('[data-plocha]'), 40);
    zvuk(G.ch === 0 && !G.n.length ? 'perfekt' : 'konec');
    await cekej(1100);
    G.zamek = false;
    prejdi('konec');
  }
  async function prohra() {
    G.vyber = [];
    obnovPlochu(false);
    ulozVysledek();
    zvuk('konec');
    hlaska('Došly pokusy');
    // zbylé skupiny se odkryjí jedna po druhé
    const zbyle = [0, 1, 2, 3].filter((x) => !G.nal.includes(x));
    const odkryte = [...G.nal];
    for (const g of zbyle) {
      await cekej(700);
      odkryte.push(g);
      const pl = $('[data-plocha]'); if (!pl) break;
      const zbyvaSlov = G.poradi.filter((w) => !odkryte.some((x) => G.H.skupiny[x].slova.includes(w)));
      pl.innerHTML = `${odkryte.map((x) => pruhSkupiny(x, false, G.nal.includes(x) ? '' : 'odkryta')).join('')}${zbyvaSlov.map(dlazdice).join('')}`;
      prizpusobPismo();
      const pruh = pl.querySelector<HTMLElement>(`[data-skup="${g}"]`);
      if (pruh && !RM) pruh.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
    }
    await cekej(1300);
    G.zamek = false;
    prejdi('konec');
  }

  /* ---------- nápovědy ---------- */
  function nabidkaTipu() {
    if (!lzeTipovat()) return;
    zavriVrstvu();
    const bezPasti = !G.poradi.some((w) => chytaky().has(w));
    const el = document.createElement('div');
    el.className = 'sp-tipmenu-obal';
    el.innerHTML = `<div class="sp-tipmenu" role="dialog" aria-modal="true" aria-label="Nápověda">
      <div class="sp-tipmenu__hlava"><div><h3>Nápověda</h3><p>Každou můžeš použít jednou, body se odečtou.</p></div><button class="sp-kulate" data-a="zavrit-tipy" aria-label="Zavřít">${ik('zavrit', 19)}</button></div>
      <div class="sp-tipmenu__mrizka">${TIPY.map((t) => {
        const pouzito = maTip(t.t), nelze = pouzito || (t.t === 'past' && bezPasti);
        return `<button class="sp-tip ${pouzito ? 'pouzito' : ''}" data-a="tip" data-t="${t.t}" ${nelze ? 'disabled' : ''}><span class="sp-tip__ik">${ik(pouzito ? 'fajfka' : t.t, 22)}</span><b>${t.nazev}</b><small>${pouzito ? 'použito' : t.t === 'past' && bezPasti ? 'dnes tu žádné nejsou' : t.popis}</small><em>−${t.cena} b.</em></button>`;
      }).join('')}</div></div>`;
    app.appendChild(el);
    requestAnimationFrame(() => el.classList.add('je-videt'));
    (el.querySelector('.sp-tip:not([disabled])') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function pouzijTip(t: DruhTipu) {
    if (!lzeTipovat() || maTip(t)) return;
    const nenalezene = [0, 1, 2, 3].filter((x) => !G.nal.includes(x));
    const g = nenalezene[0];
    if (t === 'obr' || t === 'tema') G.n.push({ t, g });
    else if (t === 'slovo') {
      // slovo z nejlehčí nenalezené skupiny, které není chyták, ať nápověda nemate
      const past = chytaky(), S = G.H.skupiny[g];
      const w = S.slova.find((x) => !past.has(x) && G.poradi.includes(x)) ?? S.slova.find((x) => G.poradi.includes(x))!;
      G.n.push({ t, g, w });
    } else {
      if (!G.poradi.some((w) => chytaky().has(w))) return;
      G.n.push({ t });
    }
    zvuk('list');
    zavriVrstvu();
    ulozRozehranou();
    obnovPlochu(false);
    obnovBody();
    if (!RM) {
      if (t === 'slovo') app.querySelector<HTMLElement>('.sp-dl.tipnute')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      if (t === 'past') app.querySelectorAll<HTMLElement>('.sp-dl__past').forEach((x, i) => x.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 380, delay: i * 80, easing: 'ease-out', fill: 'backwards' }));
      if (t === 'obr' || t === 'tema') app.querySelector<HTMLElement>('.sp-tipy > span:last-child')?.animate([{ transform: 'translateY(8px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }
  }

  /* ---------- konec ---------- */
  function kresliKonec() {
    const v = vysledekSpojek(G.c), b = v ? v.b : body(), ok = v ? v.ok : vyhra();
    const p = nactiProfil(), u = uroven(p.skore), ser = serieSpojek();
    const titul = !ok ? 'Tentokrát ne' : G.ch === 0 && !G.n.length ? 'Bez jediné chyby!' : G.ch <= 1 ? 'Skvělé!' : 'Vyřešeno';
    const popis = [`#${G.c}`, ok ? `${G.ch} ${sklonuj(G.ch, 'chyba', 'chyby', 'chyb')}` : `${G.nal.length} ze 4 skupin`, G.n.length ? `${G.n.length} ${sklonuj(G.n.length, 'nápověda', 'nápovědy', 'nápověd')}` : ''].filter(Boolean).join(' · ');
    const rozpis = [`skupiny ${cislo(bodySkupin())}`, bodyZivoty() ? `+ chyby navíc ${cislo(bodyZivoty())}` : '', bodyTipy() ? `− nápovědy ${cislo(bodyTipy())}` : ''].filter(Boolean).join(' ');
    const poradiSkupin = [...G.nal, ...[0, 1, 2, 3].filter((x) => !G.nal.includes(x))];
    const z = v ? v.z : Math.round(b / DO_SKORE);
    app.innerHTML = `<div class="sp-obr sp-obr--konec"><div class="sp-lista">${tlZpet('Zpět do menu hry')}${stitek()}<div class="sp-lista__vpravo">${tlZvuk()}${tlCela()}</div></div>
      <div class="sp-stred">
      <div class="sp-karta sp-souhrn">${KARTA_VRST}<div class="sp-souhrn__obsah">
        <div class="sp-souhrn__hlava"><span class="hry-konec-maskot" data-konec-maskot></span><div class="sp-souhrn__nadpis"><h2>${titul}</h2><p>${popis}</p></div><div class="sp-skore"><span data-konec-skore>${RM ? cislo(b) : 0}</span><small>b.</small></div></div>
        <p class="sp-rozpis">${rozpis}</p>
        <div class="sp-souhrn__pokusy" aria-label="Tvoje pokusy">${ctverce(G.p)}</div>
        <div class="sp-souhrn__uroven"><span><b>+${cislo(z)}</b> do skóre všech her${G.archiv ? ' · archiv má do žebříčku denní limit' : ''} · ${u.nazev}, úroveň ${u.cislo}</span><span class="hry-pruh"><i style="width:${(u.podil * 100).toFixed(1)}%"></i></span></div>
      </div></div>
      <div class="sp-recap"><p class="sp-recap__nadpis">Řešení</p>${poradiSkupin.map((g) => pruhSkupiny(g, true, G.nal.includes(g) ? '' : 'nenalezena')).join('')}</div>
      <div class="sp-dvojice"><button class="sp-btn sp-btn--obrys" data-a="archiv">${ik('archiv', 19)}Archiv</button><button class="sp-btn sp-btn--obrys" data-a="statistiky">${ik('graf', 19)}Statistiky</button></div>
      ${G.archiv ? '<button class="sp-btn sp-btn--hlavni" data-a="dnesni">Dnešní hádanka</button>' : ''}
      <div class="sp-dole"><span>${ser ? `${ser} ${sklonuj(ser, 'den', 'dny', 'dní')} v řadě · ` : ''}nová hádanka za <b data-odpocet>${odpocet(doPulnoci())}</b></span></div>
      ${dalsiHry('spojky')}
      </div></div>`;
    if (!RM) pocitej($('[data-konec-skore]'), 0, b, 1100);
    maskotNaKonci(app.querySelector<HTMLElement>('[data-konec-maskot]'), !ok ? 0.1 : G.ch <= 1 ? 1 : 0.5);
  }
  setInterval(() => { const el = $('[data-odpocet]'); if (el) el.textContent = odpocet(doPulnoci()); }, 1000);

  /* ---------- vrstvy: archiv a statistiky ---------- */
  function otevriVrstvu(nazev: string, popis: string, obsah: string) {
    zavriVrstvu();
    const el = document.createElement('div');
    el.className = 'sp-vrstva'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', nazev);
    el.innerHTML = `<div class="sp-vrstva__hlava"><div><h3>${nazev}</h3><p>${popis}</p></div><button class="sp-kulate" data-a="zavrit" aria-label="Zavřít">${ik('zavrit', 19)}</button></div><div class="sp-vrstva__telo">${obsah}</div>`;
    app.appendChild(el);
    requestAnimationFrame(() => el.classList.add('je-videt'));
    (el.querySelector('[data-a="zavrit"]') as HTMLElement).focus({ preventScroll: true });
  }
  function zavriVrstvu() {
    let bylo = false;
    app.querySelectorAll<HTMLElement>('.sp-vrstva, .sp-tipmenu-obal').forEach((el) => { el.remove(); bylo = true; });
    return bylo;
  }
  function archiv() {
    const vys = vysledkySpojek(), roz = rozehrane(), n = DNES;
    const polozky = Array.from({ length: n }, (_, i) => n - i).map((c) => {
      const v = vys[c], r = roz[c];
      const stav = v ? (v.ok ? `<span class="ok">${ik('fajfka', 14)}${v.ch ? `${v.ch} ${sklonuj(v.ch, 'chyba', 'chyby', 'chyb')}` : 'bez chyby'}</span>` : '<span class="ne">nevyřešeno</span>') : r ? `<span class="roz">rozehráno ${r.nal.length}/4</span>` : '<span>nehráno</span>';
      return `<button class="sp-arch ${c === G.c ? 'cur' : ''}" data-a="hadanka" data-c="${c}"><b>#${c}</b><small>${c === n ? 'dnes' : hezkeDatum(datumHadanky(c))}</small>${stav}</button>`;
    }).join('');
    otevriVrstvu('Archiv', `Všech ${n} ${sklonuj(n, 'hádanka', 'hádanky', 'hádanek')}. Starší si můžeš zahrát kdykoli, body z archivu jdou do žebříčku jen do denního limitu.`, `<div class="sp-archiv">${polozky}</div>`);
  }
  function statistiky() {
    const s = statistikySpojek(), max = Math.max(1, ...s.rozdeleni);
    const radky = ['0 chyb', '1 chyba', '2 chyby', '3 chyby', 'nevyřešeno'].map((t, i) => `<div class="sp-roz"><span>${t}</span><span class="sp-roz__pruh"><i class="${i === 4 ? 'l' : ''}" style="width:${Math.max(6, (s.rozdeleni[i] / max) * 100)}%">${s.rozdeleni[i]}</i></span></div>`).join('');
    otevriVrstvu('Statistiky', 'Hádanky, které jsi dohrál na tomhle zařízení (nebo v účtu, když jsi přihlášený).', `<div class="sp-stat"><div><b>${s.hrano}</b><span>odehráno</span></div><div><b>${s.hrano ? Math.round((s.vyreseno / s.hrano) * 100) : 0} %</b><span>vyřešeno</span></div><div><b>${s.serie}</b><span>série dní</span></div><div><b>${s.nejdelsi}</b><span>nejdelší série</span></div></div><p class="sp-recap__nadpis">Kolik chyb při vyřešení</p><div class="sp-rozdeleni">${radky}</div>`);
  }

  /* ---------- ovládání ---------- */
  function zpet() {
    if (zavriVrstvu()) return;
    if (G.zamek) return;
    zvuk('klik');
    if (cela) nastavCelou(false);
    prejdi('start');
  }
  function otevriHadanku(c: number) {
    const f = nacist(c);
    zvuk('klik');
    if (f === 'konec') { if (celaPref && !cela) nastavCelou(true); prejdi('konec'); }
    else prejdi('start');
  }
  app.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.classList.contains('sp-tipmenu-obal')) { zvuk('klik'); zavriVrstvu(); return; }
    const d = t.closest<HTMLButtonElement>('.sp-dl'); if (d && G.faze === 'hra') { vyberSlovo(d.dataset.w!); return; }
    const b = t.closest<HTMLElement>('[data-a]'); if (!b || (b as HTMLButtonElement).disabled) return;
    const a = b.dataset.a;
    if (a === 'hraj') {
      // měření jen při startu nové hádanky, ne při pokračování rozehrané
      if (!G.nal.length && !G.ch && !G.n.length && !G.p.length) zaznam('hra-start', { hra: 'spojky', rezim: G.archiv ? 'archiv' : 'denni-hra' });
      if (celaPref && !cela) nastavCelou(true); zvuk('start'); prejdi('hra');
    }
    else if (a === 'vysledek') { if (celaPref && !cela) nastavCelou(true); zvuk('klik'); prejdi('konec'); }
    else if (a === 'odeslat') odeslat();
    else if (a === 'zrusit') { if (G.zamek) return; G.vyber = []; zvuk('klik'); app.querySelectorAll('.sp-dl.sel').forEach((x) => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); }); obnovOvladani(); }
    else if (a === 'michat') { if (G.zamek || hotovo()) return; G.poradi = zamichej(G.poradi, Math.random); zvuk('list'); obnovPlochu(); ulozRozehranou(); }
    else if (a === 'napoveda') { zvuk('klik'); nabidkaTipu(); }
    else if (a === 'tip') pouzijTip(b.dataset.t as DruhTipu);
    else if (a === 'zavrit-tipy') { zvuk('klik'); zavriVrstvu(); }
    else if (a === 'zpet') zpet();
    else if (a === 'zvuk') { nastavTicho(!jeTicho()); koren.querySelectorAll<HTMLElement>('[data-a="zvuk"]').forEach((x) => { x.outerHTML = tlZvuk(); }); zvuk('klik'); }
    else if (a === 'cela') { celaPref = !cela; uloz(K_CELA, celaPref); nastavCelou(!cela); }
    else if (a === 'archiv') { zvuk('klik'); archiv(); }
    else if (a === 'statistiky') { zvuk('klik'); statistiky(); }
    else if (a === 'zavrit') { zvuk('klik'); zavriVrstvu(); }
    else if (a === 'hadanka') otevriHadanku(Number(b.dataset.c));
    else if (a === 'dnesni') otevriHadanku(DNES);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement)?.closest?.('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { if (zavriVrstvu()) return; if (G.faze !== 'start') { e.preventDefault(); zpet(); } return; }
    if (G.faze === 'hra' && e.key === 'Enter' && G.vyber.length === 4 && !(e.target as HTMLElement)?.closest?.('.sp-dl,[data-a]:not([data-a="odeslat"])')) { e.preventDefault(); odeslat(); }
  });
  addEventListener('pagehide', () => { if (G.faze === 'hra' && !hotovo()) ulozRozehranou(); });

  // Start: dnešní hádanka hotová → výsledek, jinak menu (s tlačítkem Pokračovat, když je rozehraná)
  const prvni = nacist(DNES);
  if (prvni === 'konec' && celaPref) nastavCelou(true, false);
  prejdi(prvni);
  spustUcet();
  addEventListener('dc-skore-nacteno', () => {
    if (G.faze !== 'start' || G.archiv) return;
    prejdi(nacist(DNES));
  });
}
