// Stav hry Spojky v prohlížeči: výsledky, rozehrané hádanky, číslo dnešní hádanky a série.
// Zvlášť od src/lib/spojky.ts, aby rozcestník her (/hry/) nenačítal celou hru s ikonami.
import { HADANKY, EPOCHA, type HadankaSpojek } from '../data/spojky';
import { dnes } from './vyzva';

export type DruhTipu = 'obr' | 'slovo' | 'past' | 'tema';
export type Tip = { t: DruhTipu; g?: number; w?: string };

export const K_VYSL = 'hra_spojky_vysledky';
export const K_ROZ = 'hra_spojky_rozehrane';

/** Výsledek hádanky. d = den dohrání, ok = vyřešeno, ch = chyby, b = body ve hře, z = kolik šlo do skóre webu,
 *  n = použité nápovědy, p = pokusy (u každého slova index skupiny, např. „0012“), a = hráno z archivu */
export type VysledekSpojek = { d: string; ok: boolean; ch: number; b: number; z: number; n: Tip[]; p: string[]; a?: 1 };
export type Rozehrana = { poradi: string[]; nal: number[]; ch: number; p: string[]; n: Tip[]; zkus: string[] };

export const nacti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
export const uloz = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const denCislo = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 864e5);
export const cisloDne = (d: string) => denCislo(d) - denCislo(EPOCHA) + 1;
export const datumHadanky = (c: number) => new Date(Date.parse(EPOCHA + 'T12:00:00Z') + (c - 1) * 864e5).toISOString().slice(0, 10);
export const hadanka = (c: number): HadankaSpojek | null => HADANKY[c - 1] ?? null;
/** Číslo dnešní hádanky. Kdyby došla zásoba, ukáže se poslední připravená. */
export const dnesniCislo = () => Math.max(1, Math.min(cisloDne(dnes()), HADANKY.length));
export const hezkeDatum = (d: string) => { const [, m, den] = d.split('-').map(Number); return `${den}. ${m}.`; };

export const vysledkySpojek = () => nacti<Record<string, VysledekSpojek>>(K_VYSL, {});
export const vysledekSpojek = (c: number) => vysledkySpojek()[c] ?? null;
export const rozehrane = () => nacti<Record<string, Rozehrana>>(K_ROZ, {});

/** Dny, kdy na webu chyběla nová hádanka (31. 12. 2026 a 1. 1. 2027). Sérii nepřeruší ani neprodlouží. */
const VYPADEK = new Set(['2026-12-31', '2027-01-01']);
const vypadek = (c: number) => VYPADEK.has(datumHadanky(c));

/** Série: kolik dní v řadě (do dneška nebo včera) hráč dohrál hádanku toho dne v ten den */
export function serieSpojek() {
  const r = vysledkySpojek(), hrano = (c: number) => { const v = r[c]; return !!v && !v.a && v.d === datumHadanky(c); };
  let k = cisloDne(dnes()), n = 0;
  if (!hrano(k)) k--;
  while (k >= 1 && (hrano(k) || vypadek(k))) { if (hrano(k)) n++; k--; }
  return n;
}
export function statistikySpojek() {
  const r = Object.entries(vysledkySpojek()), hrano = new Set(r.filter(([c, v]) => !v.a && v.d === datumHadanky(+c)).map(([c]) => +c));
  let nej = 0, run = 0;
  for (let c = 1; c <= cisloDne(dnes()); c++) { if (vypadek(c)) continue; run = hrano.has(c) ? run + 1 : 0; nej = Math.max(nej, run); }
  const rozdeleni = [0, 0, 0, 0, 0]; // 0–3 chyby, poslední = nevyřešeno
  for (const [, v] of r) rozdeleni[v.ok ? Math.min(3, v.ch) : 4]++;
  return { hrano: r.length, vyreseno: r.filter(([, v]) => v.ok).length, serie: serieSpojek(), nejdelsi: nej, rozdeleni };
}

