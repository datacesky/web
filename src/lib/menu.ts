// Obsah navigace webu na jednom místě: horní menu na počítači (HorniMenu.astro) a boční panel na telefonu
// (BocniPanel.astro) ukazují stejné sekce a podstránky. Nová podstránka = nový řádek tady.
import { existsSync } from 'node:fs';
import { HRY } from '../data/hry';
import { TRASA } from './trasa';
import { KLICOVE_ROKY } from '../data/historie-cas';
import { hlasovaniZapnute } from '../data/hlasovani';
import { t, odkaz, jeEn, bezJazyka } from './jazyk';

// Čárové ikony (Tabler, obrys 24×24): záloha pro panely, které ještě nemají všechny 3D ikony, a ovládání
export const IKONY = {
  blesk: 'M13 3L4 14h7l-1 7 9-11h-7z',
  archiv: 'M3 4h18v4H3z M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8 M10 12h4',
  video: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z M10 9l5 3-5 3z',
  globus: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M3.6 9h16.8 M3.6 15h16.8 M11.5 3a17 17 0 0 0 0 18 M12.5 3a17 17 0 0 1 0 18',
  mince: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M14.8 9a2 2 0 0 0-1.8-1h-2a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4h-2a2 2 0 0 1-1.8-1 M12 6v2 M12 16v2',
  firma: 'M3 21h18 M5 21V7l8-4v18 M19 21V11l-6-4 M9 9v.01 M9 12v.01 M9 15v.01 M9 18v.01',
  cepice: 'M22 9L12 5 2 9l10 4 10-4v6 M6 10.6V16a6 3 0 0 0 12 0v-5.4',
  letadlo: 'M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2-7H7l-2 2H2l2-4-2-4h3l2 2h4L9 3h3z',
  graf: 'M4 20h16 M7 16v-6 M12 16V6 M17 16v-9',
  mapa: 'M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z M9 4v13 M15 7v13',
  kosik: 'M2.5 3.5h2.6l2.2 11.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.2l1.7-6.8H6.2 M9.6 20a1.6 1.6 0 1 0 0 .01 M17.2 20a1.6 1.6 0 1 0 0 .01',
  vlak: 'M7 4h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z M4 11h16 M8 15h.01 M16 15h.01 M8 18l-2 3 M16 18l2 3',
  hory: 'M3 20l6-10 4 6 2-3 6 7z M15 4a2 2 0 1 0 0 .01',
  hlas: 'M9 12l2 2 4-4 M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
  cas: 'M12 8v4l2.5 2.5 M3.05 11a9 9 0 1 1 .5 4 M3 4v5h5',
  koruna: 'M12 6l4 6 5-4-2 10H5L3 8l5 4z',
  pohar: 'M8 21h8 M12 17v4 M7 4h10 M17 4v8a5 5 0 0 1-10 0V4 M5 9a2 2 0 1 1 0-4h2 M19 9a2 2 0 1 0 0-4h-2',
  dum: 'M5 12H3l9-9 9 9h-2 M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7 M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 8h.01 M11 12h1v4h1',
};

/** ikona = název 3D ikony v public/ikony/ (soubory {ikona}-96.webp a {ikona}-192.webp), d = čárová záloha, obr = náhled hry */
export type OdkazMenu = { href: string; nazev: string; popis?: string; ikona?: string; d?: string; obr?: string; cz?: boolean };
export type PolozkaMenu = {
  id: string; nazev: string; href: string; aktivni: boolean;
  perex?: string; vse?: string; odkazy?: OdkazMenu[];
  tip?: { href: string; stitek: string; nazev: string; obr: string; cz?: boolean };
  chipy?: { href: string; nazev: string }[];
  cz?: boolean;
};

export const SUPERMARKETY = '/grafy/supermarkety-v-cesku/';

// Styly se v jednom panelu nemíchají: dokud některému odkazu chybí 3D ikona, ukáže celý panel čárové.
// Stačí tedy dodat obrázek do public/ikony/ (skripty/ikony_archy.py) a panel se přepne sám.
const maIkonu = (n?: string) => !!n && existsSync(`${process.cwd()}/public/ikony/${n}-96.webp`);
const sjednotIkony = (odkazy: OdkazMenu[]) => (odkazy.every((o) => maIkonu(o.ikona)) ? odkazy : odkazy.map((o) => ({ ...o, ikona: undefined })));

// Žebříčky s vlastní stránkou, seřazené podle toho, co lidé nejvíc hledají. Odtud je bere horní menu, boční panel na telefonu,
// patička a řada „Další žebříčky“ na konci stránek (DalsiZebricky.astro). Nová stránka žebříčku = nový řádek tady.
// en = stránka má i anglickou verzi, dalsi = adresy, které patří pod stejný řádek (přepínač na stránce).
export const ZEBRICKY_STRANKY: { href: string; n: [string, string]; ikona: string; d: string; en?: boolean; dalsi?: string[] }[] = [
  { href: '/grafy/nejbohatsi-cesi/', n: ['Nejbohatší Češi', 'Richest Czechs'], ikona: 'nejbohatsi-cesi', d: IKONY.mince, en: true },
  { href: '/grafy/nejvetsi-ceske-firmy/', n: ['Největší firmy', 'Largest companies'], ikona: 'nejvetsi-firmy', d: IKONY.firma, en: true },
  { href: '/zebricky/nejvetsi-mesta/', n: ['Největší města', 'Largest cities'], ikona: 'bydleni', d: IKONY.dum },
  { href: '/zebricky/staty-podle-poctu-obyvatel/', n: ['Největší státy světa', 'Largest countries'], ikona: 'pocet-obyvatel', d: IKONY.globus, dalsi: ['/zebricky/staty-podle-rozlohy/'] },
  { href: '/zebricky/hdp-na-obyvatele/', n: ['Nejbohatší země', 'Richest countries'], ikona: 'hdp', d: IKONY.mince },
  { href: '/zebricky/hokejove-tituly/', n: ['Hokejové tituly', 'Ice hockey titles'], ikona: 'hokej', d: IKONY.pohar },
  { href: '/grafy/zahranicni-turiste-2025/', n: ['Zahraniční turisté', 'Foreign tourists'], ikona: 'zahranicni-turiste', d: IKONY.letadlo, en: true },
  { href: '/grafy/vysokoskolaci-v-evrope/', n: ['Vysokoškoláci v Evropě', 'Graduates in Europe'], ikona: 'vysokoskolaci', d: IKONY.cepice, en: true },
];
export const zebrickyStranky = (): OdkazMenu[] => ZEBRICKY_STRANKY.filter((z) => !jeEn() || z.en).map((z) => ({ href: odkaz(z.href), nazev: t(...z.n), ikona: z.ikona, d: z.d }));

// Hry: krátký popisek do menu
const KRATKE_HRY: Record<string, [string, string]> = {
  letenky: ['Pět letů denně kolem světa', 'Five flights a day'],
  spojky: ['Denní slovní hádanka', 'Daily word puzzle'],
  kdeakdy: ['Poznej místo a rok staré fotky', 'Guess the place and year'],
  vlajky: ['197 států na kartičkách', '197 countries on cards'],
  top5: ['Každý den pět disciplín', 'Five rounds every day'],
};
const JEN_CESKE_HRY = ['/hry/letem-svetem/', '/hry/petiboj/', '/hry/kde-a-kdy/', '/hry/spojky/'];

// Pořadí je stejné jako na stránce Hry (TRASA)
const poradiHry = (id: string) => TRASA.findIndex((z) => z.id === id);
export const hryMenu = (): (OdkazMenu & { id: string; barva: string })[] => [...HRY].sort((a, b) => poradiHry(a.id) - poradiHry(b.id))
  .filter((h) => !jeEn() || !JEN_CESKE_HRY.includes(h.href))
  .map((h) => ({ id: h.id, href: odkaz(h.href), nazev: h.nazev.replace(/,.*$| \(.*\)$/, ''), popis: KRATKE_HRY[h.id] ? t(...KRATKE_HRY[h.id]) : undefined, obr: h.obr, barva: h.barva }));

export async function polozkyMenu(pathname: string): Promise<PolozkaMenu[]> {
  const en = jeEn();
  const cesta = bezJazyka(pathname);
  const je = (...prefixy: string[]) => prefixy.some((p) => cesta.startsWith(p));
  const I = IKONY;

  const polozky: PolozkaMenu[] = [
    en
      ? { id: 'novinky', nazev: 'News', href: '/novinky/', aktivni: je('/novinky'), cz: true }
      : {
          id: 'novinky', nazev: 'Novinky', href: '/novinky/', aktivni: je('/novinky', '/videa', '/serie'),
          perex: 'Co nového ukázala data za poslední měsíc a všechna naše videa na jednom místě.', vse: 'Otevřít novinky',
          odkazy: [
            { href: '/novinky/#souhrn', nazev: 'Souhrn měsíce', popis: 'Nejdůležitější čísla za měsíc', ikona: 'souhrn-mesice', d: I.blesk },
            { href: '/novinky/#archiv', nazev: 'Starší vydání', popis: 'Archiv měsíčních novinek', ikona: 'starsi-vydani', d: I.archiv },
            { href: '/videa/', nazev: 'Videa a série', popis: 'Díly z Instagramu a TikToku', ikona: 'videa', d: I.video },
          ],
        },
    {
      id: 'zebricky', nazev: t('Žebříčky', 'Rankings'), href: odkaz('/zebricky/'), aktivni: je('/zebricky') || (je('/grafy') && !je(SUPERMARKETY)),
      perex: t('Česko v číslech a ve srovnání s Evropou. Každý žebříček má uvedený zdroj a rok.', 'Czechia in numbers and compared with Europe. Every ranking lists its source and year.'),
      vse: t('Všechny žebříčky', 'All rankings'),
      odkazy: [{ href: odkaz('/zebricky/#svet'), nazev: t('Česko ve světě', 'Czechia in the world'), popis: t('Kde jsme v Evropě a ve světě', 'Where we stand in Europe and the world'), ikona: 'cesko-ve-svete', d: I.globus }, ...zebrickyStranky()],
    },
    {
      id: 'mapy', nazev: t('Mapy', 'Maps'), href: odkaz('/mapa/'), aktivni: je('/mapa', SUPERMARKETY),
      perex: t('Obce, řeky, vlaky, hrady, obchody i reliéf Česka na interaktivních mapách.', 'Regions, shops, trains and the terrain of Czechia on interactive maps.'),
      vse: t('Otevřít mapu Česka', 'Open the map of Czechia'),
      odkazy: [
        ...(en ? [] : [{ href: '/mapa/', nazev: 'Mapa Česka', popis: 'Lidé, příroda, doprava i památky', ikona: 'kraje', d: I.mapa }]),
        { href: SUPERMARKETY, nazev: t('Supermarkety', 'Supermarkets'), popis: t('Prodejny řetězců na mapě', 'Every chain store on a map'), ikona: 'supermarkety', d: I.kosik, cz: en },
        { href: odkaz('/mapa/kraje/'), nazev: t('Kraje v čase', 'Regions in numbers'), popis: t('Vývoj krajů a měst', 'Compare the regions on a map'), ikona: en ? 'kraje' : 'mapa-v-case', d: en ? I.mapa : I.cas },
        { href: odkaz('/mapa/kraje/#v=vlaky'), nazev: t('Vlaky za 24 hodin', 'Trains in 24 hours'), popis: t('Jak jezdí vlaky během dne', 'How trains run through the day'), ikona: 'vlaky', d: I.vlak },
        { href: odkaz('/mapa/kraje/#cesko-3d'), nazev: t('Česko ve 3D', 'Czechia in 3D'), popis: t('Reliéf celé republiky', 'The terrain of the whole country'), ikona: 'cesko-3d', d: I.hory },
      ],
      tip: { href: SUPERMARKETY, stitek: t('Nejnavštěvovanější', 'Most visited'), nazev: t('Mapa supermarketů', 'Supermarket map'), obr: '/nahledy/supermarkety.webp', cz: en },
    },
    {
      id: 'svet', nazev: t('Svět', 'World'), href: odkaz('/svet/'), aktivni: je('/svet', '/hlasovani'),
      perex: t('Glóbus se státy světa: porovnej Česko s ostatními v desítkách ukazatelů.', 'A globe of the world: compare Czechia with other countries.'),
      vse: t('Otevřít glóbus', 'Open the globe'),
      odkazy: [
        { href: odkaz('/svet/'), nazev: t('Glóbus a srovnání zemí', 'Globe and country comparison'), popis: t('Porovnej Česko se světem', 'Compare Czechia with the world'), ikona: 'globus', d: I.globus },
        { href: odkaz('/zebricky/#svet'), nazev: t('Česko ve světě', 'Czechia in the world'), popis: t('Žebříčky zemí s Českem', 'Country rankings with Czechia'), ikona: 'cesko-ve-svete', d: I.graf },
        ...(hlasovaniZapnute ? [{ href: odkaz('/hlasovani/'), nazev: t('Hlasuj o dalším dílu', 'Vote for the next episode'), popis: t('Vyber téma dalšího videa', 'Pick the next video topic'), ikona: 'hlasovani', d: I.hlas }] : []),
      ],
    },
    ...(!en ? [{
      id: 'historie', nazev: 'Historie', href: '/historie/', aktivni: je('/historie'),
      perex: 'Historické okénko: území českého státu rok po roku od Sámovy říše po dnešek, s panovníky, osobnostmi, válkami i epidemiemi.',
      vse: 'Otevřít Historické okénko',
      odkazy: [
        { href: '/historie/', nazev: 'Mapa v čase', popis: 'Území rok po roku od roku 623', ikona: 'mapa-v-case', d: I.cas },
        { href: '/historie/#rok=1355', nazev: 'Karel IV.', popis: 'České země na vrcholu', ikona: 'karel-iv', d: I.koruna },
        { href: '/historie/#rok=1620', nazev: 'Bílá hora', popis: 'Třicetiletá válka', ikona: 'bitva', d: I.cas },
        { href: '/historie/#rok=1918', nazev: 'Vznik Československa', popis: '28. října 1918', ikona: 'vznik-ceskoslovenska', d: I.cas },
      ],
      chipy: KLICOVE_ROKY.map((k) => ({ href: `/historie/#rok=${k.rok}`, nazev: `${k.rok} ${k.nazev}` })),
    }] : []),
    {
      id: 'hry', nazev: t('Hry', 'Games'), href: odkaz('/hry/'), aktivni: je('/hry', '/hra'),
      perex: t('Kvízy a hádanky postavené na datech o Česku a světě. Každý den něco nového.', 'Quizzes and puzzles built on data about Czechia and the world.'),
      vse: t('Všechny hry', 'All games'),
      odkazy: hryMenu(),
    },
  ];
  for (const p of polozky) if (p.odkazy) p.odkazy = sjednotIkony(p.odkazy);
  // Sekce s jediným odkazem (anglické Hry) zůstane obyčejným odkazem bez panelu
  for (const p of polozky) if (p.odkazy && p.odkazy.length < 2) delete p.odkazy;
  return polozky;
}
