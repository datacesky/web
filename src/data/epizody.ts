// Díly série Česko vs. svět. a3 = třípísmenný kód země (ISO 3166-1).
// Nový díl přidáš na konec seznamu. Vlajka a srovnání s Českem se doplní samy podle kódu země.
// instagram: odkaz na reel. Dokud je prázdný, tlačítko vede na profil @data.cesky.
export type Epizoda = { a3: string; dil: number; nazev: string; popis: string; datum: string; instagram: string };

export const IG_PROFIL = 'https://www.instagram.com/data.cesky/';
export const odkazDilu = (e: Epizoda) => e.instagram || IG_PROFIL;

export const epizody: Epizoda[] = [
  { a3: 'PRT', dil: 1, nazev: 'Portugalsko', popis: 'Skoro stejně lidí, úplně jiná země.', datum: '2026-06-30', instagram: 'https://www.instagram.com/reel/DaNi-6Nq_zA/' },
  { a3: 'HND', dil: 2, nazev: 'Honduras', popis: 'Stejně lidí, úplně jiný svět.', datum: '2026-07-07', instagram: 'https://www.instagram.com/reel/DafTOOVqrFf/' },
  { a3: 'SWE', dil: 3, nazev: 'Švédsko', popis: 'Česko je 11. nejbezpečnější země světa, Švédsko 35. Ve štěstí ale Švédové vedou.', datum: '2026-07-21', instagram: 'https://www.instagram.com/reel/DbDuo5FqJfY/' },
  { a3: 'SVK', dil: 4, nazev: 'Slovensko', popis: 'Kdysi jeden stát, dnes dvě země.', datum: '2026-08-02', instagram: 'https://www.instagram.com/reel/DbiWOkRIeec/' },
  { a3: 'HRV', dil: 5, nazev: 'Chorvatsko', popis: 'Od Dubrovníku po Rovinj: Chorvatsko v číslech vedle Česka.', datum: '2026-08-17', instagram: 'https://www.instagram.com/reel/DcI-11Cht3D/' },
  { a3: 'AZE', dil: 6, nazev: 'Ázerbájdžán', popis: 'Skoro stejně obyvatel, ale 85,5 % vývozu tvoří ropa a plyn.', datum: '2026-08-29', instagram: 'https://www.instagram.com/reel/Dcn_nhBonTt/' },
  { a3: 'TUN', dil: 7, nazev: 'Tunisko', popis: 'Dvakrát větší než Česko a druhý největší producent olivového oleje.', datum: '2026-09-10', instagram: 'https://www.instagram.com/reel/DdG5P8yoYwZ/' },
  { a3: 'BOL', dil: 8, nazev: 'Bolívie', popis: 'Vejde se do ní 14× Česko a má 37 úředních jazyků.', datum: '2026-09-24', instagram: 'https://www.instagram.com/reel/Ddq_wGyoRBc/' },
  { a3: 'KHM', dil: 9, nazev: 'Kambodža', popis: '23 Pražských hradů v jednom chrámu, jezero, které se zvětší šestkrát, a král, který mluví česky.', datum: '2026-10-07', instagram: 'https://www.instagram.com/reel/DeMkb8GhUvM/' },
  { a3: 'POL', dil: 10, nazev: 'Polsko', popis: 'Skoro 5 000 km dálnic za 23 let, letiště pro 34 milionů cestujících a skoro 5 % HDP na armádu.', datum: '2026-10-17', instagram: 'https://www.instagram.com/reel/DemRih9hWZP/' },
  { a3: 'JPN', dil: 11, nazev: 'Japonsko', popis: 'Vlaky 320 km/h, nejdéle žijící ženy na světě a 9 milionů prázdných domů a bytů.', datum: '2026-10-25', instagram: '' },
  { a3: 'HUN', dil: 12, nazev: 'Maďarsko', popis: 'O pětinu větší než Česko, o 1,4 milionu lidí méně a metro jezdí o 78 let déle než pražské.', datum: '2026-11-06', instagram: 'https://www.instagram.com/reel/DfZyZrpIeNU/' },
  { a3: 'DEU', dil: 13, nazev: 'Německo', popis: 'Nejdelší hranice a skoro třetina našeho vývozu. Za poslední tři roky ale Česko vyrostlo o 3,9 % a Německo kleslo o 0,8 %.', datum: '2026-11-21', instagram: 'https://www.instagram.com/reel/DgAfCzkBBoY/' },
];

export const posledniDil = epizody[epizody.length - 1];
