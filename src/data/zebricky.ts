// Žebříčky z našich videí, které nemají vlastní graf v src/content/grafy.
// Čísla jsou z finálních verzí videí (Deník videí) a ze zdrojů uvedených u videa.
// Názvy zemí se berou ze src/lib/svet.ts podle kódu (a3), ostatní názvy mají anglickou podobu v poli en.

export type Polozka = { nazev: string; en?: string; a3?: string; hodnota: number; pod?: string; podEn?: string };

// Vývoz hraček (HS 9503), rok 2023, miliardy USD. UN Comtrade, video 28. 11. 2026.
export const HRACKY = {
  zdroj: 'UN Comtrade (HS 9503)', zdrojUrl: 'https://comtradeplus.un.org/', rok: '2023',
  polozky: [
    { nazev: 'Čína', a3: 'CHN', hodnota: 40.5 }, { nazev: 'Česko', a3: 'CZE', hodnota: 3.3 }, { nazev: 'Německo', a3: 'DEU', hodnota: 2.1 },
    { nazev: 'Nizozemsko', a3: 'NLD', hodnota: 1.5 }, { nazev: 'Vietnam', a3: 'VNM', hodnota: 1.4 }, { nazev: 'USA', a3: 'USA', hodnota: 1.3 },
    { nazev: 'Polsko', a3: 'POL', hodnota: 1.1 }, { nazev: 'Mexiko', a3: 'MEX', hodnota: 1.0 }, { nazev: 'Francie', a3: 'FRA', hodnota: 0.93 },
    { nazev: 'Hongkong', a3: 'HKG', hodnota: 0.86 },
  ] as Polozka[],
  // Kde se hračky v Česku vyrábějí (zdroje u videa: LEGO, CzechInvest, Ravensburger, E15, Forbes)
  vyrobci: [
    { nazev: 'LEGO', pod: 'Kladno' }, { nazev: 'Playmobil', pod: 'Cheb' }, { nazev: 'Ravensburger', pod: 'Polička' },
    { nazev: 'Merkur', pod: 'Police nad Metují' }, { nazev: 'Detoa', pod: 'Jizerské hory', podEn: 'Jizera Mountains' },
  ] as Polozka[],
};

// Jaderné hlavice ve vojenských zásobách, začátek roku 2026. FAS, Status of World Nuclear Forces (ověřeno 16. 12. 2026).
export const HLAVICE = {
  zdroj: 'Federation of American Scientists', zdrojUrl: 'https://fas.org/initiative/status-world-nuclear-forces/', rok: '2026',
  celkem: 12187, // celkový inventář včetně vyřazených hlavic čekajících na rozebrání
  polozky: [
    { nazev: 'Rusko', a3: 'RUS', hodnota: 4400 }, { nazev: 'USA', a3: 'USA', hodnota: 3700 }, { nazev: 'Čína', a3: 'CHN', hodnota: 620 },
    { nazev: 'Francie', a3: 'FRA', hodnota: 290 }, { nazev: 'Velká Británie', a3: 'GBR', hodnota: 225 }, { nazev: 'Indie', a3: 'IND', hodnota: 190 },
    { nazev: 'Pákistán', a3: 'PAK', hodnota: 170 }, { nazev: 'Izrael', a3: 'ISR', hodnota: 90 }, { nazev: 'Severní Korea', a3: 'PRK', hodnota: 60 },
  ] as Polozka[],
};

// Největší ostrovy světa (Austrálie se počítá jako kontinent), km². USGS Global Islands, video 2. 11. 2026.
export const OSTROVY = {
  zdroj: 'USGS Global Islands, Česko: ČSÚ', zdrojEn: 'USGS Global Islands, Czechia: Czech Statistical Office',
  zdrojUrl: 'https://www.usgs.gov/tools/global-island-explorer', rok: '2014',
  cesko: 78871,
  polozky: [
    { nazev: 'Grónsko', en: 'Greenland', a3: 'GRL', hodnota: 2108459, pod: 'Dánské království', podEn: 'Kingdom of Denmark' },
    { nazev: 'Nová Guinea', en: 'New Guinea', a3: 'PNG', hodnota: 773751, pod: 'Indonésie, Papua-Nová Guinea', podEn: 'Indonesia, Papua New Guinea' },
    { nazev: 'Borneo', en: 'Borneo', a3: 'IDN', hodnota: 723154, pod: 'Indonésie, Malajsie, Brunej', podEn: 'Indonesia, Malaysia, Brunei' },
    { nazev: 'Madagaskar', en: 'Madagascar', a3: 'MDG', hodnota: 592521, pod: 'Madagaskar', podEn: 'Madagascar' },
    { nazev: 'Baffinův ostrov', en: 'Baffin Island', a3: 'CAN', hodnota: 507205, pod: 'Kanada', podEn: 'Canada' },
    { nazev: 'Sumatra', en: 'Sumatra', a3: 'IDN', hodnota: 428134, pod: 'Indonésie', podEn: 'Indonesia' },
  ] as Polozka[],
};

// Nejdelší řeky Evropy, jen hlavní toky bez přítoků (Kama a Oka by jinak byly 7. a 8.), km.
// Délky z jedné tabulky Wikipedie, Labe podle ČSÚ (1 094 km). Video 13. 11. 2026. Hodnota pod = počet států.
export const REKY = {
  zdroj: 'Wikipedia (List of rivers of Europe), Labe: ČSÚ', zdrojEn: 'Wikipedia (List of rivers of Europe), Elbe: Czech Statistical Office',
  zdrojUrl: 'https://en.wikipedia.org/wiki/List_of_rivers_of_Europe', rok: '',
  polozky: [
    { nazev: 'Volga', en: 'Volga', hodnota: 3690, pod: '1' }, { nazev: 'Dunaj', en: 'Danube', hodnota: 2860, pod: '10' },
    { nazev: 'Ural', en: 'Ural', hodnota: 2428, pod: '2' }, { nazev: 'Dněpr', en: 'Dnieper', hodnota: 2290, pod: '3' },
    { nazev: 'Don', en: 'Don', hodnota: 1950, pod: '1' }, { nazev: 'Pečora', en: 'Pechora', hodnota: 1809, pod: '1' },
    { nazev: 'Dněstr', en: 'Dniester', hodnota: 1352, pod: '2' }, { nazev: 'Rýn', en: 'Rhine', hodnota: 1236, pod: '6' },
    { nazev: 'Labe', en: 'Elbe', a3: 'CZE', hodnota: 1094, pod: '2' }, { nazev: 'Visla', en: 'Vistula', hodnota: 1047, pod: '1' },
  ] as Polozka[],
};

// Mistrovské tituly klubů extraligy 2026/27 (mistři ČSR 1937–1993 a ČR 1994–2026; 2020 bez mistra).
// Tituly Rudé hvězdy a ZKL Brno se počítají Kometě. Video 13. 11. 2026, zdroje hokej.cz, ČTK, přehledy mistrů.
export const HOKEJ = {
  zdroj: 'hokej.cz, ČTK, přehledy mistrů ČSR a ČR', zdrojEn: 'hokej.cz, ČTK, lists of Czechoslovak and Czech champions',
  zdrojUrl: 'https://www.hokej.cz/', rok: '1937–2026',
  polozky: [
    { nazev: 'Kometa Brno', hodnota: 14 }, { nazev: 'Sparta Praha', hodnota: 8 }, { nazev: 'Pardubice', hodnota: 7 },
    { nazev: 'Třinec', hodnota: 6 }, { nazev: 'Kladno', hodnota: 6 }, { nazev: 'Vítkovice', hodnota: 2 },
    { nazev: 'Liberec', hodnota: 1 }, { nazev: 'Litvínov', hodnota: 1 }, { nazev: 'Plzeň', hodnota: 1 },
    { nazev: 'Karlovy Vary', hodnota: 1 }, { nazev: 'Olomouc', hodnota: 1 }, { nazev: 'České Budějovice', hodnota: 1 },
    { nazev: 'Mladá Boleslav', hodnota: 0 }, { nazev: 'Hradec Králové', hodnota: 0 },
  ] as Polozka[],
  mimo: { nazev: 'Dukla Jihlava', hodnota: 12 },
};

// Nejsledovanější štědrovečerní premiéry ČT od roku 1997, miliony diváků 4+ (živě + týž den ze záznamu).
// ATO – Nielsen; tabulka J. Kunstová, FSV UK (2026), ověřeno s daty ČT. Carousel 13. 12. 2026.
export const POHADKY = {
  zdroj: 'ATO – Nielsen, J. Kunstová (FSV UK)', zdrojUrl: 'https://dspace.cuni.cz/handle/20.500.11956/215204', rok: '1997–2025',
  polozky: [
    { nazev: 'Princezna ze mlejna 2', hodnota: 4.10, pod: '2001' }, { nazev: 'Anděl Páně 2', hodnota: 3.43, pod: '2017' },
    { nazev: 'Pravý rytíř', hodnota: 3.05, pod: '2016' }, { nazev: 'Lotrando a Zubejda', hodnota: 3.03, pod: '1998' },
    { nazev: 'O vánoční hvězdě', hodnota: 2.98, pod: '2020' }, { nazev: 'Jak si nevzít princeznu', hodnota: 2.94, pod: '2021' },
    { nazev: 'Tajemství staré bambitky 2', hodnota: 2.84, pod: '2022' }, { nazev: 'RumplCimprCampr', hodnota: 2.84, pod: '1997' },
    { nazev: 'Princezna a půl království', hodnota: 2.80, pod: '2019' }, { nazev: 'Kouzelník Žito', hodnota: 2.77, pod: '2018' },
  ] as Polozka[],
  letos: 'Krakonoš a básník',
};

// Nejrychlejší přímý autobus z Prahy do hlavních měst, minuty. Jízdní řád FlixBus (GTFS) platný od 4. 11. 2026,
// spoje v týdnu 9.–15. 11. 2026 z kterékoli pražské zastávky. Video 8. 11. 2026.
export const AUTOBUSY = {
  zdroj: 'FlixBus, jízdní řád (GTFS)', zdrojEn: 'FlixBus timetable (GTFS)', zdrojUrl: 'https://www.flixbus.cz/', rok: '2026',
  polozky: [
    { nazev: 'Vídeň', en: 'Vienna', a3: 'AUT', hodnota: 234 }, { nazev: 'Berlín', en: 'Berlin', a3: 'DEU', hodnota: 245 },
    { nazev: 'Bratislava', en: 'Bratislava', a3: 'SVK', hodnota: 250 }, { nazev: 'Budapešť', en: 'Budapest', a3: 'HUN', hodnota: 371 },
    { nazev: 'Varšava', en: 'Warsaw', a3: 'POL', hodnota: 505 }, { nazev: 'Záhřeb', en: 'Zagreb', a3: 'HRV', hodnota: 530 },
    { nazev: 'Lublaň', en: 'Ljubljana', a3: 'SVN', hodnota: 570 }, { nazev: 'Bern', en: 'Bern', a3: 'CHE', hodnota: 655 },
    { nazev: 'Amsterdam', en: 'Amsterdam', a3: 'NLD', hodnota: 765 }, { nazev: 'Paříž', en: 'Paris', a3: 'FRA', hodnota: 765 },
    { nazev: 'Kodaň', en: 'Copenhagen', a3: 'DNK', hodnota: 775 }, { nazev: 'Brusel', en: 'Brussels', a3: 'BEL', hodnota: 809 },
    { nazev: 'Bělehrad', en: 'Belgrade', a3: 'SRB', hodnota: 835 }, { nazev: 'Řím', en: 'Rome', a3: 'ITA', hodnota: 1260 },
    { nazev: 'Bukurešť', en: 'Bucharest', a3: 'ROU', hodnota: 1330 }, { nazev: 'Oslo', en: 'Oslo', a3: 'NOR', hodnota: 1385 },
    { nazev: 'Londýn', en: 'London', a3: 'GBR', hodnota: 1395 }, { nazev: 'Kyjev', en: 'Kyiv', a3: 'UKR', hodnota: 1405 },
  ] as Polozka[],
};

// Zaměstnanci na 100 obyvatel ve městech s rozšířenou působností (206 ORP). Obce v datech – Města práce (2026),
// zaměstnanci podle přílohy vyhlášky o RUD 2025. Carousel 19. 11. 2026.
export const PRACE = {
  zdroj: 'Obce v datech – Města práce', zdrojUrl: 'https://www.obcevdatech.cz/', rok: '2025', pocet: 206,
  polozky: [
    { nazev: 'Mladá Boleslav', hodnota: 126.3, pod: 'Středočeský kraj' }, { nazev: 'Rychnov nad Kněžnou', hodnota: 97.5, pod: 'Královéhradecký kraj' },
    { nazev: 'Otrokovice', hodnota: 97.4, pod: 'Zlínský kraj' }, { nazev: 'Lanškroun', hodnota: 93.0, pod: 'Pardubický kraj' },
    { nazev: 'Olomouc', hodnota: 92.4, pod: 'Olomoucký kraj' }, { nazev: 'Vysoké Mýto', hodnota: 91.0, pod: 'Pardubický kraj' },
    { nazev: 'Brno', hodnota: 88.9, pod: 'Jihomoravský kraj' }, { nazev: 'Mohelnice', hodnota: 87.7, pod: 'Olomoucký kraj' },
    { nazev: 'Hustopeče', hodnota: 86.8, pod: 'Jihomoravský kraj' }, { nazev: 'České Budějovice', hodnota: 86.5, pod: 'Jihočeský kraj' },
  ] as Polozka[],
  praha: { nazev: 'Praha', en: 'Prague', hodnota: 82.3, poradi: 16 },
};

// Spotify Wrapped 2026 v Česku (poslechy 1. 1. až polovina listopadu). Spotify počty přehrání nezveřejňuje, jen pořadí.
// Pod jménem dvě nejhranější skladby interpreta. Video 2. 12. 2026.
export const SPOTIFY = {
  zdroj: 'Spotify Wrapped 2026 (Česko)', zdrojEn: 'Spotify Wrapped 2026 (Czechia)', zdrojUrl: 'https://newsroom.spotify.com/', rok: '2026',
  interpreti: [
    { nazev: 'PTK', pod: 'Baby a Benzo, PTK OG' }, { nazev: 'Yzomandias', pod: 'Rolls, Painkillers' },
    { nazev: 'Viktor Sheen', pod: 'Až na měsíc, Stíny' }, { nazev: 'Calin', pod: 'Safír, Hannah Montana' },
    { nazev: 'Rico', pod: 'Nezhasnu, ULICE DRUHÁ MÁMA' }, { nazev: 'Kabát', pod: 'Malá dáma, Burlaci' },
  ] as Omit<Polozka, 'hodnota'>[],
  skladby: [
    { nazev: 'SuperStar', pod: 'Calin, Dollar Prync' }, { nazev: 'Pistácie', pod: 'Calin, Sofian Medjmedj' },
    { nazev: 'Vodka není voda', pod: 'Lbboy Bsc, Dorian, Freez247' },
  ] as Omit<Polozka, 'hodnota'>[],
};
