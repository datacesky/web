// Čeština a angličtina. Česká verze je na původních adresách, anglická stejná stránka pod /en/ (třeba /en/svet/).
// Anglicky jsou hlavní části webu (PRELOZENE). Novinky a mapa supermarketů zůstávají jen česky.
//
// V komponentách a skriptech stačí t('česky', 'anglicky') a odkaz('/svet/').
// Na serveru jazyk nastaví middleware (src/middleware.ts) podle adresy, v prohlížeči se čte z <html lang>.

export type Jazyk = 'cs' | 'en';

let naServeru: Jazyk = 'cs';
export const nastavJazyk = (j: Jazyk) => { naServeru = j; };

export const jazyk = (): Jazyk =>
  typeof document !== 'undefined' ? (document.documentElement.lang === 'en' ? 'en' : 'cs') : naServeru;
export const jeEn = () => jazyk() === 'en';
export const t = <T>(cs: T, en: T): T => (jeEn() ? en : cs);
// Formát čísel a dat: 83,5 a 1 234 česky, 83.5 a 1,234 anglicky
export const lokal = () => (jeEn() ? 'en-GB' : 'cs-CZ');

export const jazykAdresy = (cesta: string): Jazyk => (cesta === '/en' || cesta.startsWith('/en/') ? 'en' : 'cs');
export const bezJazyka = (cesta: string) => (jazykAdresy(cesta) === 'en' ? cesta.slice(3) || '/' : cesta);

// Stránky, které mají anglickou verzi. Mapa supermarketů je mezi grafy, ale zůstává česky.
const SUPERMARKETY = '/grafy/supermarkety-v-cesku/';
// Hra Pětiboj (dřív Top 5 dne) má otázky o českých značkách a krajích, je proto jen česky
// Dřívější mapa krajů má anglickou verzi na /en/mapa/, na české /mapa/ je od 23. 12. 2026 nová mapa přes celou obrazovku
const MAPA_KRAJU = '/mapa/kraje/';
const JEN_CESKY = [SUPERMARKETY, MAPA_KRAJU, '/zebricky/hokejove-tituly/', '/zebricky/nejvetsi-mesta/', '/zebricky/staty-podle-poctu-obyvatel/', '/zebricky/staty-podle-rozlohy/', '/hry/letem-svetem/', '/hry/petiboj/', '/hry/top-5-dne/', '/hry/kde-a-kdy/', '/hry/spojky/'];
export const maPreklad = (cesta: string) => {
  const c = bezJazyka(cesta);
  if (JEN_CESKY.some((p) => c.startsWith(p))) return false;
  return c === '/' || ['/svet/', '/mapa/', '/zebricky/', '/grafy/', '/hry/', '/metodika/', '/hlasovani/', '/hledani.json'].some((p) => c.startsWith(p));
};

// Odkaz ve správném jazyce: na anglické stránce vede /svet/ na /en/svet/. Stránky jen v češtině zůstanou české.
export const odkaz = (cesta: string, j: Jazyk = jazyk()) => {
  if (j !== 'en' || !cesta.startsWith('/') || cesta.startsWith('/en/')) return cesta;
  const [c, kotva = ''] = cesta.split('#');
  if (c === MAPA_KRAJU) return `/en/mapa/${kotva ? '#' + kotva : ''}`;
  return maPreklad(c) ? `/en${c}${kotva ? '#' + kotva : ''}` : cesta;
};

// Stejná stránka v druhém jazyce (pro přepínač a hreflang). Česká stránka bez překladu vede na anglický úvod.
// Mapa krajů je česky na /mapa/kraje/ a anglicky na /en/mapa/, nová /mapa/ anglickou verzi nemá.
export const protejsek = (cesta: string, zAnglicke = jeEn()): { cs: string; en: string } => {
  const c = bezJazyka(cesta);
  if (c === MAPA_KRAJU || (zAnglicke && c === '/mapa/')) return { cs: MAPA_KRAJU, en: '/en/mapa/' };
  return { cs: c, en: maPreklad(c) ? `/en${c}` : '/en/' };
};

// Data s českými texty a anglickými v poli en (třeba vrstvy map): vlastnosti z en se vrací podle jazyka
// stránky ve chvíli čtení. Stejný objekt tak funguje na serveru pro obě verze stránky i v prohlížeči.
export function dvojjazycne<T extends object>(o: T): T {
  const en = (o as any).en as Record<string, unknown> | undefined;
  if (!en) return o;
  for (const k of Object.keys(en)) {
    const cs = (o as any)[k], an = en[k];
    Object.defineProperty(o, k, { get: () => (jeEn() ? an : cs), enumerable: true, configurable: true });
  }
  delete (o as any).en;
  return o;
}

// Pořadí: „11.“ česky, „11th“ anglicky
export const radova = (n: number) => {
  if (!jeEn()) return `${n}.`;
  const d = n % 100;
  return `${n}${d >= 11 && d <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};

// Datum zapsané česky („1. 10. 2026“) v anglickém tvaru „1 Oct 2026“
const MESICE_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const datumEn = (s: string) => s.replace(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/g, (_, d, m, r) => `${Number(d)} ${MESICE_EN[Number(m) - 1]} ${r}`);
