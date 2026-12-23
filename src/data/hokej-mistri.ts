// Mistři nejvyšší hokejové soutěže po sezonách, 1936/37 až 2025/26 (stránka /zebricky/hokejove-tituly/).
// Zdroj: 90.hokej.cz (oficiální web k 90 letům ligy, přehled sestavil a ověřil historik Ondřej Zamazal), staženo 23. 12. 2026.
// Porovnáno s přehledy na Wikipedii a hokejzpravy.cz: liší se jen válečné ročníky, které jinde do součtů nepočítají.
// Počítá se stejně jako na webu ligy: válečné ročníky 1939/40–1943/44 ano, Rudá hvězda a ZKL Brno patří Kometě.
// Nová sezona = nový řádek na konec MISTRI. rok = rok, kdy sezona skončila. jmeno = tehdejší název klubu, když se liší.

// zkratka = nápis na puku, který stránka ukáže místo chybějícího loga (public/loga/hokej/{id}.webp, viz skripty/loga_hokej.py)
// barva = podklad vlajky, vzatá z loga klubu (u červených o stupeň tmavší, ať je bílý text dobře čitelný); bez ní je vlajka tmavě modrá
export type Klub = { nazev: string; kratce?: string; zkratka: string; barva?: string; mesto: string; dnes: 'extraliga' | '1. liga' | 'Slovensko' | 'zaniklý' };
export const KLUBY: Record<string, Klub> = {
  kometa: { nazev: 'Kometa Brno', kratce: 'Kometa', zkratka: 'KOM', barva: '#06428A', mesto: 'Brno', dnes: 'extraliga' },
  jihlava: { nazev: 'Dukla Jihlava', kratce: 'Jihlava', zkratka: 'JIH', barva: '#5A061E', mesto: 'Jihlava', dnes: '1. liga' },
  ltc: { nazev: 'LTC Praha', kratce: 'LTC', zkratka: 'LTC', mesto: 'Praha', dnes: 'zaniklý' },
  sparta: { nazev: 'Sparta Praha', kratce: 'Sparta', zkratka: 'SPA', barva: '#661E2A', mesto: 'Praha', dnes: 'extraliga' },
  pardubice: { nazev: 'Pardubice', zkratka: 'PCE', barva: '#C60612', mesto: 'Pardubice', dnes: 'extraliga' },
  trinec: { nazev: 'Třinec', zkratka: 'TŘI', barva: '#B00610', mesto: 'Třinec', dnes: 'extraliga' },
  vsetin: { nazev: 'Vsetín', zkratka: 'VSE', barva: '#125A4E', mesto: 'Vsetín', dnes: '1. liga' },
  kladno: { nazev: 'Kladno', zkratka: 'KLA', barva: '#1E2A4E', mesto: 'Kladno', dnes: 'extraliga' },
  slavia: { nazev: 'Slavia Praha', kratce: 'Slavia', zkratka: 'SLA', mesto: 'Praha', dnes: '1. liga' },
  zlin: { nazev: 'Zlín', zkratka: 'ZLÍ', mesto: 'Zlín', dnes: '1. liga' },
  kosice: { nazev: 'Košice', zkratka: 'KOŠ', mesto: 'Košice', dnes: 'Slovensko' },
  vitkovice: { nazev: 'Vítkovice', zkratka: 'VÍT', mesto: 'Ostrava', dnes: 'extraliga' },
  liberec: { nazev: 'Liberec', zkratka: 'LIB', mesto: 'Liberec', dnes: 'extraliga' },
  vary: { nazev: 'Karlovy Vary', kratce: 'Karlovy Vary', zkratka: 'KV', mesto: 'Karlovy Vary', dnes: 'extraliga' },
  olomouc: { nazev: 'Olomouc', zkratka: 'OLO', mesto: 'Olomouc', dnes: 'extraliga' },
  plzen: { nazev: 'Plzeň', zkratka: 'PLZ', mesto: 'Plzeň', dnes: 'extraliga' },
  litvinov: { nazev: 'Litvínov', zkratka: 'LIT', mesto: 'Litvínov', dnes: 'extraliga' },
  atk: { nazev: 'ATK Praha', kratce: 'ATK', zkratka: 'ATK', mesto: 'Praha', dnes: 'zaniklý' },
  budejovice: { nazev: 'České Budějovice', kratce: 'Budějovice', zkratka: 'ČB', mesto: 'České Budějovice', dnes: 'extraliga' },
  slovan: { nazev: 'Slovan Bratislava', kratce: 'Slovan', zkratka: 'SLO', mesto: 'Bratislava', dnes: 'Slovensko' },
  trencin: { nazev: 'Dukla Trenčín', kratce: 'Trenčín', zkratka: 'TRE', mesto: 'Trenčín', dnes: 'Slovensko' },
  cltk: { nazev: 'I. ČLTK Praha', kratce: 'I. ČLTK', zkratka: 'ČLTK', mesto: 'Praha', dnes: 'zaniklý' },
};
// Kluby dnešní extraligy, které titul ještě nemají
export const BEZ_TITULU = ['Hradec Králové', 'Mladá Boleslav'];

export type Mistr = { rok: number; klub: string | null; jmeno?: string; pozn?: string };
const rada = (od: number, kluby: (string | [string, string])[]): Mistr[] =>
  kluby.map((k, i) => (Array.isArray(k) ? { rok: od + i, klub: k[0], jmeno: k[1] } : { rok: od + i, klub: k }));
const RH: [string, string] = ['kometa', 'Rudá hvězda'], ZKL: [string, string] = ['kometa', 'ZKL'], SOK: [string, string] = ['sparta', 'Spartak Sokolovo'];

export const MISTRI: Mistr[] = [
  ...rada(1937, ['ltc', 'ltc']),
  { rok: 1939, klub: null, pozn: 'liga zrušena' },
  ...rada(1940, ['ltc', 'cltk', 'ltc', 'ltc', 'ltc']),
  { rok: 1945, klub: null, pozn: 'nehrálo se, válka' },
  ...rada(1946, ['ltc', 'ltc', 'ltc', 'ltc', 'atk', 'budejovice', 'vitkovice', SOK, SOK]),
  ...rada(1955, [RH, RH, RH, RH, 'kladno', RH, RH, RH, ZKL, ZKL, ZKL, ZKL]),
  ...rada(1967, ['jihlava', 'jihlava', 'jihlava', 'jihlava', 'jihlava', 'jihlava', 'pardubice', 'jihlava', 'kladno', 'kladno', 'kladno', 'kladno', 'slovan', 'kladno']),
  ...rada(1981, ['vitkovice', 'jihlava', 'jihlava', 'jihlava', 'jihlava', 'kosice', 'pardubice', 'kosice', 'pardubice', 'sparta', 'jihlava', 'trencin', 'sparta']),
  // samostatná česká extraliga
  ...rada(1994, ['olomouc', 'vsetin', 'vsetin', 'vsetin', 'vsetin', 'vsetin', 'sparta', 'vsetin', 'sparta', 'slavia', 'zlin', 'pardubice', 'sparta', 'sparta', 'slavia', 'vary']),
  ...rada(2010, ['pardubice', 'trinec', 'pardubice', 'plzen', 'zlin', 'litvinov', 'liberec', 'kometa', 'kometa', 'trinec']),
  { rok: 2020, klub: null, pozn: 'neudělen, covid' },
  ...rada(2021, ['trinec', 'trinec', 'trinec', 'trinec', 'kometa', 'pardubice']),
];
export const PRVNI_ROK = 1937;
export const EXTRALIGA_OD = 1994;
export const sezona = (rok: number) => `${rok - 1}/${String(rok).slice(2)}`;
