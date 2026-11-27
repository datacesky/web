// Uložené výsledky hry Kde a kdy? a výběr sady podle data. Bez mapy a knihoven, ať je může číst i rozcestník her.
import { dnes } from './vyzva';
import { SADY } from '../data/kdeakdy';

export const K_DNY = 'hra_kdeakdy_dny';
export const K_ROZEHRANA = 'hra_kdeakdy_rozehrana';
export const DO_SKORE = 1000; // do celkového skóre webu jde body / 1000, tedy nejvýš 50 za sadu

export type VysledekKola = { id: string; rok: number; rozdil: number; pRok: number; pMisto: number; d: number | null; srazka: number; celkem: number; tip?: [number, number] };
export type VysledekSady = { b: number; kola: VysledekKola[]; z: number };
export type Rozehrana = { den: string; i: number; kola: VysledekKola[] };

export const cti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
export const pis = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Sada platná pro daný den: poslední, která začala nejpozději ten den */
export function sadaDne(den = dnes()) {
  let s = SADY[0];
  for (const x of SADY) if (x.od <= den) s = x;
  return s;
}
export const vysledkyKdeAKdy = () => cti<Record<string, VysledekSady>>(K_DNY, {});
export const vysledekSady = (od: string) => vysledkyKdeAKdy()[od] ?? null;

