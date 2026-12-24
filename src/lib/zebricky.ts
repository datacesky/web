// Všechny žebříčky stránky /zebricky/ v jednom tvaru: stejný rám pro světové žebříčky (src/lib/svet.ts),
// žebříčky z Česka (src/content/grafy) i žebříčky z videí (src/data/zebricky.ts).
// Každý má vlastní kotvu (#stesti, #nejbohatsi-cesi…), podle které ho stránka ukáže a podle které se sdílí.
import { getCollection } from 'astro:content';
import { vrstvaPodleId, zebricek as zebricekSveta, pocet, poradiZeme, jmeno, vlajka, cislo, ze, ZEME, jmenoCesky } from './svet';
import { lokalizujGraf, maAnglictinu } from './grafy';
import { logo, rozmerLoga } from './loga';
import { vsechnyObce } from './mesta';
import { t, jeEn, odkaz, radova } from './jazyk';
import { HRACKY, HLAVICE, OSTROVY, REKY, HOKEJ, POHADKY, AUTOBUSY, PRACE, SPOTIFY, type Polozka } from '../data/zebricky';

export type Logo = { src: string; tmave: boolean; w: number; h: number };
export type Radek = { poradi: number; nazev: string; pod?: string; vlajka?: string; logo?: Logo | null; t?: string; sirka?: number; cz?: boolean; mezera?: boolean; prvni?: boolean };
export type BokRadek = { nazev: string; pod?: string; vlajka?: string; t?: string; p?: string; cz?: boolean };
export type Osa = { x: number; n: number; prvni: string; posledni: string; sousede: number[] };
export type Zebricek = {
  id: string;
  kratce: string;
  ikona: string;
  skupina: 'cesko' | 'svet-cz' | 'svet';
  // nadpis = zjištění; prostřední část (číslo) je oranžová
  veta: [string, string, string];
  co: string;
  zdroj: string;
  zdrojUrl?: string;
  rok?: string;
  radky: Radek[];
  // žebříček bez čísel (Spotify zveřejňuje jen pořadí): bez pruhů a hodnot
  bezHodnot?: boolean;
  bok: { nadpis: string; velke?: { t: string; pod: string }; osa?: Osa; radky: BokRadek[]; pozn?: string };
  odkaz?: { href: string; text: string };
};

const ik = (n: string) => `/ikony/${n}-96.webp`;
const SOUSEDE = ['DEU', 'AUT', 'SVK', 'POL'];
const nazev = (p: { nazev: string; en?: string; a3?: string }) => (p.a3 && !p.en ? jmeno(p.a3) : jeEn() && p.en ? p.en : p.nazev);
const pod = (p: { pod?: string; podEn?: string }) => (jeEn() && p.podEn ? p.podEn : p.pod);
const pozice = (r: number, n: number) => (n <= 1 ? 0 : ((r - 1) / (n - 1)) * 100);
const logoRadku = (n: string): Logo | null => {
  const l = logo(n);
  return l ? { src: l.src, tmave: l.tmave, ...rozmerLoga(l.pomer, 76, 30) } : null;
};
// Pořadí se shodou: stejná hodnota = stejné místo (1, 2, 2, 4)
function poradiSeShodou<T extends { hodnota: number }>(p: T[]): (T & { poradi: number })[] {
  return p.map((x, i) => ({ ...x, poradi: p.findIndex((y) => y.hodnota === x.hodnota) + 1 }));
}
const sirky = <T extends { hodnota: number }>(p: T[]) => {
  const max = Math.max(...p.map((x) => x.hodnota));
  return (x: T) => Math.max(1.5, (x.hodnota / max) * 100);
};

// ---------- světové žebříčky se srovnáním Česka ----------
const SVET: { id: string; vrstva: string; kratce: [string, string]; veta: (r: number, n: number) => [string, string, string] }[] = [
  { id: 'stesti', vrstva: 'stesti', kratce: ['Štěstí', 'Happiness'], veta: (r, n) => t(['Česko je ', `${r}.`, ` nejšťastnější zemí ${ze(n)} ${n}`], ['Czechia is the ', radova(r), ` happiest country out of ${n}`]) },
  { id: 'hdp', vrstva: 'hdp', kratce: ['HDP na obyvatele', 'GDP per person'], veta: (r, n) => t(['Česko má ', `${r}.`, ` nejvyšší HDP na obyvatele ${ze(n)} ${n} zemí`], ['Czechia has the ', radova(r), ` highest GDP per person out of ${n} countries`]) },
  { id: 'doziti', vrstva: 'doziti', kratce: ['Naděje dožití', 'Life expectancy'], veta: (r, n) => t(['Česko má ', `${r}.`, ` nejvyšší naději dožití ${ze(n)} ${n} zemí`], ['Czechia has the ', radova(r), ` highest life expectancy out of ${n} countries`]) },
  { id: 'big-mac', vrstva: 'bm', kratce: ['Big Mac', 'Big Mac'], veta: (r, n) => t(['Big Mac je v Česku ', `${r}.`, ` nejdražší ${ze(n)} ${n} zemí`], ['A Big Mac in Czechia is the ', radova(r), ` most expensive out of ${n} countries`]) },
  { id: 'korupce', vrstva: 'korupce', kratce: ['Korupce', 'Corruption'], veta: (r, n) => t(['Česko je ', `${r}.`, ` nejméně zkorumpovanou zemí ${ze(n)} ${n}`], ['Czechia is the ', radova(r), ` least corrupt country out of ${n}`]) },
  { id: 'svoboda-tisku', vrstva: 'tisk', kratce: ['Svoboda tisku', 'Press freedom'], veta: (r, n) => t(['Česko má ', `${r}.`, ` nejsvobodnější tisk ${ze(n)} ${n} zemí`], ['Czechia has the ', radova(r), ` freest press out of ${n} countries`]) },
  { id: 'akademicka-svoboda', vrstva: 'akad', kratce: ['Akademická svoboda', 'Academic freedom'], veta: (r, n) => t(['Česko je ', `${r}.`, ` ${ze(n)} ${n} zemí v akademické svobodě`], ['Czechia ranks ', radova(r), ` of ${n} countries for academic freedom`]) },
  { id: 'rovnost-prijmu', vrstva: 'gini', kratce: ['Rovnost příjmů', 'Income equality'], veta: (r, n) => t(['Česko je ', `${r}.`, ` zemí s nejrovnějšími příjmy ${ze(n)} ${n}`], ['Czechia has the ', radova(r), ` most equal incomes out of ${n} countries`]) },
  { id: 'pocet-obyvatel', vrstva: 'pop', kratce: ['Počet obyvatel', 'Population'], veta: (r, n) => t(['Česko je ', `${r}.`, ` nejlidnatější zemí ${ze(n)} ${n}`], ['Czechia is the ', radova(r), ` most populous country out of ${n}`]) },
  { id: 'rozloha', vrstva: 'area', kratce: ['Rozloha', 'Area'], veta: (r, n) => t(['Česko je ', `${r}.`, ` největší zemí ${ze(n)} ${n}`], ['Czechia is the ', radova(r), ` largest country out of ${n}`]) },
];
// Staré adresy (#z=bm z úvodu, #svet z menu) převedené na nové kotvy
export const STARE_KOTVY: Record<string, string> = {
  ...Object.fromEntries(SVET.map((s) => [s.vrstva, s.id])),
  svet: 'stesti', grafy: 'nejbohatsi-cesi',
};
// Kotva žebříčku pro každý graf ze src/content/grafy (drobečková navigace na stránce grafu)
export const KOTVA_GRAFU: Record<string, string> = {
  'nejbohatsi-cesi': 'nejbohatsi-cesi', 'nejvetsi-ceske-firmy': 'nejvetsi-firmy', 'zahranicni-turiste-2025': 'zahranicni-turiste',
  'vysokoskolaci-v-evrope': 'vysokoskolaci', 'supermarkety-v-cesku': 'supermarkety',
};

// Žebříčky, které mají vlastní stránku (jen česky)
const SE_STRANKOU: Record<string, string> = { 'pocet-obyvatel': '/zebricky/staty-podle-poctu-obyvatel/', rozloha: '/zebricky/staty-podle-rozlohy/', hdp: '/zebricky/hdp-na-obyvatele/' };

/** Pořadí Česka jako věta [před, číslo, za] a adresa celého žebříčku; pro úvodní stránku (vrstva = id ze src/lib/svet.ts) */
export function shrnutiZebricku(vrstva: string): { veta: [string, string, string]; href: string } {
  const s = SVET.find((x) => x.vrstva === vrstva)!;
  return { veta: s.veta(poradiZeme(vrstva, 'CZE')!, pocet(vrstva)), href: !jeEn() && SE_STRANKOU[s.id] ? SE_STRANKOU[s.id] : odkaz(`/zebricky/#${s.id}`) };
}

function svetovy(s: (typeof SVET)[number]): Zebricek {
  const v = vrstvaPodleId(s.vrstva)!;
  const z = zebricekSveta(s.vrstva).filter((q) => q.r); // závislá území a země se starším údajem místo nemají
  const n = pocet(s.vrstva);
  const f = v.kratce ?? v.format;
  const cz = z.find((q) => q.a3 === 'CZE')!;
  const prvni = z.slice(0, 10);
  const radky = prvni.some((q) => q.a3 === 'CZE') ? prvni : [...prvni.slice(0, 9), cz];
  const max = Math.max(...radky.map((q) => q.v));
  const sousede = [cz, ...SOUSEDE.map((a3) => z.find((q) => q.a3 === a3)).filter(Boolean)].sort((a, b) => a!.r - b!.r) as typeof z;
  return {
    id: s.id, kratce: t(...s.kratce), ikona: ik(s.id), skupina: 'svet-cz',
    veta: s.veta(cz.r, n),
    co: v.popis, zdroj: v.zdroj.replace(/ \((přes|via) Our World in Data\)/, ''), zdrojUrl: v.zdrojUrl, rok: v.obdobi,
    radky: radky.map((q) => ({ poradi: q.r, nazev: jmeno(q.a3), vlajka: vlajka(q.a3), t: f(q.v), sirka: Math.max(1.5, (q.v / max) * 100), cz: q.a3 === 'CZE', mezera: q.a3 === 'CZE' && q.r > 10 })),
    bok: {
      nadpis: t('Česko a sousedé', 'Czechia and its neighbours'),
      osa: { x: pozice(cz.r, n), n, prvni: jmeno(z[0].a3), posledni: s.id === 'pocet-obyvatel' || s.id === 'rozloha' ? t('Vatikán', 'Vatican City') : jmeno(z.at(-1)!.a3), sousede: sousede.filter((q) => q.a3 !== 'CZE').map((q) => pozice(q.r, n)) },
      radky: sousede.map((q) => ({ nazev: jmeno(q.a3), vlajka: vlajka(q.a3), t: v.format(q.v), p: `${q.r}.`, cz: q.a3 === 'CZE' })),
      pozn: t(`Pořadí ze všech ${n} zemí.`, `Rank among all ${n} countries.`),
    },
    odkaz: SE_STRANKOU[s.id] && !jeEn()
      ? { href: SE_STRANKOU[s.id], text: s.id === 'hdp' ? `Pořadí všech ${n} zemí a porovnání s Českem` : 'Tvary států a pořadí všech 197 zemí' }
      : { href: odkaz(`/svet/#v=${s.vrstva}`), text: t('Celý žebříček na glóbusu', 'Full ranking on the globe') },
  };
}

// ---------- žebříčky z Česka (src/content/grafy) ----------
const KODY: Record<string, string> = { ...Object.fromEntries(Object.keys(ZEME).map((a3) => [jmenoCesky(a3), a3])), 'USA': 'USA', 'Velká Británie': 'GBR', 'Nizozemsko': 'NLD' };
const kod = (s: string) => KODY[s.replace(/\*$/, '').trim()];
const mld = (v: number) => t(`${cislo(v, v % 1 ? 1 : 0)} mld. Kč`, `CZK ${cislo(v, v % 1 ? 1 : 0)}bn`);

async function zGrafu() {
  const vse = await getCollection('grafy');
  const g = (id: string) => {
    const x = vse.find((q) => q.id === id)!;
    return { d: lokalizujGraf(x.data) as any, surove: x.data.polozky, maEn: maAnglictinu(x) };
  };
  const out: Record<string, Zebricek> = {};

  {
    const { d, surove } = g('nejbohatsi-cesi');
    const w = sirky(d.polozky);
    const obory = Object.entries(d.polozky.reduce((a: Record<string, number>, p: any) => ((a[p.kategorie] = (a[p.kategorie] ?? 0) + p.hodnota), a), {})).sort((a: any, b: any) => b[1] - a[1]) as [string, number][];
    out['nejbohatsi-cesi'] = {
      id: 'nejbohatsi-cesi', kratce: t('Nejbohatší Češi', 'Richest Czechs'), ikona: ik('nejbohatsi-cesi'), skupina: 'cesko',
      veta: t(['Nejbohatší Čech Michal Strnad má ', '533', ' miliard korun'], ['The richest Czech, Michal Strnad, has CZK ', '533', ' billion']),
      co: t('Majetek v miliardách korun', 'Wealth in billions of Czech crowns'), zdroj: d.zdroj, zdrojUrl: d.zdrojUrl, rok: '2026',
      radky: d.polozky.map((p: any, i: number) => ({ poradi: i + 1, nazev: p.cele ?? p.nazev, pod: p.firma, t: cislo(p.hodnota, p.hodnota % 1 ? 1 : 0), sirka: w(p), prvni: i === 0 })),
      bok: {
        nadpis: t('Podle oboru', 'By sector'),
        velke: { t: mld(d.polozky.reduce((s: number, p: any) => s + p.hodnota, 0)), pod: t('má dohromady první desítka', 'is held by the top ten together') },
        radky: obory.map(([k, v]) => ({ nazev: k, t: mld(v) })),
      },
      odkaz: { href: odkaz('/grafy/nejbohatsi-cesi/'), text: t('3D žebříček a jak k majetku přišli', '3D ranking and where the money comes from') },
    };
    void surove;
  }
  {
    const { d, surove } = g('nejvetsi-ceske-firmy');
    const w = sirky(d.polozky);
    const celkem = d.polozky.reduce((s: number, p: any) => s + p.hodnota, 0);
    const dve = d.polozky[0].hodnota + d.polozky[1].hodnota;
    out['nejvetsi-firmy'] = {
      id: 'nejvetsi-firmy', kratce: t('Největší firmy', 'Largest companies'), ikona: ik('nejvetsi-firmy'), skupina: 'cesko',
      veta: t(['Nejvíc utržila EP Group, ', '692', ' miliard korun'], ['EP Group had the highest revenue, CZK ', '692', ' billion']),
      co: t('Tržby za rok 2024 v miliardách korun', 'Revenue for 2024 in billions of Czech crowns'), zdroj: d.zdroj.replace(/, 31\..*$|, 31st.*$/, ''), zdrojUrl: d.zdrojUrl, rok: '2024',
      radky: d.polozky.map((p: any, i: number) => ({ poradi: i + 1, nazev: p.nazev, logo: logoRadku(surove[i].nazev), t: cislo(p.hodnota, 1), sirka: w(p), prvni: i === 0 })),
      bok: {
        nadpis: t('Kolik mají první dvě', 'How much the top two take'),
        velke: { t: mld(celkem), pod: t('utržila dohromady první desítka', 'is the combined revenue of the top ten') },
        radky: [
          { nazev: t('EP Group a Škoda Auto', 'EP Group and Škoda Auto'), t: mld(dve) },
          { nazev: t('Dalších osm firem', 'The other eight'), t: mld(celkem - dve) },
        ],
      },
      odkaz: { href: odkaz('/grafy/nejvetsi-ceske-firmy/'), text: t('3D žebříček a čím firmy vydělávají', '3D ranking and what the companies do') },
    };
  }
  {
    const { d, surove } = g('zahranicni-turiste-2025');
    const w = sirky(d.polozky);
    const s = (cs: string) => surove.findIndex((p) => p.nazev === cs);
    const hoste = (v: number) => (v >= 1e6 ? t(`${cislo(v / 1e6, 1)} mil.`, `${cislo(v / 1e6, 1)}M`) : t(`${cislo(v / 1e3, 0)} tis.`, `${cislo(v / 1e3, 0)}k`));
    out['zahranicni-turiste'] = {
      id: 'zahranicni-turiste', kratce: t('Zahraniční turisté', 'Foreign tourists'), ikona: ik('zahranicni-turiste'), skupina: 'cesko',
      veta: t(['Nejvíc turistů přijelo z Německa, ', '2,3', ' milionu'], ['Most tourists came from Germany, ', '2.3', ' million']),
      co: t('Hosté ze zahraničí v hotelech, penzionech a kempech podle země, kde žijí', 'Guests from abroad in hotels, guesthouses and campsites by country of residence'),
      zdroj: t('ČSÚ', 'Czech Statistical Office'), zdrojUrl: d.zdrojUrl, rok: '2025',
      radky: d.polozky.map((p: any, i: number) => ({ poradi: i + 1, nazev: p.nazev, vlajka: kod(surove[i].nazev) ? vlajka(kod(surove[i].nazev)) : undefined, t: hoste(p.hodnota), sirka: w(p), prvni: i === 0 })),
      bok: {
        nadpis: t('Sousedé', 'Neighbours'),
        velke: { t: t('10,9 mil.', '10.9M'), pod: t('hostů ze zahraničí za rok 2025', 'guests from abroad in 2025') },
        radky: ['Německo', 'Polsko', 'Slovensko', 'Rakousko'].map((cs) => ({ nazev: jmeno(kod(cs)), vlajka: vlajka(kod(cs)), t: hoste(surove[s(cs)].hodnota), p: `${s(cs) + 1}.` })),
      },
      odkaz: { href: odkaz('/grafy/zahranicni-turiste-2025/'), text: t('Celý žebříček a vývoj od roku 2012', 'Full ranking and trend since 2012') },
    };
  }
  {
    const { d, surove } = g('vysokoskolaci-v-evrope');
    const vsechny = surove.map((p, i) => ({ ...p, r: i + 1 }));
    const n = 27;
    const cz = vsechny.find((p) => p.nazev === 'Česko')!;
    const nahore = vsechny.slice(0, 9);
    const w = sirky(vsechny);
    const sous = vsechny.filter((p) => ['Česko', 'Německo', 'Rakousko', 'Slovensko', 'Polsko'].includes(p.nazev));
    out['vysokoskolaci'] = {
      id: 'vysokoskolaci', kratce: t('Vysokoškoláci', 'Graduates'), ikona: ik('vysokoskolaci'), skupina: 'svet-cz',
      veta: t(['Česko je v podílu vysokoškoláků ', '24.', ' z 27 zemí EU'], ['Czechia ranks ', '24th', ' of 27 EU countries for young graduates']),
      co: t('Podíl lidí ve věku 25 až 34 let s vysokou školou', 'Share of people aged 25 to 34 with a university degree'), zdroj: 'Eurostat', zdrojUrl: d.zdrojUrl, rok: '2025',
      radky: [...nahore, cz].map((p) => ({ poradi: p.r, nazev: jmeno(kod(p.nazev)), vlajka: vlajka(kod(p.nazev)), t: `${cislo(p.hodnota, 1)} %`, sirka: w(p), cz: p.nazev === 'Česko', mezera: p.nazev === 'Česko' })),
      bok: {
        nadpis: t('Česko a sousedé', 'Czechia and its neighbours'),
        osa: { x: pozice(cz.r, n), n, prvni: jmeno('IRL'), posledni: jmeno('ROU'), sousede: sous.filter((p) => p.nazev !== 'Česko').map((p) => pozice(p.r, n)) },
        radky: sous.map((p) => ({ nazev: jmeno(kod(p.nazev)), vlajka: vlajka(kod(p.nazev)), t: `${cislo(p.hodnota, 1)} %`, p: `${p.r}.`, cz: p.nazev === 'Česko' })),
        pozn: t('Pořadí ze všech 27 zemí EU. Průměr unie je 45 %.', 'Rank among all 27 EU countries. The EU average is 45%.'),
      },
      odkaz: { href: odkaz('/grafy/vysokoskolaci-v-evrope/'), text: t('Celý žebříček a vývoj od roku 2004', 'Full ranking and trend since 2004') },
    };
  }
  {
    const { d, surove } = g('supermarkety-v-cesku');
    const w = sirky(d.polozky);
    const celkem = d.polozky.reduce((s: number, p: any) => s + p.hodnota, 0);
    out['supermarkety'] = {
      id: 'supermarkety', kratce: t('Supermarkety', 'Supermarkets'), ikona: ik('supermarkety'), skupina: 'cesko',
      veta: t(['Nejvíc prodejen má Penny, ', '427', ''], ['Penny has the most stores, ', '427', '']),
      co: t('Počet prodejen sedmi velkých řetězců podle mapy', 'Number of stores of the seven large chains, counted from the map'), zdroj: 'OpenStreetMap', zdrojUrl: d.zdrojUrl, rok: '2026',
      radky: d.polozky.map((p: any, i: number) => ({ poradi: i + 1, nazev: p.nazev, logo: logoRadku(surove[i].nazev), t: cislo(p.hodnota, 0), sirka: w(p), prvni: i === 0 })),
      bok: {
        nadpis: t('Celkem', 'In total'),
        velke: { t: cislo(celkem, 0), pod: t('prodejen sedmi řetězců na mapě', 'stores of the seven chains on the map') },
        radky: [],
        pozn: t('V tržbách vede Lidl, Penny má nejhustší síť.', 'Lidl leads in revenue, Penny has the densest network.'),
      },
      odkaz: { href: '/grafy/supermarkety-v-cesku/', text: t('Mapa všech prodejen', 'Map of every store') },
    };
  }
  return out;
}

// ---------- žebříčky z videí ----------
const hm = (min: number) => (min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`);

function zVidei(): Record<string, Zebricek> {
  const out: Record<string, Zebricek> = {};

  {
    const p = poradiSeShodou(PRACE.polozky); const w = sirky(PRACE.polozky);
    out['prace'] = {
      id: 'prace', kratce: t('Kde je práce', 'Where the jobs are'), ikona: ik('prace'), skupina: 'cesko',
      veta: t(['V Mladé Boleslavi připadá na 100 obyvatel ', '126', ' zaměstnanců'], ['Mladá Boleslav has ', '126', ' employees per 100 residents']),
      co: t('Kolik lidí ve městě pracuje na 100 obyvatel, 206 měst s rozšířenou působností', 'How many people work in the town per 100 residents, 206 municipalities with extended powers'),
      zdroj: PRACE.zdroj, zdrojUrl: PRACE.zdrojUrl, rok: PRACE.rok,
      radky: p.map((x, i) => ({ poradi: x.poradi, nazev: x.nazev, pod: jeEn() ? undefined : x.pod, t: cislo(x.hodnota, 1), sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Velká města', 'Big cities'),
        radky: [
          { nazev: 'Brno', t: cislo(88.9, 1), p: '7.' },
          { nazev: t('Praha', 'Prague'), t: cislo(PRACE.praha.hodnota, 1), p: `${PRACE.praha.poradi}.` },
        ],
        pozn: t('V Mladé Boleslavi pracuje víc lidí, než v ní žije.', 'More people work in Mladá Boleslav than live there.'),
      },
    };
  }
  {
    const p = poradiSeShodou(HOKEJ.polozky); const w = sirky(HOKEJ.polozky);
    out['hokej'] = {
      id: 'hokej', kratce: t('Hokejové tituly', 'Hockey titles'), ikona: ik('hokej'), skupina: 'cesko',
      veta: t(['Nejvíc mistrovských titulů má Kometa Brno, ', '14', ''], ['Kometa Brno has the most championship titles, ', '14', '']),
      co: t('Tituly mistra Československa a Česka 1937–2026 u klubů dnešní extraligy', 'Czechoslovak and Czech championship titles 1937–2026 of today’s Extraliga clubs'),
      zdroj: t(HOKEJ.zdroj, HOKEJ.zdrojEn), zdrojUrl: HOKEJ.zdrojUrl, rok: '2026',
      radky: p.map((x, i) => ({ poradi: x.poradi, nazev: x.nazev, t: x.hodnota ? cislo(x.hodnota, 0) : t('bez titulu', 'none yet'), sirka: x.hodnota ? w(x) : 0, prvni: i === 0 })),
      bok: {
        nadpis: t('Mimo extraligu', 'Outside the Extraliga'),
        radky: [{ nazev: HOKEJ.mimo.nazev, pod: t('hraje 1. ligu', 'plays in the second tier'), t: cislo(HOKEJ.mimo.hodnota, 0) }],
        pozn: t('Tituly Rudé hvězdy a ZKL Brno se počítají Kometě. V roce 2020 se mistr nevyhlásil.', 'Titles of Rudá hvězda and ZKL Brno count for Kometa. No champion was declared in 2020.'),
      },
      ...(jeEn() ? {} : { odkaz: { href: '/zebricky/hokejove-tituly/', text: 'Všichni mistři od roku 1937' } }),
    };
  }
  {
    const o = vsechnyObce().slice(0, 10).map((x) => ({ nazev: jeEn() && x.n === 'Praha' ? 'Prague' : x.n, hodnota: x.ob })); const w = sirky(o);
    out['mesta'] = {
      id: 'mesta', kratce: t('Největší města', 'Largest cities'), ikona: ik('bydleni'), skupina: 'cesko',
      veta: t(['V Praze žije ', cislo(o[0].hodnota / 1e6, 1), ' milionu lidí'], ['Prague has ', cislo(o[0].hodnota / 1e6, 1), ' million people']),
      co: t('Největší města v Česku podle počtu obyvatel k 1. 1. 2026', 'Largest cities in Czechia by population on 1 January 2026'),
      zdroj: t('ČSÚ, Města ČR 2026', 'Czech Statistical Office, 2026'), zdrojUrl: 'https://csu.gov.cz/docs/107508/a67fcabd-0ad7-4182-c846-26d7e7a7a180/32019926009.pdf?version=1.0', rok: '2026',
      radky: o.map((x, i) => ({ poradi: i + 1, nazev: x.nazev, t: cislo(x.hodnota, 0), sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Praha proti osmi dalším', 'Prague against the next eight'),
        radky: [{ nazev: o[0].nazev, t: cislo(o[0].hodnota, 0) }, { nazev: t('2. až 9. město', '2nd to 9th city'), pod: t('Brno až Pardubice dohromady', 'Brno to Pardubice combined'), t: cislo(o.slice(1, 9).reduce((s, x) => s + x.hodnota, 0), 0) }],
      },
      ...(jeEn() ? {} : { odkaz: { href: '/zebricky/nejvetsi-mesta/', text: 'Plakáty měst a pořadí každé obce' } }),
    };
  }
  {
    const w = sirky(POHADKY.polozky);
    out['pohadky'] = {
      id: 'pohadky', kratce: t('Štědrovečerní pohádky', 'Christmas Eve fairy tales'), ikona: ik('pohadky'), skupina: 'cesko',
      veta: t(['Princeznu ze mlejna 2 vidělo ', '4,1', ' milionu lidí'], ['', '4.1', ' million people watched Princezna ze mlejna 2']),
      co: t('Premiéry České televize na Štědrý večer od roku 1997, miliony diváků od 4 let (živě a týž den ze záznamu)', 'Czech Television premieres on Christmas Eve since 1997, millions of viewers aged 4+ (live and same-day recorded)'),
      zdroj: POHADKY.zdroj, zdrojUrl: POHADKY.zdrojUrl, rok: POHADKY.rok,
      radky: POHADKY.polozky.map((x, i) => ({ poradi: i + 1, nazev: x.nazev, pod: x.pod, t: t(`${cislo(x.hodnota, 2)} mil.`, `${cislo(x.hodnota, 2)}M`), sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Letos 24. prosince na ČT1', 'This year on 24 December on ČT1'),
        radky: [{ nazev: POHADKY.letos, pod: t('premiéra', 'premiere') }],
      },
    };
  }
  {
    out['hudba'] = {
      id: 'hudba', kratce: 'Spotify 2026', ikona: ik('hudba'), skupina: 'cesko', bezHodnot: true,
      veta: t(['Nejposlouchanější interpret v Česku je PTK', '', ''], ['PTK is the most-streamed artist in Czechia', '', '']),
      co: t('Nejposlouchanější interpreti od 1. ledna do poloviny listopadu. Spotify zveřejňuje jen pořadí, ne počty přehrání', 'Most-streamed artists from 1 January to mid-November. Spotify publishes only the order, not play counts'),
      zdroj: t(SPOTIFY.zdroj, SPOTIFY.zdrojEn), zdrojUrl: SPOTIFY.zdrojUrl, rok: SPOTIFY.rok,
      radky: SPOTIFY.interpreti.map((x, i) => ({ poradi: i + 1, nazev: x.nazev, pod: x.pod, prvni: i === 0 })),
      bok: {
        nadpis: t('Nejhranější skladby', 'Most-played songs'),
        radky: SPOTIFY.skladby.map((x, i) => ({ nazev: x.nazev, pod: x.pod, p: `${i + 1}.` })),
        pozn: t('Z deseti nejhranějších skladeb je osm rapových.', 'Eight of the ten most-played songs are rap.'),
      },
    };
  }
  {
    const p = poradiSeShodou(AUTOBUSY.polozky);
    const deset = p.slice(0, 10); const w = sirky(AUTOBUSY.polozky);
    out['autobusy'] = {
      id: 'autobusy', kratce: t('Autobusem z Prahy', 'Buses from Prague'), ikona: ik('autobusy'), skupina: 'cesko',
      veta: t(['Z Prahy do Vídně jede autobus jen ', '3 h 54 min', ''], ['A bus from Prague reaches Vienna in just ', '3 h 54 min', '']),
      co: t('Nejrychlejší přímý spoj z Prahy do hlavních měst Evropy, 18 měst', 'Fastest direct bus from Prague to European capitals, 18 cities'),
      zdroj: t(AUTOBUSY.zdroj, AUTOBUSY.zdrojEn), zdrojUrl: AUTOBUSY.zdrojUrl, rok: t('platný od 4. 11. 2026', 'valid from 4 Nov 2026'),
      radky: deset.map((x, i) => ({ poradi: x.poradi, nazev: nazev(x), vlajka: vlajka(x.a3!), t: hm(x.hodnota), sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Dál než 12 hodin', 'More than 12 hours away'),
        radky: p.slice(10).map((x) => ({ nazev: nazev(x), vlajka: vlajka(x.a3!), t: hm(x.hodnota), p: `${x.poradi}.` })),
      },
    };
  }
  {
    const w = sirky(HRACKY.polozky);
    const usd = (v: number) => (v >= 1 ? t(`${cislo(v, 1)} mld. $`, `$${cislo(v, 1)}bn`) : t(`${cislo(v * 1000, 0)} mil. $`, `$${cislo(v * 1000, 0)}m`));
    out['hracky'] = {
      id: 'hracky', kratce: t('Vývoz hraček', 'Toy exports'), ikona: ik('hracky'), skupina: 'svet-cz',
      veta: t(['Česko vyváží ', '2.', ' nejvíc hraček na světě'], ['Czechia is the world’s ', '2nd', ' largest toy exporter']),
      co: t('Hodnota vývozu hraček podle zemí v dolarech', 'Value of toy exports by country, in US dollars'), zdroj: HRACKY.zdroj, zdrojUrl: HRACKY.zdrojUrl, rok: HRACKY.rok,
      radky: HRACKY.polozky.map((x, i) => ({ poradi: i + 1, nazev: nazev(x), vlajka: vlajka(x.a3!), t: usd(x.hodnota), sirka: w(x), cz: x.a3 === 'CZE' })),
      bok: {
        nadpis: t('Co se v Česku vyrábí', 'Made in Czechia'),
        radky: HRACKY.vyrobci.map((x) => ({ nazev: x.nazev, pod: pod(x) })),
        pozn: t('Čína vyváží zhruba 12× víc hraček než Česko.', 'China exports about 12 times as many toys as Czechia.'),
      },
    };
  }
  {
    const w = sirky(HLAVICE.polozky);
    out['jaderne-hlavice'] = {
      id: 'jaderne-hlavice', kratce: t('Jaderné hlavice', 'Nuclear warheads'), ikona: ik('jaderne-hlavice'), skupina: 'svet',
      veta: t(['Rusko má ve vojenských zásobách ', '4 400', ' jaderných hlavic'], ['Russia has ', '4,400', ' nuclear warheads in its military stockpile']),
      co: t('Jaderné hlavice ve vojenských zásobách, odhad na začátku roku 2026', 'Nuclear warheads in military stockpiles, estimate at the start of 2026'),
      zdroj: HLAVICE.zdroj, zdrojUrl: HLAVICE.zdrojUrl, rok: HLAVICE.rok,
      radky: HLAVICE.polozky.map((x, i) => ({ poradi: i + 1, nazev: nazev(x), vlajka: vlajka(x.a3!), t: cislo(x.hodnota, 0), sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Na světě celkem', 'Worldwide'),
        velke: { t: cislo(HLAVICE.celkem, 0), pod: t('hlavic včetně vyřazených, které čekají na rozebrání', 'warheads including retired ones awaiting dismantlement') },
        radky: [],
        pozn: t('V únoru 2026 skončila smlouva New START. USA a Rusko poprvé od roku 1972 nemají smluvní limit.', 'New START expired in February 2026. For the first time since 1972, the US and Russia have no treaty limit.'),
      },
    };
  }
  {
    const w = sirky(OSTROVY.polozky);
    out['ostrovy'] = {
      id: 'ostrovy', kratce: t('Největší ostrovy', 'Largest islands'), ikona: ik('ostrovy'), skupina: 'svet',
      veta: t(['Grónsko je ', '26,7×', ' větší než Česko'], ['Greenland is ', '26.7', ' times the size of Czechia']),
      co: t('Rozloha největších ostrovů, Austrálie se počítá jako kontinent', 'Area of the largest islands; Australia counts as a continent'),
      zdroj: t(OSTROVY.zdroj, OSTROVY.zdrojEn), zdrojUrl: OSTROVY.zdrojUrl, rok: t('pobřeží podle snímků z roku 2014', 'coastlines from 2014 imagery'),
      radky: OSTROVY.polozky.map((x, i) => ({ poradi: i + 1, nazev: nazev(x), pod: pod(x), t: `${cislo(x.hodnota, 0)} km²`, sirka: w(x), prvni: i === 0 })),
      bok: {
        nadpis: t('Kolikrát větší než Česko', 'Times the size of Czechia'),
        radky: OSTROVY.polozky.map((x) => ({ nazev: nazev(x), t: `${cislo(x.hodnota / OSTROVY.cesko, 1)}×` })),
        pozn: t(`Česko má ${cislo(OSTROVY.cesko, 0)} km².`, `Czechia covers ${cislo(OSTROVY.cesko, 0)} km².`),
      },
    };
  }
  {
    const w = sirky(REKY.polozky);
    const statu = [...REKY.polozky].filter((x) => Number(x.pod) > 1).sort((a, b) => Number(b.pod) - Number(a.pod));
    out['reky'] = {
      id: 'reky', kratce: t('Nejdelší řeky', 'Longest rivers'), ikona: ik('reky'), skupina: 'svet',
      veta: t(['Labe je ', '9.', ' nejdelší řekou Evropy'], ['The Elbe is Europe’s ', '9th', ' longest river']),
      co: t('Délka hlavních toků bez přítoků. Zdroje se v délkách liší (třeba Volgu některé uvádějí kratší kvůli přehradám), pořadí je stejné', 'Length of main rivers without tributaries. Sources differ on lengths (some give the Volga as shorter because of its reservoirs), but the order is the same'),
      zdroj: t(REKY.zdroj, REKY.zdrojEn), zdrojUrl: REKY.zdrojUrl,
      radky: REKY.polozky.map((x, i) => ({ poradi: i + 1, nazev: nazev(x), t: `${cislo(x.hodnota, 0)} km`, sirka: w(x), cz: x.a3 === 'CZE' })),
      bok: {
        nadpis: t('Kolika státy teče', 'Countries it flows through'),
        radky: statu.map((x) => ({ nazev: nazev(x), t: x.pod })),
        pozn: t('Dunaj protéká víc státy než kterákoli jiná řeka na světě.', 'The Danube flows through more countries than any other river in the world.'),
      },
    };
  }
  return out;
}

// Pořadí pilulek: nejdřív Česko (nejnavštěvovanější), pak Česko ve světě, pak svět
const PORADI = [
  'nejbohatsi-cesi', 'nejvetsi-firmy', 'mesta', 'prace', 'zahranicni-turiste', 'supermarkety', 'hokej', 'pohadky', 'hudba', 'autobusy',
  'stesti', 'hdp', 'doziti', 'big-mac', 'korupce', 'svoboda-tisku', 'akademicka-svoboda', 'rovnost-prijmu', 'pocet-obyvatel', 'rozloha', 'vysokoskolaci', 'hracky',
  'jaderne-hlavice', 'ostrovy', 'reky',
];

export async function vsechnyZebricky(): Promise<Zebricek[]> {
  const vse: Record<string, Zebricek> = { ...(await zGrafu()), ...zVidei(), ...Object.fromEntries(SVET.map((s) => [s.id, svetovy(s)])) };
  return PORADI.map((id) => vse[id]).filter(Boolean);
}
