// Odznaky za úspěchy ve hrách. Počítají se jen z profilu v prohlížeči (src/lib/hry.ts), nikam se neposílají,
// takže po přihlášení na jiném zařízení se objeví samy, jakmile se stáhne skóre z účtu.
// Nový odznak = nová položka v ODZNAKY: kolik je potřeba (cil) a jak daleko hráč je (stav).
import type { Profil } from './hry';
import { jeEn } from './jazyk';

export type Odznak = {
  id: string;
  nazev: string;
  popis: string;
  en: { nazev: string; popis: string };
  cil: number;
  stav: (p: Profil) => number;
  ikona: string; // obsah <svg viewBox="0 0 24 24">
  barva: string;
};

const vlajkyHrane = (p: Profil) => {
  const v = p.hry.vlajky ?? {};
  return (v.bleskovky ?? 0) + (v.deskovky ?? 0) + (v.mapy ?? 0) + (v.vyzvy ?? 0) + (v.studovnyHotovo ?? 0) > 0;
};

export const ODZNAKY: Odznak[] = [
  { id: 'prvni', nazev: 'První hra', popis: 'Dohraj svou první hru.', en: { nazev: 'First game', popis: 'Finish your first game.' }, cil: 1, stav: (p) => p.her, barva: '#F08829',
    ikona: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h2a2 2 0 0 1 0 4h-2M7 5H5a2 2 0 0 0 0 4h2"/>' },
  { id: 'tri-dny', nazev: 'Tři dny v řadě', popis: 'Hraj tři dny po sobě.', en: { nazev: 'Three in a row', popis: 'Play three days in a row.' }, cil: 3, stav: (p) => p.den.nejdelsi, barva: '#E0664F',
    ikona: '<path d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-2 1-3 1-3s.5 2 2 2c0-3-1-5 1-7.5z"/><path d="M7 21h10"/>' },
  { id: 'tyden', nazev: 'Celý týden', popis: 'Hraj sedm dní po sobě.', en: { nazev: 'Full week', popis: 'Play seven days in a row.' }, cil: 7, stav: (p) => p.den.nejdelsi, barva: '#E0664F',
    ikona: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>' },
  { id: 'mesic', nazev: 'Měsíc s daty', popis: 'Hraj třicet dní po sobě.', en: { nazev: 'A month of data', popis: 'Play thirty days in a row.' }, cil: 30, stav: (p) => p.den.nejdelsi, barva: '#C0392B',
    ikona: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/><path d="M5 3 3 5M19 3l2 2"/>' },
  { id: 'stovka', nazev: 'Stovka', popis: '100 správných odpovědí.', en: { nazev: 'Hundred', popis: '100 correct answers.' }, cil: 100, stav: (p) => p.spravne, barva: '#1E9E91',
    ikona: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>' },
  { id: 'tisicovka', nazev: 'Tisícovka', popis: 'Nasbírej 1 000 bodů.', en: { nazev: 'Thousand', popis: 'Collect 1,000 points.' }, cil: 1000, stav: (p) => p.skore, barva: '#E8B04B',
    ikona: '<path d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>' },
  { id: 'vlajky-50', nazev: 'Sběratel vlajek', popis: 'Objev 50 států ve Vlajkách světa.', en: { nazev: 'Flag collector', popis: 'Discover 50 countries in World Flags.' }, cil: 50, stav: (p) => (p.objev.vlajky ?? []).length, barva: '#3B6FB6',
    ikona: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>' },
  { id: 'vlajky-197', nazev: 'Celý svět', popis: 'Objev všech 197 států.', en: { nazev: 'The whole world', popis: 'Discover all 197 countries.' }, cil: 197, stav: (p) => (p.objev.vlajky ?? []).length, barva: '#1B2A4A',
    ikona: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>' },
  { id: 'spojky-5', nazev: 'Mistr spojek', popis: 'Vyřeš pět Spojek.', en: { nazev: 'Link master', popis: 'Solve five Spojky puzzles.' }, cil: 5, stav: (p) => p.hry.spojky?.vyhry ?? 0, barva: '#E0664F',
    ikona: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' },
  { id: 'pas-25', nazev: 'Plný pas', popis: '25 razítek v Datovém pasu z Pětiboje.', en: { nazev: 'Full passport', popis: '25 stamps in the Pětiboj Data passport.' }, cil: 25, stav: (p) => (p.objev.top5 ?? []).length, barva: '#1B2A4A',
    ikona: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3.2"/><path d="M9 16h6"/>' },
  { id: 'album-10', nazev: 'Cestovatel časem', popis: '10 míst v albu hry Kde a kdy?', en: { nazev: 'Time traveller', popis: '10 places in the Kde a kdy? album.' }, cil: 10, stav: (p) => (p.objev.kdeakdy ?? []).length, barva: '#F08829',
    ikona: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>' },
  { id: 'vesmir', nazev: 'Až do vesmíru', popis: 'Doleť v Letem světem do vesmíru (510 bodů za den).', en: { nazev: 'Into space', popis: 'Reach space in Letem světem (510 points in a day).' }, cil: 510, stav: (p) => p.hry.letenky?.rekord ?? 0, barva: '#466F9E',
    ikona: '<path d="M12 3c3 2.2 4.400 5.400 4.400 9l-1.900 4h-5l-1.900-4C7.600 8.400 9 5.200 12 3z"/><circle cx="12" cy="9.800" r="1.600"/><path d="M7.700 12.500 5 15.500l1 3 3-2M16.300 12.500l2.700 3-1 3-3-2M12 18.500V21"/>' },
  { id: 'vsechny', nazev: 'Všestranný hráč', popis: 'Zahraj si všech pět her.', en: { nazev: 'All-rounder', popis: 'Play all five games.' }, cil: 5, barva: '#1E9E91',
    stav: (p) => [p.hry.spojky?.hry, p.hry.top5?.hry, p.hry.kdeakdy?.hry, p.hry.letenky?.hry].filter((x) => (x ?? 0) > 0).length + (vlajkyHrane(p) ? 1 : 0),
    ikona: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>' },
];

export type StavOdznaku = Odznak & { hodnota: number; ziskan: boolean; nazevT: string; popisT: string };

export function stavOdznaku(p: Profil): StavOdznaku[] {
  const en = jeEn();
  return ODZNAKY.map((o) => {
    const hodnota = Math.min(o.cil, Math.max(0, o.stav(p) || 0));
    return { ...o, hodnota, ziskan: hodnota >= o.cil, nazevT: en ? o.en.nazev : o.nazev, popisT: en ? o.en.popis : o.popis };
  });
}

/** Odznaky získané od posledního pohledu (pro oslavu). Pamatuje si je prohlížeč. */
export function noveOdznaky(p: Profil): StavOdznaku[] {
  const ted = stavOdznaku(p).filter((o) => o.ziskan);
  let videne: string[] = [];
  try { videne = JSON.parse(localStorage.getItem('hry_odznaky_videne') || '[]'); } catch {}
  const nove = ted.filter((o) => !videne.includes(o.id));
  try { localStorage.setItem('hry_odznaky_videne', JSON.stringify(ted.map((o) => o.id))); } catch {}
  return nove;
}

export const ikonaOdznaku = (o: Odznak, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${o.ikona}</svg>`;
