// Seznam her na stránce /hry/. Nová hra = nová položka tady + stránka v src/pages/hry/.
// id se používá i v dlouhodobém skóre (src/lib/hry.ts), takže se po spuštění hry už nemění.
// Texty pro anglický web jsou v poli en (čtou se podle jazyka stránky).
import { dvojjazycne } from '../lib/jazyk';
import { NAZEV, CESTA } from '../lib/letenky-stav';

export type HraNaWebu = {
  id: string;
  nazev: string;
  href: string;
  popis: string;
  rezimy: string[];
  obr: string;
  barva: string;
  en?: Partial<Pick<HraNaWebu, 'nazev' | 'popis' | 'rezimy'>>;
};

export const HRY: HraNaWebu[] = ([
  {
    id: 'letenky',
    nazev: NAZEV,
    href: CESTA,
    popis: 'Pět letů denně, první z Prahy. Na každý let je úkol: třeba země, kde se mluví portugalsky, a co nejblíž rovníku. Čím lepší zemi vybereš, tím výš Václav vyletí, s plným počtem bodů až na Měsíc.',
    rezimy: ['Denní hra', 'Glóbus a 197 zemí', 'Zlatá letenka', 'Všechny správné odpovědi'],
    obr: '/nahledy/letenky.webp',
    barva: '#86BBD8',
    en: {
      nazev: `${NAZEV}, daily flights around the world (in Czech)`,
      popis: 'Five flights a day, starting in Prague. Each flight has a task, for example a country that speaks Portuguese and lies closest to the equator. The better the country, the higher you fly. Czech only.',
      rezimy: ['Daily game', 'Globe with 197 countries', 'Golden ticket', 'All correct answers'],
    },
  },
  {
    id: 'spojky',
    nazev: 'Spojky',
    href: '/hry/spojky/',
    popis: '16 slov, 4 skupiny po čtyřech. Najdi, co je spojuje: slovní hříčky, Česko, svět i čísla. Každý den nová hádanka a pozor na chytáky, které se hodí do víc skupin.',
    rezimy: ['Denní hádanka', 'Chytáky a nápovědy', 'Archiv', 'Statistiky a série'],
    obr: '/nahledy/spojky.webp',
    barva: '#E0664F',
    en: {
      nazev: 'Spojky, daily word puzzle (in Czech)',
      popis: '16 words, 4 groups of four. Find what links them: wordplay, Czechia, the world and numbers. A new puzzle every day, Czech only.',
      rezimy: ['Daily puzzle', 'Red herrings and hints', 'Archive', 'Stats and streaks'],
    },
  },
  {
    id: 'kdeakdy',
    nazev: 'Kde a kdy?',
    href: '/hry/kde-a-kdy/',
    popis: 'Stará fotka z Česka: zapíchni špendlík do mapy a nastav rok. Po každém kole uvidíš, jak místo vypadá dnes, a data ČSÚ, která k němu patří.',
    rezimy: ['5 fotek v sadě', 'Místo a rok', 'Tehdy × dnes', 'Album míst'],
    obr: '/hry/kde-a-kdy/ph1956-m.webp',
    barva: '#F08829',
    en: {
      nazev: 'Where and when? (in Czech)',
      popis: 'An old photo from Czechia: drop a pin on the map and set the year. After each round you see the place today and Czech Statistical Office data about it. Czech only.',
      rezimy: ['5 photos per set', 'Place and year', 'Then and now', 'Album of places'],
    },
  },
  {
    id: 'vlajky',
    nazev: 'Vlajky světa',
    href: '/hry/vlajky-sveta/',
    popis: 'Všech 197 států na kartičkách. Kostka určí, jestli hádáš hlavní město, měnu, jazyk, nebo sousedy.',
    rezimy: ['Desková hra pro 1–6 hráčů', 'Bleskovka na 60 sekund', 'Slepá mapa', 'Denní výzva', 'Studovna', 'Atlas karet'],
    obr: '/nahledy/hra.webp',
    barva: '#F08829',
    en: {
      nazev: 'World Flags',
      popis: 'All 197 countries on cards. The dice decide whether you guess the capital, currency, language or neighbours.',
      rezimy: ['Board game for 1–6 players', '60-second blitz', 'Blind map', 'Daily challenge', 'Study room', 'Card atlas'],
    },
  },
  {
    id: 'top5',
    nazev: 'Pětiboj',
    href: '/hry/petiboj/',
    popis: 'Každý den pět otázek z různých oblastí: historie, svět, příroda, sport, kultura, technika, vlajky i nejnovější čísla. Vybíráš z pěti možností, za rychlost a sérii jsou body navíc a správné odpovědi ti přinesou razítka do Datového pasu.',
    rezimy: ['Denní hra', 'Trénink', 'Vlajky, obrysy a loga', 'Aktuální otázky', 'Datový pas'],
    obr: '/nahledy/top5.webp',
    barva: '#1B2A4A',
    en: {
      nazev: 'Pětiboj, daily pentathlon (in Czech)',
      popis: 'Five questions every day, each from a different field: history, the world, nature, sport, culture, technology, flags and the latest figures. Pick one of five options. Speed and streaks earn bonus points, right answers earn stamps for your Data passport. Czech only.',
      rezimy: ['Daily game', 'Practice', 'Flags, outlines and logos', 'Current questions', 'Data passport'],
    },
  },
] as HraNaWebu[]).map(dvojjazycne);
