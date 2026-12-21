// Pětiboj: které otázky se dnes hrají. Bez kreslení a bez prohlížeče, ať jde výběr vyzkoušet na stovky dní dopředu
// (skripty/zkouska-petiboje.mjs). Otázky samotné staví src/lib/top5.ts.
//
// Pravidla: 5 otázek z 5 různých oblastí, nejvýš jedna o počtu obyvatel, nejvýš jedna „odkud je český výrobek“,
// aspoň jedna obrázková. Otázka z balíku (src/data/top5-balik.ts) se nezopakuje, dokud se nevystřídají ostatní.
//   den A: obrázek z balíku, 2 otázky z balíku, 2 z dat (jednu z nich nahradí aktuální otázka, když nějaká čeká)
//   den B: obrázek z dat, 3 otázky z balíku, 1 z dat
// Výběr se přehrává od ZACATEK, takže je pro všechny stejný a nic se neukládá na server.
import type { OtazkaBaliku } from '../data/top5-balik';
import { TEMATA, HLAVNI_MESTA, ZNACKY_MESTA, ZNACKY_FIRMY, FAKTA } from '../data/top5-otazky';

export const ZACATEK = '2026-12-22'; // první den nového výběru; do té doby (a když se balík nenačte) platí stareOtazky v top5.ts

/** Aktuální otázky jednoho měsíce (src/data/petiboj-aktualni/): od kdy do kdy se můžou objevit ve hře */
export type Aktualni = { vydani: string; od: string; do: string; otazky: (Omit<OtazkaBaliku, 'n' | 'ob'> & { id: string })[] };
export type Balik = { balik: OtazkaBaliku[]; aktualni: Aktualni[] };

/* ---------- náhoda podle data ---------- */
export function seminko(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export function mulberry(a: number) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const zamichej = <T,>(a0: T[], r: () => number) => { const a = a0.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const jeden = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];
export const denCislo = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
/** Zpátky z čísla dne na datum (denCislo zaokrouhluje poledne nahoru, proto minus půl dne) */
export const zCisla = (n: number) => new Date((n - 0.5) * 864e5).toISOString().slice(0, 10);

/* ---------- z čeho se vybírá ---------- */
// klic: b12 = otázka 12 z balíku, a:2026-12:inflace = aktuální, g:… = složená z dat; ukládá se k výsledku hráče
type Kus = { klic: string; ob: string; lide?: boolean; vyrobek?: boolean };
/** Krátký stálý kód textu, ať se klíče nezmění, když v seznamu přibude řádek */
export const kod = (s: string) => seminko(s).toString(36);
const LIDE = /obyvatel/i;
// Otázky z dat po skupinách. Skupina se losuje podle váhy, uvnitř skupiny se bere ta, která nebyla nejdéle.
const SKUPINY: { vaha: number; kusy: Kus[] }[] = [
  ...(['W', 'E', 'K'] as const).map((g) => ({ vaha: 3, kusy: TEMATA.filter((t) => t.g === g).map((t) => ({ klic: `g:tema:${g}-${t.k}`, ob: { W: 'Svět', E: 'Evropa', K: 'Česko' }[g], lide: t.k === 'obyv' })) })),
  { vaha: 1, kusy: [{ klic: 'g:mesta', ob: 'Česko', lide: true }, { klic: 'g:lide-mesto', ob: 'Česko', lide: true }, { klic: 'g:lide-stat', ob: 'Svět', lide: true }] },
  { vaha: 2, kusy: FAKTA.map((f) => ({ klic: `g:fakt:${kod(f.q)}`, ob: 'Česko', lide: LIDE.test(f.q) })) },
  { vaha: 2, kusy: Object.keys(HLAVNI_MESTA).map((k) => ({ klic: `g:hlavni:${k}`, ob: 'Svět' })) },
  { vaha: 2, kusy: ZNACKY_MESTA.map((z) => ({ klic: `g:znacka:${kod(z[0])}`, ob: 'Peníze', vyrobek: true })) },
  { vaha: 2, kusy: ZNACKY_FIRMY.map((z) => ({ klic: `g:firma:${kod(z[0])}`, ob: 'Peníze' })) },
];
const OBRAZKY_Z_DAT: Kus[] = ['obrysy', 'tvar', 'kraj-mesta', 'kraj'].map((k) => ({ klic: `g:${k}`, ob: 'Obrázky' }));

/* ---------- jeden den ---------- */
/** Kolikrát a kdy naposledy se otázka hrála */
export type Stav = Map<string, { n: number; den: number }>;
type Hra = { ob: Set<string>; lide: boolean; vyrobek: boolean };

function sestav(balik: OtazkaBaliku[], denA: boolean, den: number, stav: Stav, r: () => number, vynech?: Set<string>) {
  const hra: Hra = { ob: new Set(), lide: false, vyrobek: false };
  const jde = (x: Kus) => !hra.ob.has(x.ob) && !(x.lide && hra.lide) && !(x.vyrobek && hra.vyrobek);
  /** Z povolených ta, která byla nejmíňkrát; když už byly všechny, jen z těch, co jsou nejdéle pryč */
  const ber = (kusy: Kus[]): Kus | null => {
    let k = kusy.filter((x) => jde(x) && !vynech?.has(x.klic));
    if (!k.length) return null;
    const n = (x: Kus) => stav.get(x.klic)?.n ?? 0, min = Math.min(...k.map(n));
    k = k.filter((x) => n(x) === min);
    if (min > 0) k = k.sort((a, b) => stav.get(a.klic)!.den - stav.get(b.klic)!.den || (a.klic < b.klic ? -1 : 1)).slice(0, Math.max(1, Math.ceil(k.length / 3)));
    const x = jeden(k, r);
    stav.set(x.klic, { n: min + 1, den });
    hra.ob.add(x.ob); hra.lide ||= !!x.lide; hra.vyrobek ||= !!x.vyrobek;
    return x;
  };
  const zDat = (): Kus | null => {
    const s = SKUPINY.filter((g) => g.kusy.some(jde));
    let v = r() * s.reduce((a, g) => a + g.vaha, 0);
    const g = s.find((x) => (v -= x.vaha) < 0) ?? s[s.length - 1];
    return g ? ber(g.kusy) : null;
  };
  const kus = (o: OtazkaBaliku): Kus => ({ klic: 'b' + o.n, ob: o.ob, lide: o.lide, vyrobek: o.vyrobek });
  const texty = balik.filter((o) => o.ob !== 'Obrázky').map(kus), obrazky = balik.filter((o) => o.ob === 'Obrázky').map(kus);
  const data1 = zDat();
  const obr = ber(denA ? obrazky : OBRAZKY_Z_DAT) ?? ber(OBRAZKY_Z_DAT);
  const b = Array.from({ length: denA ? 2 : 3 }, () => ber(texty));
  // místo pro aktuální otázku; otázka z dat se vybere vždycky, ať se výběr nezmění podle toho, jestli aktuální zrovna je
  const data2 = denA ? zDat() : null;
  return { pevne: [data1, obr, ...b].filter((x): x is Kus => !!x).map((x) => x.klic), misto: data2?.klic ?? null };
}

/** Aktuální otázka na daný den (jen dny A). Každá se hraje jednou, novější vydání má přednost. */
function aktualniNaDen(vydani: Aktualni[], cil: number): string | null {
  const start = denCislo(ZACATEK), v = vydani.filter((x) => x.otazky.length).sort((a, b) => (a.od < b.od ? 1 : -1));
  if (!v.length) return null;
  const pouzite = new Set<string>();
  for (let d = Math.max(start, Math.min(...v.map((x) => denCislo(x.od)))); d <= cil; d++) {
    if ((d - start) % 2) continue;
    let dnesni: string | null = null;
    for (const x of v) {
      if (d < denCislo(x.od) || d > denCislo(x.do)) continue;
      const o = x.otazky.find((q) => !pouzite.has(`a:${x.vydani}:${q.id}`));
      if (o) { dnesni = `a:${x.vydani}:${o.id}`; break; }
    }
    if (dnesni) pouzite.add(dnesni);
    if (d === cil) return dnesni;
  }
  return null;
}

/** Klíče otázek pro každý den od ZACATEK do daného dne včetně */
export function planDoDne(b: Balik, datum: string): { den: string; klice: string[] }[] {
  const start = denCislo(ZACATEK), cil = denCislo(datum), stav: Stav = new Map(), out: { den: string; klice: string[] }[] = [];
  for (let d = start; d <= cil; d++) {
    const den = zCisla(d), denA = (d - start) % 2 === 0, r = mulberry(seminko('datacesky-petiboj-' + den));
    const { pevne, misto } = sestav(b.balik, denA, d, stav, r);
    const pate = denA ? aktualniNaDen(b.aktualni, d) ?? misto : null;
    out.push({ den, klice: zamichej(pate ? [...pevne, pate] : pevne, r) });
  }
  return out;
}

/** Trénink: náhodně podle stejných pravidel, bez otázek z dnešní hry a příštích dvou týdnů, ať nic neprozradí */
export function planTreninku(b: Balik, datum: string, stav: Stav, r: () => number): string[] {
  const od = denCislo(datum), dopredu = planDoDne(b, zCisla(od + 13)).slice(-14).flatMap((x) => x.klice).filter((k) => /^b/.test(k) || /^g:(fakt|hlavni|znacka|firma):/.test(k));
  const { pevne, misto } = sestav(b.balik, r() < 0.5, 0, stav, r, new Set(dopredu));
  return zamichej(misto ? [...pevne, misto] : pevne, r);
}
