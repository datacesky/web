// Historické okénko (/historie/): období českého státu na mapě v čase.
// Mapu kreslí skripty/historie_mapa.py do src/data/historie-mapa.json (klíče vrstev = id období).
// Hranice jsou přibližné. Letopočty a fakta jsou z běžně dostupných přehledů dějin (ČT edu, Český rozhlas,
// Britannica, ČSÚ); u každého období je jen to, co se dá spolehlivě doložit.

export type Postava = { jmeno: string; role: string };
export type Obdobi = {
  id: string;
  od: number;
  do: number | null;
  roky: string;
  titul: string;
  text: string;
  fakta: [string, string][];
  postavy: Postava[];
  popisky: string[];
  mesta: string[];
  video?: { nazev: string; href: string };
};

export const OBDOBI: Obdobi[] = [
  {
    id: 'velka-morava', od: 833, do: 907, roky: '833–asi 907', titul: 'Velká Morava',
    text: 'První velký slovanský stát na našem území. Za knížete Svatopluka ovládal i Čechy, Slezsko a část Panonie. Zanikl začátkem 10. století po nájezdech Maďarů.',
    fakta: [['863', 'na Moravu přišli Konstantin (Cyril) a Metoděj'], ['870–894', 'vláda Svatopluka, největší rozmach']],
    postavy: [{ jmeno: 'Rostislav', role: 'pozval byzantské věrozvěsty' }, { jmeno: 'Svatopluk I.', role: 'za něj byla říše největší' }, { jmeno: 'Cyril a Metoděj', role: 'přinesli písmo hlaholici' }],
    popisky: ['Velká Morava'], mesta: ['Velehrad', 'Praha'],
  },
  {
    id: 'premyslovci', od: 870, do: 1306, roky: 'asi 870–1306', titul: 'Přemyslovci',
    text: 'Domácí rod vládl Čechám přes 400 let. Kolem roku 1029 k Čechám natrvalo připadla Morava a z knížectví se stalo dědičné království.',
    fakta: [['935', 'zavražděn kníže Václav, pozdější patron země'], ['1085', 'Vratislav II. prvním českým králem'], ['1212', 'Zlatá bula sicilská: dědičný královský titul']],
    postavy: [{ jmeno: 'Bořivoj I.', role: 'první doložený přemyslovský kníže' }, { jmeno: 'sv. Václav', role: 'kníže a patron české země' }, { jmeno: 'Přemysl Otakar I.', role: 'získal dědičný královský titul' }],
    popisky: ['Čechy', 'Morava'], mesta: ['Praha', 'Olomouc'],
    video: { nazev: 'České rody: Přemyslovci', href: '/videa/#q=premyslovci' },
  },
  {
    id: 'otakar', od: 1253, do: 1278, roky: '1253–1278', titul: 'Přemysl Otakar II.',
    text: 'Král železný a zlatý ovládl Rakousy, Štýrsko, Korutany a Kraňsko. Jeho panství sahalo od Krkonoš až k Jaderskému moři. Zemřel v bitvě na Moravském poli.',
    fakta: [['1265', 'založil České Budějovice'], ['1278', 'padl v bitvě na Moravském poli']],
    postavy: [{ jmeno: 'Přemysl Otakar II.', role: 'nejmocnější z Přemyslovců' }, { jmeno: 'Rudolf Habsburský', role: 'vítěz od Moravského pole' }],
    popisky: ['Čechy', 'Morava', 'Rakousy', 'Štýrsko, Korutany a Kraňsko'], mesta: ['Praha', 'Vídeň'],
    video: { nazev: 'České rody: Přemyslovci', href: '/videa/#q=premyslovci' },
  },
  {
    id: 'tri-koruny', od: 1300, do: 1306, roky: '1300–1306', titul: 'Tři koruny',
    text: 'Václav II. se stal i polským králem a jeho syn Václav III. přijal uherskou korunu. Roku 1306 byl Václav III. zavražděn v Olomouci a Přemyslovci po meči vymřeli.',
    fakta: [['1300', 'Václav II. korunován polským králem'], ['1301', 'Václav III. korunován uherským králem'], ['1306', 'vražda Václava III. v Olomouci']],
    postavy: [{ jmeno: 'Václav II.', role: 'český a polský král' }, { jmeno: 'Václav III.', role: 'poslední Přemyslovec po meči' }],
    popisky: ['Čechy', 'Polsko', 'Uhry'], mesta: ['Praha', 'Krakov', 'Budín'],
    video: { nazev: 'České rody: Přemyslovci', href: '/videa/#q=premyslovci' },
  },
  {
    id: 'lucemburkove', od: 1310, do: 1437, roky: '1310–1437', titul: 'Lucemburkové',
    text: 'Za Karla IV. byla Praha sídlem císaře a centrem Svaté říše římské. Ke Koruně české patřilo Slezsko a Lužice, v letech 1373–1415 i Braniborsko. Na konci období zemi zasáhly husitské války.',
    fakta: [['1348', 'založena pražská univerzita'], ['1355', 'Karel IV. korunován římským císařem'], ['1415', 'Jan Hus upálen v Kostnici']],
    postavy: [{ jmeno: 'Karel IV.', role: 'český král a římský císař' }, { jmeno: 'Jan Hus', role: 'kazatel a reformátor' }, { jmeno: 'Jan Žižka', role: 'husitský vojevůdce' }],
    popisky: ['Čechy', 'Morava', 'Slezsko', 'Lužice', 'Braniborsko'], mesta: ['Praha', 'Vratislav', 'Berlín'],
    video: { nazev: 'České rody: Lucemburkové', href: '/videa/#q=lucemburkove' },
  },
  {
    id: 'jagellonci', od: 1471, do: 1526, roky: '1471–1526', titul: 'Jagellonci',
    text: 'Vladislav II. Jagellonský byl od roku 1490 zároveň uherským králem a sídlil hlavně v Budíně. Jeho syn Ludvík padl roku 1526 v bitvě u Moháče.',
    fakta: [['1490', 'Vladislav II. i uherským králem'], ['1500', 'Vladislavské zřízení zemské'], ['1526', 'Ludvík Jagellonský padl u Moháče']],
    postavy: [{ jmeno: 'Vladislav II.', role: 'český a uherský král' }, { jmeno: 'Ludvík Jagellonský', role: 'zemřel ve dvaceti letech' }],
    popisky: ['Čechy', 'Morava', 'Slezsko', 'Lužice', 'Uhry'], mesta: ['Praha', 'Budín'],
    video: { nazev: 'České rody: Jagellonci', href: '/videa/#q=jagellonci' },
  },
  {
    id: 'habsburkove', od: 1526, do: 1742, roky: '1526–1742', titul: 'Habsburkové',
    text: 'Po Moháči zvolili čeští stavové králem Ferdinanda I. Rudolf II. přesídlil s dvorem do Prahy. Po bitvě na Bílé hoře přišla rekatolizace a roku 1635 připadly Lužice Sasku.',
    fakta: [['1583', 'Rudolf II. přenesl sídlo do Prahy'], ['1620', 'bitva na Bílé hoře'], ['1635', 'Lužice připadly Sasku']],
    postavy: [{ jmeno: 'Rudolf II.', role: 'císař, sběratel a mecenáš' }, { jmeno: 'Albrecht z Valdštejna', role: 'vojevůdce třicetileté války' }, { jmeno: 'Jan Amos Komenský', role: 'učitel národů v exilu' }],
    popisky: ['Čechy', 'Morava', 'Slezsko', 'Lužice'], mesta: ['Praha', 'Vídeň'],
  },
  {
    id: 'monarchie', od: 1742, do: 1918, roky: '1742–1918', titul: 'Habsburská monarchie',
    text: 'Marie Terezie přišla ve válkách s Pruskem o většinu Slezska. Z monarchie se roku 1867 stalo Rakousko-Uhersko, ve kterém Češi prožili národní obrození.',
    fakta: [['1774', 'povinná školní docházka'], ['1781', 'Josef II. zrušil nevolnictví'], ['1867', 'vzniklo Rakousko-Uhersko']],
    postavy: [{ jmeno: 'Marie Terezie', role: 'reformy úřadů a škol' }, { jmeno: 'Josef II.', role: 'toleranční patent a konec nevolnictví' }, { jmeno: 'František Palacký', role: 'otec národa a historik' }],
    popisky: ['Čechy', 'Morava', 'Rakousko-Uhersko'], mesta: ['Praha', 'Vídeň', 'Budín'],
  },
  {
    id: 'prvni-republika', od: 1918, do: 1938, roky: '1918–1938', titul: 'První republika',
    text: 'Československo vzniklo 28. října 1918. Táhlo se od Aše až k Rumunsku a podle sčítání z roku 1930 v něm žilo 14,7 milionu lidí.',
    fakta: [['1918', 'vznik Československa'], ['1920', 'ústava a první parlamentní volby'], ['14,7 mil.', 'obyvatel podle sčítání 1930']],
    postavy: [{ jmeno: 'T. G. Masaryk', role: 'první prezident' }, { jmeno: 'Edvard Beneš', role: 'ministr zahraničí, pak prezident' }, { jmeno: 'M. R. Štefánik', role: 'generál a spoluzakladatel státu' }],
    popisky: ['Čechy', 'Morava', 'Slovensko', 'Podkarpatská Rus'], mesta: ['Praha', 'Bratislava'],
    video: { nazev: 'České rody: První republika', href: '/videa/#ceske-rody' },
  },
  {
    id: 'protektorat', od: 1938, do: 1945, roky: '1938–1945', titul: 'Mnichov a protektorát',
    text: 'Mnichovskou dohodou přišla republika o pohraničí. 15. března 1939 obsadilo zbytek Čech a Moravy Německo a vyhlásilo Protektorát Čechy a Morava.',
    fakta: [['30 %', 'území ztratila republika po Mnichovu'], ['1942', 'atentát na Reinharda Heydricha'], ['5. 5. 1945', 'začalo Pražské povstání']],
    postavy: [{ jmeno: 'Emil Hácha', role: 'státní prezident protektorátu' }, { jmeno: 'Edvard Beneš', role: 'prezident v exilu v Londýně' }, { jmeno: 'J. Gabčík a J. Kubiš', role: 'parašutisté, atentát na Heydricha' }],
    popisky: ['Sudety (zabrané)'], mesta: ['Praha', 'Brno'],
  },
  {
    id: 'cssr', od: 1945, do: 1992, roky: '1945–1992', titul: 'Poválečné Československo',
    text: 'Obnovená republika přišla o Podkarpatskou Rus. Od února 1948 vládli komunisté, v srpnu 1968 zemi obsadila vojska Varšavské smlouvy. Režim padl v listopadu 1989.',
    fakta: [['1948', 'komunistický převrat'], ['21. 8. 1968', 'invaze vojsk Varšavské smlouvy'], ['17. 11. 1989', 'začátek sametové revoluce']],
    postavy: [{ jmeno: 'Alexander Dubček', role: 'tvář pražského jara' }, { jmeno: 'Jan Palach', role: 'upálil se na protest v roce 1969' }, { jmeno: 'Václav Havel', role: 'disident, prezident od roku 1989' }],
    popisky: ['Čechy', 'Morava', 'Slovensko'], mesta: ['Praha', 'Bratislava'],
  },
  {
    id: 'cesko', od: 1993, do: null, roky: 'od 1993', titul: 'Česká republika',
    text: '1. ledna 1993 se Československo pokojně rozdělilo na dva státy. Česko je od roku 1999 v NATO a od roku 2004 v Evropské unii.',
    fakta: [['78 871 km²', 'rozloha Česka'], ['1999', 'vstup do NATO'], ['2004', 'vstup do Evropské unie']],
    postavy: [{ jmeno: 'Václav Havel', role: 'první prezident České republiky' }],
    popisky: ['Čechy', 'Morava'], mesta: ['Praha', 'Brno'],
  },
];

// Postavy a příběhy: výběr lidí napříč obdobími, odkaz vede na jejich období na mapě
export const PRIBEHY: { jmeno: string; obdobi: string; roky: string; pribeh: string }[] = [
  { jmeno: 'Cyril a Metoděj', obdobi: 'velka-morava', roky: '863', pribeh: 'Bratři ze Soluně přišli na pozvání knížete Rostislava. Přinesli písmo a slovanskou bohoslužbu.' },
  { jmeno: 'sv. Václav', obdobi: 'premyslovci', roky: '† 935', pribeh: 'Kníže zavražděný bratrem Boleslavem ve Staré Boleslavi. Z panovníka se stal patron české země.' },
  { jmeno: 'Přemysl Otakar II.', obdobi: 'otakar', roky: '1253–1278', pribeh: 'Král železný a zlatý zakládal města a jeho panství sahalo až k Jadranu. Padl na Moravském poli.' },
  { jmeno: 'Karel IV.', obdobi: 'lucemburkove', roky: '1346–1378', pribeh: 'Český král a římský císař založil univerzitu, Nové Město pražské a Karlův most.' },
  { jmeno: 'Jan Hus', obdobi: 'lucemburkove', roky: '† 1415', pribeh: 'Kazatel z Betlémské kaple kritizoval církev. Jeho upálení v Kostnici rozpoutalo husitské hnutí.' },
  { jmeno: 'Vladislav II.', obdobi: 'jagellonci', roky: '1471–1516', pribeh: 'Polský princ na českém trůnu, od roku 1490 i uherský král. Dal postavit Vladislavský sál.' },
  { jmeno: 'Rudolf II.', obdobi: 'habsburkove', roky: '1576–1612', pribeh: 'Císař udělal z Prahy centrum umění a vědy. Na jeho dvoře působili Tycho Brahe a Johannes Kepler.' },
  { jmeno: 'Marie Terezie', obdobi: 'monarchie', roky: '1740–1780', pribeh: 'Jediná žena na habsburském trůnu. Přišla o Slezsko, ale zavedla povinnou školní docházku.' },
  { jmeno: 'T. G. Masaryk', obdobi: 'prvni-republika', roky: '1918–1935', pribeh: 'Profesor, který v exilu vybojoval samostatný stát. Prezidentem byl zvolen čtyřikrát.' },
  { jmeno: 'Jan Kubiš a Jozef Gabčík', obdobi: 'protektorat', roky: '1942', pribeh: 'Parašutisté z Londýna provedli atentát na zastupujícího říšského protektora Heydricha.' },
  { jmeno: 'Jan Palach', obdobi: 'cssr', roky: '1969', pribeh: 'Student se upálil na Václavském náměstí na protest proti rezignaci po okupaci.' },
  { jmeno: 'Václav Havel', obdobi: 'cesko', roky: '1989–2003', pribeh: 'Dramatik a disident vedl sametovou revoluci a stal se posledním československým i prvním českým prezidentem.' },
];
