// Období Historického okénka: záložky nad časovou osou, shrnutí v pravém sloupci a barva osy.
// Období na sebe navazují a dohromady pokryjí všechny roky. Pole „roky“ je jen text pro zobrazení.
// Čísla ve shrnutích jsou z OBYVATELE v historie-cas.ts (ČSÚ), události z UDALOSTI tamtéž.
export type Obdobi = {
  id: string; od: number; do: number; nazev: string; roky: string; barva: string; text: string;
  // obrázek z public/historie (historie-obrazky.json) a svislé vystředění výřezu v procentech
  obr: string; vyrez: number;
  // rok, na který mapa skočí po výběru období
  vrchol: number;
};
export const OBDOBI: Obdobi[] = [
  { id: 'slovane', od: 600, do: 832, nazev: 'Slované', roky: '600–832', barva: '#D2BC8E', obr: 'udalost-slovane', vyrez: 74, vrchol: 623,
    text: 'Slovanské kmeny sem přicházely od 6. století a společný stát neměly. Kolem roku 623 je proti Avarům spojil franský kupec Sámo, po jeho smrti se ale říše rozpadla. Písemných zpráv je málo, proto je mapa jen přibližná.' },
  { id: 'velka-morava', od: 833, do: 906, nazev: 'Velká Morava', roky: '833–906', barva: '#A7BC72', obr: 'osoba-cyril-metodej', vyrez: 78, vrchol: 884,
    text: 'První velký slovanský stát ve střední Evropě měl centrum na jižní Moravě. Konstantin a Metoděj sem přinesli první slovanské písmo a za Svatopluka byla říše největší. Kolem roku 906 zanikla pod nájezdy Maďarů.' },
  { id: 'premyslovci', od: 907, do: 1309, nazev: 'Přemyslovci', roky: '907–1306', barva: '#E6B843', obr: 'vladce-otakar2', vyrez: 72, vrchol: 1270,
    text: 'Přemyslovci sjednotili Čechy a připojili k nim Moravu. Z knížat se stali králové, od roku 1212 s dědičným titulem. Přemysl Otakar II. vládl od Krkonoš až k Jadranu, v roce 1306 ale rod vymřel po meči.' },
  { id: 'lucemburkove', od: 1310, do: 1418, nazev: 'Lucemburkové', roky: '1310–1419', barva: '#EA8567', obr: 'vladce-karel4', vyrez: 22, vrchol: 1355,
    text: 'Jan Lucemburský získal Slezsko, Horní Lužici a Chebsko. Karel IV. udělal z Prahy sídlo císaře, založil univerzitu i Nové Město a koupil Braniborsko. Za Václava IV. sílil spor o církev, který vyvrcholil upálením Jana Husa.' },
  { id: 'husite', od: 1419, do: 1470, nazev: 'Husité', roky: '1419–1471', barva: '#D8603C', obr: 'osoba-hus', vyrez: 60, vrchol: 1420,
    text: 'Čtyři roky po Husově smrti vypukla válka a husité odrazili pět křížových výprav. Boje ukončila bitva u Lipan v roce 1434. Králem se později stal Jiří z Poděbrad, jediný, který nepocházel z panovnického rodu.' },
  { id: 'jagellonci', od: 1471, do: 1525, nazev: 'Jagellonci', roky: '1471–1526', barva: '#C79A6B', obr: 'obdobi-jagellonci', vyrez: 82, vrchol: 1490,
    text: 'Vladislav Jagellonský se o české země nejdřív dělil s uherským králem Matyášem Korvínem. Od roku 1490 vládl Čechám i Uhrám a sídlil v Budíně. Jeho syn Ludvík zahynul v roce 1526 na útěku z bitvy u Moháče.' },
  { id: 'habsburkove', od: 1526, do: 1739, nazev: 'Habsburkové', roky: '1526–1740', barva: '#8FA6D6', obr: 'udalost-bila-hora', vyrez: 66, vrchol: 1620,
    text: 'Habsburky si česká šlechta zvolila, skoro po sto letech proti nim povstala a na Bílé hoře prohrála. Následovala třicetiletá válka, zákaz jiné než katolické víry a ztráta Lužice. Lidí ubylo z 2 – 2,4 milionu na 1,7 milionu.' },
  { id: 'osvicenstvi', od: 1740, do: 1791, nazev: 'Osvícenství', roky: '1740–1792', barva: '#B79ADB', obr: 'vladce-marie-terezie', vyrez: 40, vrchol: 1742,
    text: 'Marie Terezie přišla o většinu Slezska, ale zavedla povinnou školní docházku. Josef II. zrušil nevolnictví a povolil i jiná vyznání než katolické. Mezi lety 1754 a 1787 přibylo skoro 800 tisíc obyvatel.' },
  { id: 'stoleti-19', od: 1792, do: 1917, nazev: '19. století', roky: '1792–1918', barva: '#7DBBE0', obr: 'obdobi-19-stoleti', vyrez: 50, vrchol: 1848,
    text: 'Po kolejích přijely první vlaky, zmizela robota a čeština se vrátila do vědy, literatury i na jeviště Národního divadla. Obyvatel přibylo ze 4,8 na 10 milionů. Monarchii nakonec rozbila první světová válka.' },
  { id: 'republika', od: 1918, do: 1937, nazev: '1. republika', roky: '1918–1938', barva: '#5E9BEA', obr: 'udalost-vznik-csr', vyrez: 45, vrchol: 1920,
    text: '28. října 1918 vzniklo Československo a prvním prezidentem se stal T. G. Masaryk. Demokratický stát sahal od Chebu až po Podkarpatskou Rus. Na začátku 30. let ho tvrdě zasáhla hospodářská krize.' },
  { id: 'okupace', od: 1938, do: 1944, nazev: 'Okupace', roky: '1938–1945', barva: '#A39C93', obr: 'udalost-mnichov', vyrez: 55, vrchol: 1939,
    text: 'Mnichovská dohoda vzala republice pohraničí a 15. března 1939 obsadila zbytek českých zemí německá armáda. Přišly nucené práce, holocaust a po atentátu na Heydricha vyhlazení Lidic a Ležáků.' },
  { id: 'komunismus', od: 1945, do: 1989, nazev: 'Komunismus', roky: '1945–1989', barva: '#E0665A', obr: 'udalost-prazske-jaro', vyrez: 35, vrchol: 1948,
    text: 'Po válce muselo odejít kolem tří milionů Němců a v únoru 1948 převzali moc komunisté. Uvolnění během Pražského jara ukončila v srpnu 1968 okupace. Režim padl až po listopadu 1989.' },
  { id: 'cesko', od: 1990, do: 2026, nazev: 'Česko', roky: 'od roku 1990', barva: '#F0A04B', obr: 'obdobi-cesko', vyrez: 42, vrchol: 1993,
    text: 'Vrátila se demokracie a 1. ledna 1993 se Československo pokojně rozdělilo. Česko vstoupilo do NATO (1999) a do Evropské unie (2004). Hranice má skoro stejné, jaké měly české země v roce 1920.' },
];
export const obdobiProRok = (rok: number) => OBDOBI.find((o) => rok >= o.od && rok <= o.do) ?? OBDOBI[OBDOBI.length - 1];
