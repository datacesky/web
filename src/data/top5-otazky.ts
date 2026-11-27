// Obsah hry Pětiboj (/hry/petiboj/, dřív Top 5 dne). Čísla jsou v public/data/hra-top5.json, tady jsou texty otázek
// a ručně psané seznamy (hlavní města, značky, firmy, zajímavá čísla o Česku).
// Hra si z toho každý den poskládá 5 otázek (src/lib/top5.ts), pro všechny stejných.
//
// Přidat otázku: stačí nová položka do příslušného seznamu. Ilustrace (ic) jsou v src/lib/top5-ilustrace.ts.
// Fakta, která se mění (vlastník firmy, hlavní město), je potřeba občas zkontrolovat. Poslední kontrola: listopad 2026.

export type Format = 'velke' | 'usd' | 'let' | 'proc' | 'eu' | 'aut' | 'tuny' | 'kusy' | 'motorek' | 'des2' | 'dne' | 'kc';

/** Otázky „Kde je nejvíc…“: k = klíč v datech, sada W = svět, E = EU, K = kraje. {rok} se doplní z dat. */
export type Tema = { g: 'W' | 'E' | 'K'; k: string; ic: string; tag: string; q: string; qmin?: string; sub: string; f: Format; src: string; abs?: number };

export const TEMATA: Tema[] = [
  { g: 'W', k: 'obyv', ic: 'people', tag: 'Svět', q: 'Kde žije nejvíc lidí?', qmin: 'Kde žije nejméně lidí?', sub: 'Počet obyvatel', f: 'velke', src: 'Světová banka, {rok}' },
  { g: 'W', k: 'hdp', ic: 'money', tag: 'Svět', q: 'Kdo je nejbohatší?', sub: 'HDP na obyvatele v USD', f: 'usd', src: 'Světová banka, {rok}' },
  { g: 'W', k: 'doziti', ic: 'cake', tag: 'Svět', q: 'Kde se lidé dožijí nejvíc narozenin?', sub: 'Naděje dožití při narození', f: 'let', src: 'Světová banka, {rok}', abs: 0.8 },
  { g: 'W', k: 'lesy', ic: 'trees', tag: 'Svět', q: 'Kdo má nejvíc lesů?', qmin: 'Kdo má nejméně lesů?', sub: 'Podíl lesa na rozloze země', f: 'proc', src: 'Světová banka (FAO), {rok}' },
  { g: 'W', k: 'mob', ic: 'phone', tag: 'Svět', q: 'Kde mají nejvíc mobilů?', sub: 'Mobilní tarify na 100 obyvatel', f: 'kusy', src: 'Světová banka, {rok}' },
  { g: 'E', k: 'leave', ic: 'house', tag: 'Evropa', q: 'Kde mladí bydlí s rodiči nejdéle?', qmin: 'Kde se mladí stěhují od rodičů nejdřív?', sub: 'Průměrný věk při odchodu z domova', f: 'let', src: 'Eurostat, {rok}', abs: 0.4 },
  { g: 'E', k: 'alko', ic: 'beer', tag: 'Evropa', q: 'Kde je nejdražší alkohol?', qmin: 'Kde je nejlevnější alkohol?', sub: 'Cenová hladina, průměr EU = 100', f: 'eu', src: 'Eurostat, {rok}' },
  { g: 'E', k: 'rest', ic: 'cloche', tag: 'Evropa', q: 'Kde je nejdražší zajít na jídlo?', qmin: 'Kde je nejlevnější zajít na jídlo?', sub: 'Ceny restaurací a hotelů, průměr EU = 100', f: 'eu', src: 'Eurostat, {rok}' },
  { g: 'E', k: 'auta', ic: 'car', tag: 'Evropa', q: 'Kde mají nejvíc aut?', qmin: 'Kde mají nejméně aut?', sub: 'Osobní auta na 1 000 obyvatel', f: 'aut', src: 'Eurostat, {rok}' },
  { g: 'K', k: 'brambory', ic: 'potato', tag: 'Česko', q: 'Kde se urodí nejvíc brambor?', sub: 'Sklizeň brambor za rok', f: 'tuny', src: 'ČSÚ, 2024' },
  { g: 'K', k: 'kravy', ic: 'cow', tag: 'Česko', q: 'Kde žije nejvíc krav?', sub: 'Počet krav (Prahu a Středočeský kraj ČSÚ vykazuje společně, proto chybí)', f: 'kusy', src: 'ČSÚ, k 31. 12. 2024' },
  { g: 'K', k: 'prasata', ic: 'pig', tag: 'Česko', q: 'Kde je nejvíc prasat?', sub: 'Počet prasat (bez Prahy a Středočeského kraje)', f: 'kusy', src: 'ČSÚ, k 31. 12. 2024' },
  { g: 'K', k: 'ovce', ic: 'sheep', tag: 'Česko', q: 'Kde se pase nejvíc ovcí?', sub: 'Počet ovcí (bez Prahy a Středočeského kraje)', f: 'kusy', src: 'ČSÚ, k 31. 12. 2024' },
  { g: 'K', k: 'moto', ic: 'moto', tag: 'Česko', q: 'Kde jezdí nejvíc motorek?', qmin: 'Kde jezdí nejméně motorek?', sub: 'Motocykly na 1 000 obyvatel', f: 'motorek', src: 'Ministerstvo dopravy přes ČSÚ, k 31. 12. 2024' },
  { g: 'K', k: 'rozvody', ic: 'heart', tag: 'Česko', q: 'Kde se nejvíc rozvádějí?', qmin: 'Kde se nejméně rozvádějí?', sub: 'Rozvody na 1 000 obyvatel', f: 'des2', src: 'ČSÚ, 2024' },
  { g: 'K', k: 'zenich', ic: 'rings', tag: 'Česko', q: 'Kde se muži žení nejpozději?', qmin: 'Kde se muži žení nejdřív?', sub: 'Průměrný věk ženicha při prvním sňatku', f: 'let', src: 'ČSÚ, 2024', abs: 0.3 },
  { g: 'K', k: 'turiste', ic: 'suitcase', tag: 'Česko', q: 'Kde turisté zůstávají nejdéle?', qmin: 'Kde turisté zůstávají nejkratší dobu?', sub: 'Průměrná délka pobytu v ubytovacích zařízeních', f: 'dne', src: 'ČSÚ, 2024' },
  { g: 'K', k: 'muzea', ic: 'museum', tag: 'Česko', q: 'Kde je nejvíc muzeí a galerií?', sub: 'Muzea, galerie a památníky v provozu', f: 'kusy', src: 'Národní institut pro kulturu přes ČSÚ, 2024' },
  { g: 'K', k: 'plodnost', ic: 'stroller', tag: 'Česko', q: 'Kde se rodí nejvíc dětí?', qmin: 'Kde se rodí nejméně dětí?', sub: 'Průměrný počet dětí na jednu ženu', f: 'des2', src: 'ČSÚ, 2024' },
  { g: 'K', k: 'mzda', ic: 'wallet', tag: 'Česko', q: 'Kde se nejvíc vydělává?', qmin: 'Kde se vydělává nejméně?', sub: 'Průměrná hrubá měsíční mzda', f: 'kc', src: 'ČSÚ, 2025 (předběžné)' },
];

/** Hlavní města: první je správně, další jsou velká města téhož státu jako záludné možnosti. Klíč = kód státu. */
export const HLAVNI_MESTA: Record<string, string[]> = {
  AUT: ['Vídeň', 'Salcburk'], BEL: ['Brusel', 'Antverpy'], BGR: ['Sofie', 'Plovdiv'], HRV: ['Záhřeb', 'Split'], CYP: ['Nikósie', 'Limassol'],
  CZE: ['Praha', 'Brno'], DNK: ['Kodaň', 'Aarhus'], EST: ['Tallinn', 'Tartu'], FIN: ['Helsinky', 'Turku'], FRA: ['Paříž', 'Marseille'],
  DEU: ['Berlín', 'Mnichov', 'Hamburk'], GRC: ['Atény', 'Soluň'], HUN: ['Budapešť', 'Debrecín'], IRL: ['Dublin', 'Cork'], ITA: ['Řím', 'Milán'],
  LVA: ['Riga'], LTU: ['Vilnius', 'Kaunas'], LUX: ['Lucemburk'], MLT: ['Valletta'], NLD: ['Amsterdam', 'Rotterdam'], POL: ['Varšava', 'Krakov'],
  PRT: ['Lisabon', 'Porto'], ROU: ['Bukurešť', 'Kluž'], SVK: ['Bratislava', 'Košice'], SVN: ['Lublaň', 'Maribor'], ESP: ['Madrid', 'Barcelona'],
  SWE: ['Stockholm', 'Göteborg'], GBR: ['Londýn', 'Manchester'], NOR: ['Oslo', 'Bergen'], CHE: ['Bern', 'Curych', 'Ženeva'],
  UKR: ['Kyjev', 'Charkov', 'Lvov'], SRB: ['Bělehrad', 'Novi Sad'], ISL: ['Reykjavík'], TUR: ['Ankara', 'Istanbul', 'Izmir'],
  USA: ['Washington', 'New York', 'Los Angeles'], CAN: ['Ottawa', 'Toronto', 'Montreal', 'Vancouver'], MEX: ['Ciudad de México', 'Guadalajara'],
  BRA: ['Brasília', 'Rio de Janeiro', 'São Paulo'], ARG: ['Buenos Aires', 'Córdoba'], CHN: ['Peking', 'Šanghaj'], IND: ['Nové Dillí', 'Bombaj', 'Kalkata'],
  JPN: ['Tokio', 'Ósaka'], KOR: ['Soul', 'Pusan'], AUS: ['Canberra', 'Sydney', 'Melbourne'], EGY: ['Káhira', 'Alexandrie'], NGA: ['Abuja', 'Lagos'],
  SAU: ['Rijád', 'Džidda'], VNM: ['Hanoj', 'Ho Či Minovo Město'], THA: ['Bangkok', 'Čiang Mai'], NZL: ['Wellington', 'Auckland'],
  CHL: ['Santiago de Chile'], MAR: ['Rabat', 'Casablanca', 'Marrákeš'], PHL: ['Manila', 'Cebu'], KEN: ['Nairobi', 'Mombasa'],
  ETH: ['Addis Abeba'], PAK: ['Islámábád', 'Karáčí', 'Láhaur'], BGD: ['Dháka', 'Čittagong'],
};

/** Města k otázkám o značkách: [zeměpisná šířka, délka, kraj]. Slouží i jako špatné možnosti. */
export const MESTA_ZNACEK: Record<string, [number, number, string]> = {
  'Plzeň': [49.747, 13.378, 'Plzeňský'], 'České Budějovice': [48.975, 14.474, 'Jihočeský'], 'Nošovice': [49.656, 18.43, 'Moravskoslezský'],
  'Velké Popovice': [49.922, 14.639, 'Středočeský'], 'Humpolec': [49.541, 15.359, 'Vysočina'], 'Brno': [49.195, 16.608, 'Jihomoravský'],
  'Karlovy Vary': [50.231, 12.871, 'Karlovarský'], 'Mladá Boleslav': [50.411, 14.903, 'Středočeský'], 'Kopřivnice': [49.599, 18.145, 'Moravskoslezský'],
  'Loštice': [49.745, 16.929, 'Olomoucký'], 'Kyselka': [50.265, 12.999, 'Karlovarský'], 'Týnec nad Sázavou': [49.834, 14.59, 'Středočeský'],
  'Hradec Králové': [50.209, 15.833, 'Královéhradecký'], 'Skuteč': [49.844, 15.997, 'Pardubický'], 'Zlín': [49.226, 17.667, 'Zlínský'],
  'Praha': [50.088, 14.421, 'Praha'], 'Ostrava': [49.835, 18.293, 'Moravskoslezský'], 'Olomouc': [49.594, 17.251, 'Olomoucký'],
  'Liberec': [50.767, 15.056, 'Liberecký'], 'Pardubice': [50.038, 15.779, 'Pardubický'], 'Jihlava': [49.396, 15.591, 'Vysočina'],
  'Žatec': [50.327, 13.546, 'Ústecký'], 'Opava': [49.938, 17.903, 'Moravskoslezský'], 'Kutná Hora': [49.948, 15.268, 'Středočeský'],
  'Třeboň': [49.004, 14.771, 'Jihočeský'], 'Ústí nad Labem': [50.661, 14.032, 'Ústecký'], 'Telč': [49.184, 15.453, 'Vysočina'],
};

/** Odkud je značka: [otázka, správné město z MESTA_ZNACEK, ilustrace] */
export const ZNACKY_MESTA: [string, string, string][] = [
  ['Kde se vaří Pilsner Urquell?', 'Plzeň', 'beer'], ['Kde se vaří pivo Radegast?', 'Nošovice', 'beer'], ['Kde se vaří pivo Kozel?', 'Velké Popovice', 'beer'],
  ['Kde se vaří pivo Bernard?', 'Humpolec', 'beer'], ['Kde se vaří Staropramen?', 'Praha', 'beer'], ['Kde se vyrábí Becherovka?', 'Karlovy Vary', 'bottle'],
  ['Kde se stáčí minerálka Mattoni?', 'Kyselka', 'bottle'], ['Kde sídlí Škoda Auto?', 'Mladá Boleslav', 'car'], ['Kde se vyrábějí náklaďáky Tatra?', 'Kopřivnice', 'car'],
  ['Kde se vyrábějí Olomoucké tvarůžky?', 'Loštice', 'cheese'], ['Kde se vyrábějí motorky Jawa?', 'Týnec nad Sázavou', 'moto'], ['Kde se vyrábějí klavíry Petrof?', 'Hradec Králové', 'factory'],
  ['Kde se vyrábějí pastelky Koh-i-noor?', 'České Budějovice', 'factory'], ['Kde se vyrábí sklo Moser?', 'Karlovy Vary', 'factory'], ['Kde se vyrábějí boty Botas?', 'Skuteč', 'factory'],
  ['Kde založil Tomáš Baťa svou firmu?', 'Zlín', 'factory'], ['Kde se vyrábějí traktory Zetor?', 'Brno', 'factory'],
];

/** Kdo vyrábí nebo vlastní: [otázka, správně, 4 špatné možnosti, ilustrace]. Becherovka patří od 1. 5. 2024 skupině Maspex. */
export const ZNACKY_FIRMY: [string, string, string[], string][] = [
  ['Kdo vyrábí Studentskou pečeť?', 'Orion', ['Opavia', 'Sedita', 'Hamé', 'Kofola'], 'choco'],
  ['Kdo vyrábí Lentilky?', 'Orion', ['Opavia', 'Sedita', 'Hamé', 'Bonavita'], 'choco'],
  ['Pod jakou značkou se prodává Fidorka?', 'Opavia', ['Orion', 'Sedita', 'Hamé', 'Kofola'], 'choco'],
  ['Komu dnes patří Plzeňský Prazdroj?', 'Asahi', ['Heineken', 'Carlsberg', 'AB InBev', 'Molson Coors'], 'beer'],
  ['Komu patří Škoda Auto?', 'Volkswagen', ['Renault', 'Toyota', 'Hyundai', 'Stellantis'], 'car'],
  ['Komu od roku 2024 patří Becherovka?', 'Maspex', ['Pernod Ricard', 'Diageo', 'Stock Spirits', 'Jägermeister'], 'bottle'],
  ['Pod kterou firmu dnes patří antivir Avast?', 'Gen Digital', ['Microsoft', 'Google', 'Seznam.cz', 'Kaspersky'], 'phone'],
];

/** Zajímavá čísla o Česku pro otázky „Kolik?“ (možnosti se zaokrouhlí, po odpovědi se ukáže přesné číslo) */
export type Fakt = { q: string; v: number; u: string; ic: string; src: string; sub?: string };
export const FAKTA: Fakt[] = [
  { q: 'Kolik obcí je v Česku?', v: 6258, u: 'obcí', ic: 'pin', src: 'ČSÚ, 2025' },
  { q: 'Kolik krav žije v Česku?', v: 579648, u: 'krav', ic: 'cow', src: 'ČSÚ, k 31. 12. 2024' },
  { q: 'Kolik prasat se chová v Česku?', v: 1421823, u: 'prasat', ic: 'pig', src: 'ČSÚ, k 31. 12. 2024' },
  { q: 'Kolik ovcí je v Česku?', v: 180368, u: 'ovcí', ic: 'sheep', src: 'ČSÚ, k 31. 12. 2024' },
  { q: 'Kolik osobních aut je registrováno v Česku?', v: 6638172, u: 'aut', sub: 'Včetně dodávek', ic: 'car', src: 'Ministerstvo dopravy přes ČSÚ, k 31. 12. 2024' },
  { q: 'Kolik motorek je registrováno v Česku?', v: 1340677, u: 'motorek', ic: 'moto', src: 'Ministerstvo dopravy přes ČSÚ, k 31. 12. 2024' },
  { q: 'Kolik svateb bylo v Česku v roce 2024?', v: 44486, u: 'svateb', ic: 'rings', src: 'ČSÚ, 2024' },
  { q: 'Kolik rozvodů bylo v Česku v roce 2024?', v: 20796, u: 'rozvodů', ic: 'heart', src: 'ČSÚ, 2024' },
  { q: 'Kolik dětí se v Česku narodilo v roce 2025?', v: 77636, u: 'dětí', ic: 'stroller', src: 'ČSÚ, 2025 (předběžné)' },
  { q: 'Kolik hostů ubytovaly české hotely, penziony a kempy v roce 2024?', v: 22809595, u: 'hostů', ic: 'suitcase', src: 'ČSÚ, 2024' },
  { q: 'Kolik muzeí, galerií a památníků je v Česku?', v: 487, u: '', ic: 'museum', src: 'Národní institut pro kulturu přes ČSÚ, 2024' },
  { q: 'Kolik obyvatel má Česko?', v: 10915839, u: 'lidí', ic: 'people', src: 'ČSÚ, k 31. 12. 2025 (předběžné)' },
  { q: 'Kolik tun brambor se v Česku sklidilo v roce 2024?', v: 655513, u: 't', ic: 'potato', src: 'ČSÚ, 2024' },
  { q: 'Jaká byla v Česku průměrná hrubá mzda v roce 2025?', v: 49215, u: 'Kč', ic: 'wallet', src: 'ČSÚ, 2025 (předběžné)' },
];
