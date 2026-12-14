// Díly série Česko vs. svět. a3 = třípísmenný kód země (ISO 3166-1).
// Nový díl přidáš na konec seznamu. Vlajka a srovnání s Českem se doplní samy podle kódu země.
// instagram: odkaz na reel. Dokud je prázdný, tlačítko vede na profil @data.cesky.
// en: popis pro anglickou verzi webu (anglický název země se doplní sám)
import { dvojjazycne } from '../lib/jazyk';
import zemeEn from './zeme-en.json';
export type Epizoda = { a3: string; dil: number; nazev: string; popis: string; datum: string; instagram: string; en?: { popis: string; nazev?: string } };

export const IG_PROFIL = 'https://www.instagram.com/data.cesky/';
export const odkazDilu = (e: Epizoda) => e.instagram || IG_PROFIL;

const SEZNAM: Epizoda[] = [
  { a3: 'PRT', dil: 1, nazev: 'Portugalsko', popis: 'Skoro stejně lidí, úplně jiná země.', datum: '2026-06-30', instagram: 'https://www.instagram.com/reel/DaNi-6Nq_zA/', en: { popis: 'Almost the same population, a completely different country.' } },
  { a3: 'HND', dil: 2, nazev: 'Honduras', popis: 'Stejně lidí, úplně jiný svět.', datum: '2026-07-07', instagram: 'https://www.instagram.com/reel/DafTOOVqrFf/', en: { popis: 'The same population, a completely different world.' } },
  { a3: 'SWE', dil: 3, nazev: 'Švédsko', popis: 'Česko je 11. nejbezpečnější země světa, Švédsko 35. Ve štěstí ale Švédové vedou.', datum: '2026-07-21', instagram: 'https://www.instagram.com/reel/DbDuo5FqJfY/', en: { popis: 'Czechia is the 11th safest country in the world, Sweden 35th. But the Swedes lead in happiness.' } },
  { a3: 'SVK', dil: 4, nazev: 'Slovensko', popis: 'Kdysi jeden stát, dnes dvě země.', datum: '2026-08-02', instagram: 'https://www.instagram.com/reel/DbiWOkRIeec/', en: { popis: 'Once one state, now two countries.' } },
  { a3: 'HRV', dil: 5, nazev: 'Chorvatsko', popis: 'Od Dubrovníku po Rovinj: Chorvatsko v číslech vedle Česka.', datum: '2026-08-17', instagram: 'https://www.instagram.com/reel/DcI-11Cht3D/', en: { popis: 'From Dubrovnik to Rovinj: Croatia in numbers next to Czechia.' } },
  { a3: 'AZE', dil: 6, nazev: 'Ázerbájdžán', popis: 'Skoro stejně obyvatel, ale 85,5 % vývozu tvoří ropa a plyn.', datum: '2026-08-29', instagram: 'https://www.instagram.com/reel/Dcn_nhBonTt/', en: { popis: 'Almost the same population, but oil and gas make up 85.5% of its exports.' } },
  { a3: 'TUN', dil: 7, nazev: 'Tunisko', popis: 'Dvakrát větší než Česko a druhý největší producent olivového oleje.', datum: '2026-09-10', instagram: 'https://www.instagram.com/reel/DdG5P8yoYwZ/', en: { popis: 'Twice the size of Czechia and the second largest producer of olive oil.' } },
  { a3: 'BOL', dil: 8, nazev: 'Bolívie', popis: 'Vejde se do ní 14× Česko a má 37 úředních jazyků.', datum: '2026-09-24', instagram: 'https://www.instagram.com/reel/Ddq_wGyoRBc/', en: { popis: 'Czechia would fit into it 14 times, and it has 37 official languages.' } },
  { a3: 'KHM', dil: 9, nazev: 'Kambodža', popis: '23 Pražských hradů v jednom chrámu, jezero, které se zvětší šestkrát, a král, který mluví česky.', datum: '2026-10-07', instagram: 'https://www.instagram.com/reel/DeMkb8GhUvM/', en: { popis: '23 Prague Castles in one temple, a lake that grows sixfold and a king who speaks Czech.' } },
  { a3: 'POL', dil: 10, nazev: 'Polsko', popis: 'Skoro 5 000 km dálnic za 23 let, letiště pro 34 milionů cestujících a skoro 5 % HDP na armádu.', datum: '2026-10-17', instagram: 'https://www.instagram.com/reel/DemRih9hWZP/', en: { popis: 'Almost 5,000 km of motorways in 23 years, an airport for 34 million passengers and almost 5% of GDP on defence.' } },
  { a3: 'JPN', dil: 11, nazev: 'Japonsko', popis: 'Vlaky 320 km/h, nejdéle žijící ženy na světě a 9 milionů prázdných domů a bytů.', datum: '2026-10-25', instagram: '', en: { popis: 'Trains at 320 km/h, the longest-living women in the world and 9 million empty homes.' } },
  { a3: 'HUN', dil: 12, nazev: 'Maďarsko', popis: 'O pětinu větší než Česko, o 1,4 milionu lidí méně a metro jezdí o 78 let déle než pražské.', datum: '2026-11-06', instagram: 'https://www.instagram.com/reel/DfZyZrpIeNU/', en: { popis: 'A fifth larger than Czechia, 1.4 million fewer people, and its metro has been running 78 years longer than Prague’s.' } },
  { a3: 'DEU', dil: 13, nazev: 'Německo', popis: 'Nejdelší hranice a skoro třetina našeho vývozu. Za poslední tři roky ale Česko vyrostlo o 3,9 % a Německo kleslo o 0,8 %.', datum: '2026-11-21', instagram: 'https://www.instagram.com/reel/DgAfCzkBBoY/', en: { popis: 'Our longest border and almost a third of Czech exports. But over the last three years Czechia grew by 3.9% while Germany shrank by 0.8%.' } },
  { a3: 'AUT', dil: 14, nazev: 'Rakousko', popis: 'Dvě třetiny země v Alpách, 392 let pod stejnými Habsburky a Mozart, který Dona Giovanniho poprvé uvedl v Praze.', datum: '2026-12-08', instagram: 'https://www.instagram.com/reel/DgsRr5-BMcl/', en: { popis: 'Two thirds of the country in the Alps, 392 years under the same Habsburgs and Mozart, who premiered Don Giovanni in Prague.' } },
];

// Díly s texty podle jazyka stránky (anglicky název země a popis z en)
export const epizody: Epizoda[] = SEZNAM.map((e) => dvojjazycne({ ...e, en: { nazev: (zemeEn as Record<string, string>)[e.a3] ?? e.nazev, ...e.en } }));
// Jen české texty: archiv videí a další místa, která jsou jen česky
export const epizodyCesky: Epizoda[] = SEZNAM.map(({ en, ...e }) => e);

export const posledniDil = epizody[epizody.length - 1];
