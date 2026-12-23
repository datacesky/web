// Anglická verze grafů ze src/content/grafy: překlad je v bloku `en:` přímo v souboru grafu.
// Graf bez bloku `en` se na anglickém webu neukazuje (třeba Supermarkety, ty jsou jen česky).
import zemeEn from '../data/zeme-en.json';
import { jeEn } from './jazyk';

export const TEMA_EN: Record<string, string> = {
  'Peníze': 'Money',
  'Obyvatelstvo': 'Population',
  'Česko vs. svět': 'Czechia vs. the World',
  'Historie': 'History',
  'Kultura': 'Culture',
  'Sport': 'Sport',
  'Mapy': 'Maps',
  'Cestování': 'Travel',
};

export const maAnglictinu = (g: { data: any }) => !!g.data.en;

// Data grafu v jazyku stránky. Kategorie „Česko“ zůstává (podle ní se zvýrazňuje řádek Česka).
export function lokalizujGraf<T extends Record<string, any>>(data: T): T {
  const en = data.en;
  if (!jeEn() || !en) return data;
  const kat = (k?: string) => (k && k !== 'Česko' ? en.kategorie?.[k] ?? k : k);
  return {
    ...data,
    titul: en.titul,
    perex: en.perex,
    titulHledani: en.titulHledani,
    popisHledani: en.popisHledani,
    tema: TEMA_EN[data.tema] ?? data.tema,
    serie: en.serie ?? data.serie,
    zdroj: en.zdroj ?? data.zdroj,
    jednotka: en.jednotka ?? data.jednotka,
    popisGrafu: en.popisGrafu ?? data.popisGrafu,
    metodika: en.metodika ?? data.metodika,
    barvy: data.barvy && Object.fromEntries(Object.entries(data.barvy).map(([k, v]) => [kat(k), v])),
    polozky: data.polozky.map((p: any, i: number) => ({ ...p, nazev: en.polozky?.[i] ?? p.nazev, cele: en.cele?.[i] ?? p.cele, popis: en.popisy?.[i] ?? p.popis, kategorie: kat(p.kategorie) })),
  };
}

const ZDROJE_EN: Record<string, string> = { 'ČSÚ': 'Czech Statistical Office' };
const REFERENCE_EN: Record<string, string> = { 'Průměr EU': 'EU average' };

// Časová řada ze src/data/grafy/*.json: názvy zemí podle kódu země, průměr EU, zdroj
export function lokalizujRadu<T extends Record<string, any>>(rada: T): T {
  if (!jeEn()) return rada;
  const en = zemeEn as Record<string, string>;
  return {
    ...rada,
    zdroj: String(rada.zdroj).replace(/ČSÚ/g, ZDROJE_EN['ČSÚ']),
    zeme: Object.fromEntries(Object.entries(rada.zeme).map(([k, z]: [string, any]) => [k, { ...z, nazev: k === 'CZE' ? 'Czechia' : en[k] ?? z.nazev }])),
    ...(rada.reference ? { reference: { ...rada.reference, nazev: REFERENCE_EN[rada.reference.nazev] ?? rada.reference.nazev } } : {}),
  };
}
