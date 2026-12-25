// Ze kterých souborů vzniká obsah jednotlivých stránek. Podle toho se pozná, kdy se stránka naposledy opravdu změnila:
//  - astro.config.mjs dává datum (lastmod) do mapy webu,
//  - skripty/indexnow.mjs hlásí po nasazení změněné adresy vyhledávačům.
// Změny vzhledu (Base.astro, styly) se schválně nepočítají, vyhledávače chtějí datum změny obsahu.
// Nová stránka v src/pages/ se najde sama, sem patří jen data, která leží jinde.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const DATA = {
  '/': ['src/content/novinky', 'src/data/epizody.ts', 'src/data/serie.ts', 'src/components/uvod/Cesta.astro'],
  '/novinky/': ['src/content/novinky'],
  '/zebricky/': ['src/lib/zebricky.ts', 'src/data/zebricky.ts', 'src/content/grafy', 'src/data/svet.json'],
  '/zebricky/hokejove-tituly/': ['src/data/hokej-mistri.ts'],
  '/zebricky/nejvetsi-mesta/': ['public/mapa-ceska/data/obce.json'],
  '/zebricky/staty-podle-poctu-obyvatel/': ['src/data/svet.json'],
  '/zebricky/staty-podle-rozlohy/': ['src/data/svet.json'],
  '/zebricky/hdp-na-obyvatele/': ['src/data/svet.json', 'src/data/hdp-eu.ts'],
  '/svet/': ['src/data/svet.json', 'src/data/epizody.ts', 'src/data/capi.json'],
  '/videa/': ['src/data/serie.ts', 'src/data/epizody.ts'],
  '/hlasovani/': ['src/data/hlasovani.ts', 'src/data/epizody.ts'],
  '/mapa/': ['src/lib/mapa-ceska/temata.js', 'public/mapa-ceska/data'],
  '/mapa/kraje/': ['src/data/vrstvy.ts', 'src/data/kraje.json', 'src/data/mesta.json', 'public/data/vlaky.json'],
  '/en/mapa/': ['src/pages/mapa/kraje.astro', 'src/data/vrstvy.ts', 'src/data/kraje.json', 'src/data/mesta.json', 'public/data/vlaky.json'],
  '/historie/': ['src/data/historie-cas.ts', 'src/data/historie-obdobi.ts', 'src/data/historie-pribeh.ts', 'src/data/historie-obrazky.json'],
  '/grafy/supermarkety-v-cesku/': ['public/data/obchody.json', 'src/components/SupermarketyFakta.astro'],
  '/hry/': ['src/data/hry.ts'],
  '/hry/letem-svetem/': ['src/data/letenky-zadani.ts'],
  '/hry/spojky/': ['src/data/spojky.ts'],
  '/hry/petiboj/': ['src/data/top5-balik.ts', 'src/data/petiboj-aktualni'],
  '/hry/kde-a-kdy/': ['src/data/kdeakdy.ts'],
  '/hry/vlajky-sveta/': ['public/data/hra-vlajky.json'],
};

/** Soubory, ze kterých stránka vzniká. cesta = '/grafy/nejbohatsi-cesi/' i '/en/…' */
export function zdrojeStranky(cesta) {
  const ceska = cesta.replace(/^\/en\//, '/');
  const s = [];
  for (const c of new Set([cesta, ceska])) {
    const zaklad = c === '/' ? 'src/pages/index' : `src/pages${c.replace(/\/$/, '')}`;
    s.push(`${zaklad}.astro`, `${zaklad}/index.astro`);
  }
  const graf = ceska.match(/^\/grafy\/([^/]+)\/$/);
  if (graf) s.push(`src/content/grafy/${graf[1]}.md`);
  // anglická mapa ukazuje dřívější mapu krajů, ne novou /mapa/
  if (cesta === '/en/mapa/') return [...DATA[cesta], 'src/pages/en/mapa.astro'].filter((f) => existsSync(f));
  s.push(...(DATA[ceska] ?? []));
  return [...new Set(s)].filter((f) => existsSync(f));
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** Bez celé historie by git tvrdil, že se všechno změnilo dnes. Pak radši žádné datum než špatné. */
let uplna;
const maHistorii = () => {
  if (uplna === undefined) { try { uplna = git('rev-parse', '--is-shallow-repository') === 'false'; } catch { uplna = false; } }
  return uplna;
};

/** Datum poslední změny obsahu stránky (ISO), nebo undefined, když ho nejde zjistit */
export function posledniZmena(cesta) {
  const zdroje = zdrojeStranky(cesta);
  if (!zdroje.length || !maHistorii()) return undefined;
  try { return git('log', '-1', '--format=%cI', '--', ...zdroje) || undefined; } catch { return undefined; }
}
