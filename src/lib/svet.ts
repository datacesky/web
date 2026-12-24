import svet from '../data/svet.json';
import zemeEn from '../data/zeme-en.json';
import { STAV } from '../data/konflikty';
import { dvojjazycne, jeEn, lokal, t, datumEn } from './jazyk';

// Světová data: názvy zemí, vrstvy a jejich pořadí. Používá je stránka Svět i úvodní stránka.
// Data se generují skriptem (viz metodika) a leží v src/data/svet.json.

export type Zaznam = { a3: string; v: number; r: number };
type Hodnoty = Record<string, number | number[]>;

const V = svet.vrstvy as unknown as Record<string, Hodnoty>;
export const ZEME = svet.zeme as unknown as Record<string, [string, string]>;
// Název země se čte podle jazyka stránky (anglické názvy v src/data/zeme-en.json)
const EN_JMENA = zemeEn as Record<string, string>;
const CS_JMENA: Record<string, string> = Object.fromEntries(Object.entries(ZEME).map(([a3, z]) => [a3, z[0]]));
for (const [a3, z] of Object.entries(ZEME)) {
  const cs = z[0], en = EN_JMENA[a3] ?? cs;
  Object.defineProperty(z, 0, { get: () => (jeEn() ? en : cs), enumerable: true });
}
// „ze 147“, „ze 184“, „ze 7“, ale „z 203“, „z 54“
export const ze = (n: number) => (/^(1\d\d|4|4\d|4\d\d|7|7\d|7\d\d|17)$/.test(String(n)) ? 'ze' : 'z');
export const jmenoCesky = (a3: string) => CS_JMENA[a3] ?? a3;
export const jmeno = (a3: string) => ZEME[a3]?.[0] ?? a3;
export const vlajka = (a3: string) => (ZEME[a3]?.[1] ? `/vlajky/${ZEME[a3][1]}.svg` : '');

const fmt = (v: number, d = 0) => new Intl.NumberFormat(lokal(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
export const cislo = fmt;
export const lidi = (v: number) =>
  jeEn()
    ? (v >= 1e9 ? `${fmt(v / 1e9, 2)} bn` : v >= 1e6 ? `${fmt(v / 1e6, v >= 1e8 ? 0 : 1)} M` : `${fmt(v / 1e3, 0)}k`)
    : (v >= 1e9 ? `${fmt(v / 1e9, 2)} mld.` : v >= 1e6 ? `${fmt(v / 1e6, v >= 1e8 ? 0 : 1)} mil.` : `${fmt(v / 1e3, 0)} tis.`);

export type SvetVrstva = {
  id: string;
  skupina: 'Z našich videí' | 'Lidé a země' | 'Peníze' | 'Svoboda a společnost';
  nazev: string;
  // Jak se čte pořadí: "11. nejsvobodnější"
  poradiSlovo: string;
  popis: string;
  obdobi: string;
  zdroj: string;
  zdrojUrl: string;
  ikona: string;
  // vzestupne = na 1. místě je nejnižší hodnota (vzdálenost, Gini)
  smer: 'sestupne' | 'vzestupne';
  // Oficiální počet hodnocených zemí, když se liší od počtu v datech
  celkem?: number;
  format: (v: number) => string;
  kratce?: (v: number) => string;
  // anglické texty (vrací se samy podle jazyka stránky, viz dvojjazycne v src/lib/jazyk.ts)
  en?: Partial<Pick<SvetVrstva, 'nazev' | 'poradiSlovo' | 'popis' | 'obdobi' | 'zdroj'>>;
};

// Ikony ve stylu Tabler (obrys, 24×24)
const I = {
  serie: 'M4 6h16v12H4z M10 9.5v5l4.5-2.5z',
  lide: 'M9 7a3 3 0 1 0 0 .01 M3 20v-1a6 6 0 0 1 12 0v1 M16 4.5a3 3 0 0 1 0 5.6 M21 20v-1a6 6 0 0 0-4-5.6',
  rozloha: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  srdce: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  vzdalenost: 'M6 18a2 2 0 1 0 0 .01 M18 6a2 2 0 1 0 0 .01 M8 18h5a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h5',
  penize: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1 M12 6v2 M12 16v2',
  burger: 'M4 15h16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M12 4c3.9 0 7 2.2 8 5H4c1-2.8 4.1-5 8-5z M4 12h16',
  vahy: 'M7 20h10 M12 4v16 M5 8l7-2 7 2 M5 8l-2.5 6a3 3 0 0 0 5 0z M19 8l-2.5 6a3 3 0 0 0 5 0z',
  noviny: 'M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1-4 0V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v12a3 3 0 0 0 3 3h11 M8 8h4 M8 12h4 M8 16h4',
  cepice: 'M22 9L12 5 2 9l10 4z M6 10.6V16a6 3 0 0 0 12 0v-5.4 M22 9v6',
  stit: 'M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3 M9 12l2 2 4-4',
  usmev: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M9 10h.01 M15 10h.01 M9.5 15a3.5 3.5 0 0 0 5 0',
  mece: 'M21 3v5l-11 9l-4 4l-3-3l4-4l9-11z M5 13l6 6 M14.32 17.32l3.68 3.68l3-3l-3.365-3.365 M10 5.5l-2-2.5h-5v5l3 2.5',
};

export const SVET_VRSTVY: SvetVrstva[] = ([
  {
    id: 'epizody', skupina: 'Z našich videí', nazev: 'Česko vs. svět', poradiSlovo: '', ikona: I.serie, smer: 'sestupne',
    popis: 'Země, které jsme v sérii postavili vedle Česka.', obdobi: '', zdroj: 'data.cesky', zdrojUrl: '/videa/#cesko-vs-svet',
    en: { nazev: 'Czechia vs. the World', popis: 'Countries we have set beside Czechia in the series.' },
    format: String,
  },
  {
    id: 'konflikty', skupina: 'Z našich videí', nazev: 'Konflikty', poradiSlovo: '', ikona: I.mece, smer: 'sestupne',
    popis: 'Státy, na jejichž území se bojuje: války a ozbrojené konflikty roku 2025 podle UCDP, zamrzlé spory a války roku 2026 podle zpráv.',
    obdobi: `stav k ${STAV}`, zdroj: 'UCDP (Uppsala Conflict Data Program), CFR, zpravodajství', zdrojUrl: 'https://ucdp.uu.se/',
    en: { nazev: 'Conflicts', popis: 'Countries with fighting on their territory: wars and armed conflicts of 2025 according to UCDP, frozen disputes and wars of 2026 according to news reports.', obdobi: `as of ${datumEn(STAV)}`, zdroj: 'UCDP (Uppsala Conflict Data Program), CFR, news reports' },
    format: String,
  },
  {
    id: 'pop', skupina: 'Lidé a země', nazev: 'Počet obyvatel', poradiSlovo: 'nejlidnatější', ikona: I.lide, smer: 'sestupne',
    popis: 'Kolik lidí v zemi žije (odhad k polovině roku).', obdobi: '2025', celkem: 197,
    zdroj: 'Světová banka (SP.POP.TOTL)', zdrojUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL',
    en: { nazev: 'Population', poradiSlovo: 'most populous', popis: 'How many people live in the country (mid-year estimate).', zdroj: 'World Bank (SP.POP.TOTL)' },
    format: lidi,
  },
  {
    id: 'area', skupina: 'Lidé a země', nazev: 'Rozloha', poradiSlovo: 'největší', ikona: I.rozloha, smer: 'sestupne',
    popis: 'Celková rozloha včetně vnitrozemských vod.', obdobi: '2025', celkem: 197,
    zdroj: 'OSN, Demografická ročenka', zdrojUrl: 'https://unstats.un.org/unsd/demographic-social/products/dyb/documents/dyb2025/table03.pdf',
    en: { nazev: 'Area', poradiSlovo: 'largest', popis: 'Total area including inland waters.', zdroj: 'UN Demographic Yearbook' },
    format: (v) => `${fmt(v)} km²`,
    kratce: (v) => (v >= 1e6 ? `${fmt(v / 1e6, 1)} ${t('mil.', 'M')} km²` : `${fmt(v / 1e3, 0)}${t(' tis.', 'k')} km²`),
  },
  {
    id: 'doziti', skupina: 'Lidé a země', nazev: 'Naděje dožití', poradiSlovo: 'nejvyšší', ikona: I.srdce, smer: 'sestupne',
    popis: 'Kolik let se v průměru dožije člověk narozený v daném roce.', obdobi: '2024',
    zdroj: 'Světová banka (SP.DYN.LE00.IN)', zdrojUrl: 'https://data.worldbank.org/indicator/SP.DYN.LE00.IN',
    en: { nazev: 'Life expectancy', poradiSlovo: 'highest', popis: 'How many years a person born in that year lives on average.', zdroj: 'World Bank (SP.DYN.LE00.IN)' },
    format: (v) => `${fmt(v, 1)} ${t('let', 'years')}`,
  },
  {
    id: 'km', skupina: 'Lidé a země', nazev: 'Vzdálenost od Prahy', poradiSlovo: 'nejbližší', ikona: I.vzdalenost, smer: 'vzestupne',
    popis: 'Vzdušnou čarou z Prahy do hlavního města.', obdobi: '',
    zdroj: 'Natural Earth, vlastní výpočet', zdrojUrl: 'https://www.naturalearthdata.com/',
    en: { nazev: 'Distance from Prague', poradiSlovo: 'closest', popis: 'As the crow flies from Prague to the capital.', zdroj: 'Natural Earth, own calculation' },
    format: (v) => `${fmt(v)} km`,
  },
  {
    id: 'hdp', skupina: 'Peníze', nazev: 'HDP na obyvatele', poradiSlovo: 'nejvyšší', ikona: I.penize, smer: 'sestupne',
    popis: 'V paritě kupní síly, tedy po zohlednění cen v dané zemi. Mezinárodní dolary.', obdobi: '2025',
    zdroj: 'Světová banka (NY.GDP.PCAP.PP.CD)', zdrojUrl: 'https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD',
    en: { nazev: 'GDP per capita', poradiSlovo: 'highest', popis: 'At purchasing power parity, i.e. adjusted for prices in each country. International dollars.', zdroj: 'World Bank (NY.GDP.PCAP.PP.CD)' },
    format: (v) => (jeEn() ? `$${fmt(v)}` : `${fmt(v)} $`),
    kratce: (v) => (jeEn() ? `$${fmt(v / 1000, 0)}k` : `${fmt(v / 1000, 0)} tis. $`),
  },
  {
    id: 'bm', skupina: 'Peníze', nazev: 'Big Mac index', poradiSlovo: 'nejdražší', ikona: I.burger, smer: 'sestupne',
    popis: 'Kolik stojí Big Mac v přepočtu na dolary.', obdobi: 'červenec 2026',
    zdroj: 'The Economist, Big Mac index', zdrojUrl: 'https://github.com/TheEconomist/big-mac-data',
    en: { poradiSlovo: 'most expensive', popis: 'What a Big Mac costs, converted to US dollars.', obdobi: 'July 2026' },
    format: (v) => `${fmt(v, 2)} USD`,
  },
  {
    id: 'gini', skupina: 'Peníze', nazev: 'Rovnost příjmů', poradiSlovo: 'nejrovnější', ikona: I.vahy, smer: 'vzestupne',
    popis: 'Giniho index: 0 = všichni mají stejně, 100 = všechno má jeden. Čím nižší, tím rovnější. Poslední dostupný rok, u části zemí se měří spotřeba místo příjmů.',
    obdobi: 'poslední dostupný rok',
    zdroj: 'Světová banka (SI.POV.GINI)', zdrojUrl: 'https://data.worldbank.org/indicator/SI.POV.GINI',
    en: { nazev: 'Income equality', poradiSlovo: 'most equal', popis: 'Gini index: 0 = everyone has the same, 100 = one person has everything. The lower, the more equal. Latest available year; for some countries consumption is measured instead of income.', obdobi: 'latest available year', zdroj: 'World Bank (SI.POV.GINI)' },
    format: (v) => fmt(v, 1),
  },
  {
    id: 'tisk', skupina: 'Svoboda a společnost', nazev: 'Svoboda tisku', poradiSlovo: 'nejsvobodnější', ikona: I.noviny, smer: 'sestupne', celkem: 180,
    popis: 'Skóre 0 až 100 podle Reportérů bez hranic. Čím víc, tím svobodnější média.', obdobi: '2026',
    zdroj: 'Reporters Without Borders, World Press Freedom Index 2026', zdrojUrl: 'https://rsf.org/en/index',
    en: { nazev: 'Press freedom', poradiSlovo: 'freest', popis: 'Score from 0 to 100 by Reporters Without Borders. The higher, the freer the media.' },
    format: (v) => `${fmt(v, 1)} ${t('bodu', 'pts')}`,
    kratce: (v) => fmt(v, 1),
  },
  {
    id: 'akad', skupina: 'Svoboda a společnost', nazev: 'Akademická svoboda', poradiSlovo: 'nejsvobodnější', ikona: I.cepice, smer: 'sestupne',
    popis: 'Index 0 až 1: jak svobodně můžou vědci a univerzity bádat a učit.', obdobi: '2025',
    zdroj: 'V-Dem, Academic Freedom Index (přes Our World in Data)', zdrojUrl: 'https://ourworldindata.org/grapher/academic-freedom-index',
    en: { nazev: 'Academic freedom', poradiSlovo: 'freest', popis: 'Index from 0 to 1: how freely scientists and universities can research and teach.', zdroj: 'V-Dem, Academic Freedom Index (via Our World in Data)' },
    format: (v) => fmt(v, 2),
  },
  {
    id: 'korupce', skupina: 'Svoboda a společnost', nazev: 'Vnímání korupce', poradiSlovo: 'nejméně zkorumpovaná', ikona: I.stit, smer: 'sestupne', celkem: 182,
    popis: 'Skóre 0 až 100: 0 = velmi zkorumpované, 100 = velmi čisté.', obdobi: '2025',
    zdroj: 'Transparency International, Corruption Perceptions Index 2025', zdrojUrl: 'https://www.transparency.org/en/cpi/2025',
    en: { nazev: 'Perceived corruption', poradiSlovo: 'least corrupt', popis: 'Score from 0 to 100: 0 = highly corrupt, 100 = very clean.' },
    format: (v) => `${fmt(v)} ${t('bodů', 'pts')}`,
    kratce: (v) => fmt(v),
  },
  {
    id: 'stesti', skupina: 'Svoboda a společnost', nazev: 'Štěstí', poradiSlovo: 'nejšťastnější', ikona: I.usmev, smer: 'sestupne',
    popis: 'Jak lidé hodnotí svůj život na škále 0 až 10, průměr let 2023 až 2025.', obdobi: '2023–2025',
    zdroj: 'World Happiness Report 2026 (přes Our World in Data)', zdrojUrl: 'https://ourworldindata.org/grapher/happiness-cantril-ladder',
    en: { nazev: 'Happiness', poradiSlovo: 'happiest', popis: 'How people rate their lives on a scale from 0 to 10, average of 2023 to 2025.', zdroj: 'World Happiness Report 2026 (via Our World in Data)' },
    format: (v) => fmt(v, 2),
  },
] as SvetVrstva[]).map(dvojjazycne);

export const SKUPINY = ['Z našich videí', 'Lidé a země', 'Peníze', 'Svoboda a společnost'] as const;
const SKUPINY_EN: Record<string, string> = { 'Z našich videí': 'From our videos', 'Lidé a země': 'People and land', 'Peníze': 'Money', 'Svoboda a společnost': 'Freedom and society' };
export const nazevSkupiny = (s: string) => (jeEn() ? SKUPINY_EN[s] ?? s : s);
// Vrstvy bez číselných hodnot (barví se podle kategorie, nemají žebříček ani místo Česka)
export const ZVLASTNI = new Set(['epizody', 'konflikty']);
export const vrstvaPodleId = (id: string) => SVET_VRSTVY.find((v) => v.id === id);

export function hodnota(id: string, a3: string): number | undefined {
  const x = V[id]?.[a3];
  if (x === undefined) return undefined;
  return Array.isArray(x) ? x[0] : x;
}
export function rok(id: string, a3: string): number | undefined {
  const x = V[id]?.[a3];
  return Array.isArray(x) && (id === 'pop' || id === 'area' || id === 'hdp' || id === 'doziti' || id === 'gini') ? x[1] : undefined;
}
const oficialni = (id: string, a3: string) => (id === 'tisk' || id === 'korupce' ? (V[id][a3] as number[])[1] : undefined);

// Závislá území nejsou samostatné státy: na mapě a v seznamu zůstanou, ale v pořadí podle dat Světové banky a OSN místo nemají (r = 0).
// U obyvatel a rozlohy je pořadí stejné jako na stránkách /zebricky/staty-podle-*/ (197 států: 193 členů OSN, Vatikán, Palestina, Kosovo,
// Tchaj-wan). HDP a naděje dožití řadí jen země s číslem za stejný rok, starší údaj místo nemá. Stejně počítají i Novinky.
const UZEMI = new Set('ASM ABW BMU VGB CYM CUW FRO PYF GIB GRL GUM HKG IMN MAC NCL MNP PRI SXM MAF TCA VIR'.split(' '));
export const jeUzemi = (a3: string) => UZEMI.has(a3);
const cache = new Map<string, Zaznam[]>();
// Celý žebříček vrstvy. Stejné hodnoty sdílí místo (1, 2, 2, 4).
export function zebricek(id: string): Zaznam[] {
  if (cache.has(id)) return cache.get(id)!;
  // pořadí při shodě se řídí českým názvem, ať je v obou jazycích stejné
  const v = vrstvaPodleId(id)!;
  const data = V[id] ?? {};
  const zaznamy = Object.keys(data).map((a3) => ({ a3, v: hodnota(id, a3)! }));
  const k = v.smer === 'sestupne' ? -1 : 1;
  zaznamy.sort((a, b) => k * (a.v - b.v) || (CS_JMENA[a.a3] ?? a.a3).localeCompare(CS_JMENA[b.a3] ?? b.a3, 'cs'));
  const out: Zaznam[] = [];
  if (id === 'pop' || id === 'area' || id === 'hdp' || id === 'doziti') {
    const letos = id === 'hdp' || id === 'doziti' ? svet.meta.roky[id] : 0;
    const razene = zaznamy.filter((z) => !UZEMI.has(z.a3) && (!letos || rok(id, z.a3) === letos));
    const misto = new Map(razene.map((z) => [z.a3, razene.findIndex((x) => x.v === z.v) + 1]));
    for (const z of zaznamy) out.push({ ...z, r: misto.get(z.a3) ?? 0 });
    cache.set(id, out);
    return out;
  }
  zaznamy.forEach((z, i) => {
    const r = oficialni(id, z.a3) ?? (i > 0 && z.v === zaznamy[i - 1].v ? out[i - 1].r : i + 1);
    out.push({ ...z, r });
  });
  cache.set(id, out);
  return out;
}
export const pocet = (id: string) => vrstvaPodleId(id)?.celkem ?? zebricek(id).filter((z) => z.r).length;
export const poradiZeme = (id: string, a3: string) => zebricek(id).find((z) => z.a3 === a3)?.r;

export const META = svet.meta;
