// Výpočty pro Historické okénko, společné pro server (první vykreslení stránky) i prohlížeč (posuvník po letech).
import { STAVY, VLADCI, OSOBY, UDALOSTI, OBYVATELE, RODY, MISTA, MESTA_NA_MAPE, SOUSEDE, ROK_OD, ROK_DO, type Stav, type Vladce } from '../data/historie-cas';

export type Projekce = { l0: number; f0: number; x0: number; y0: number; mer: number };

// Lambertova azimutální stejnoplochá projekce, stejná jako ve skriptu skripty/historie_atlas.py
export function promitni(p: Projekce, lon: number, lat: number): [number, number] {
  const r = Math.PI / 180;
  const l0 = p.l0 * r, f0 = p.f0 * r, l = lon * r, f = lat * r;
  const k = Math.sqrt(2 / (1 + Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l - l0)));
  const x = k * Math.cos(f) * Math.sin(l - l0);
  const y = -k * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l - l0));
  return [(x - p.x0) * p.mer, (y - p.y0) * p.mer];
}

export const omez = (rok: number) => Math.min(ROK_DO, Math.max(ROK_OD, Math.round(rok)));

export function stavProRok(rok: number): Stav {
  let s = STAVY[0];
  for (const x of STAVY) if (x.od <= rok) s = x;
  return s;
}

// Hlavní vládce roku: z těch, kdo v roce vládli, ten, kdo nastoupil nejpozději (v roce změny už nový)
export function vladciProRok(rok: number): { hlavni: Vladce | null; vedlejsi: Vladce | null } {
  const v = VLADCI.filter((x) => x.od <= rok && x.do >= rok);
  const hlavni = v.filter((x) => !x.vedlejsi).reduce<Vladce | null>((a, b) => (!a || b.od >= a.od ? b : a), null);
  const vedlejsi = v.find((x) => x.vedlejsi) ?? null;
  return { hlavni, vedlejsi };
}

// Roky vlády pro zobrazení (skutečný začátek a konec, pole od a do řídí jen mapu)
export const roky = (v: Vladce) => v.vlada ?? (v.do > ROK_DO ? `${v.od}–dosud` : v.do === v.od ? String(v.od) : `${v.od}–${v.do}`);

// Obyvatelé: mezi dvěma odhady oba (ať u roku 1355 nesvítí číslo z roku 1200), jinak poslední známé číslo
export function obyvateleProRok(rok: number) {
  let i = 0;
  OBYVATELE.forEach((x, k) => { if (x.rok <= rok) i = k; });
  const o = OBYVATELE[i], dalsi = OBYVATELE[i + 1];
  return o.odhad && dalsi?.odhad && rok > o.rok ? [o, dalsi] : [o];
}

export const udalostiProRok = (rok: number) => UDALOSTI
  .filter((u) => u.od <= rok && (u.do ?? u.od) >= rok)
  .sort((a, b) => priorita(a.typ) - priorita(b.typ) || a.od - b.od);
const PORADI = ['valka', 'mor', 'hladomor', 'bitva', 'povoden', 'pozar', 'krize', 'politika', 'kultura', 'veda', 'stavba', 'sport'];
const priorita = (typ: string) => PORADI.indexOf(typ);

export const osobyProRok = (rok: number) => OSOBY.filter((o) => o.od <= rok && o.do >= rok);
export const mestaProRok = (rok: number) => MESTA_NA_MAPE.filter((m) => m.od <= rok && m.do >= rok).map((m) => m.m);
export const sousedeProRok = (rok: number, stav: Stav) => {
  const vlastni = new Set(stav.popisky.map((p) => p.t));
  return SOUSEDE.filter((s) => s.od <= rok && s.do >= rok && !vlastni.has(s.t));
};

// Čísla obyvatel: „2,8 – 3,3 mil.“, „680 tis.“, „10 524 167“
export function cisloObyvatel(o: { od: number; do?: number; odhad: boolean }): string {
  const f = (n: number) => {
    if (!o.odhad) return new Intl.NumberFormat('cs-CZ').format(n).replace(/\s/g, ' ');
    if (n >= 1_000_000) return (Math.round(n / 100_000) / 10).toLocaleString('cs-CZ');
    return String(Math.round(n / 1000));
  };
  const jednotka = (n: number) => (!o.odhad ? '' : n >= 1_000_000 ? ' mil.' : ' tis.');
  if (o.do) {
    const stejna = (o.od >= 1_000_000) === (o.do >= 1_000_000);
    return stejna ? `${f(o.od)} – ${f(o.do)}${jednotka(o.do)}` : `${f(o.od)}${jednotka(o.od)} – ${f(o.do)}${jednotka(o.do)}`;
  }
  return `${f(o.od)}${jednotka(o.od)}`;
}

// Úseky časové osy: souvislé období jednoho rodu (podle hlavních vládců), mezery jako slovanská knížectví
export function useky(): { od: number; do: number; rod: string }[] {
  const out: { od: number; do: number; rod: string }[] = [];
  for (let r = ROK_OD; r <= ROK_DO; r++) {
    const v = vladciProRok(r).hlavni;
    const rod = v?.rod ?? (r < 833 ? 'slovane' : r < 895 ? 'mojmirovci' : 'slovane');
    const posl = out[out.length - 1];
    if (posl && posl.rod === rod) posl.do = r;
    else out.push({ od: r, do: r, rod });
  }
  return out;
}

// Milníky pro tlačítka ‹ › a přehrávání: změny území a začátky událostí
export function milniky(): number[] {
  const m = new Set<number>([...STAVY.map((s) => s.od), ...UDALOSTI.map((u) => u.od)]);
  return [...m].filter((r) => r >= ROK_OD && r <= ROK_DO).sort((a, b) => a - b);
}

// Přímý odkaz na článek na české Wikipedii: mezery jako podtržítka, zbytek zakódovaný (závorky a tečky zůstávají čitelné)
export const wikiUrl = (titul: string) => `https://cs.wikipedia.org/wiki/${encodeURIComponent(titul.trim().replace(/ +/g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':')}`;

export const inicialy = (jmeno: string) => {
  const slova = jmeno.replace(/^sv\.\s*/, '').replace(/\./g, '. ').split(/\s+/)
    .filter((s) => /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(s) && !/^[IVXL]+\.?$/.test(s));
  return (slova.length > 1 ? slova[0][0] + slova[slova.length - 1][0] : (slova[0] ?? jmeno).slice(0, 2)).toUpperCase();
};

export { RODY, MISTA };
