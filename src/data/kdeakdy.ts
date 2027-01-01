// Kola hry Kde a kdy? (/hry/kde-a-kdy/). Hraje se po sadách po 5 kolech, sada platí od data „od“ (pražský čas)
// do začátku další sady. Novou sadu přidáš na konec pole SADY s pozdějším datem. Pořadí kol = pořadí ve hře.
//
// Fotky leží v public/hry/kde-a-kdy/: <id>.webp (1600 px) a <id>-m.webp (900 px pro mobil).
// U každé fotky musí být ověřené místo, rok a licence. Fortepan = CC BY-SA 3.0, uvádí se „Fortepan / dárce“.
// typ 'misto' = hádá se místo i rok, typ 'predmet' = jen rok (body za rok se počítají dvakrát).
// pano: kam se dívá dnešní pohled z Panoramy Mapy.com (yaw v radiánech, 0 = sever, 'point' = otočit se k lon/lat).
//   Doladit jde na skryté stránce /hry/kde-a-kdy/ladeni/ (posun, otočení, zkopírování hodnot).
// data.fakta: velká čísla místo grafu, [číslo, popisek]. Nové sady vycházejí v pondělí a ve čtvrtek.
// data.rady: počet obyvatel obce ze stejné tabulky ČSÚ (ZDROJ_CSU), [rok, obyvatel].

export type Kolo = {
  id: string;
  typ: 'misto' | 'predmet';
  rok: number;
  nazev: string;
  popis: string;
  otazka?: string;
  foto: { autor: string; licence: string; odkaz: string; fortepan?: number };
  misto?: { lat: number; lon: number; kraj: string; krajNazev: string };
  pano?: { lon: number; lat: number; yaw: number | 'point' | 'auto' };
  data: { text: string; rady?: [number, number][]; cena?: number; mzda?: number; fakta?: [string, string][]; zdroj: string };
};

export const ZDROJ_CSU = 'ČSÚ, 50 největších měst v roce 2021 (přepočteno na územní stav k 1. 1. 2021)';
const COMMONS = (soubor: string, autor: string, licence: string) => ({ autor: `${autor} / Wikimedia Commons`, licence, odkaz: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(soubor.replace(/ /g, '_'))}` });
const FORTEPAN = (id: number, darce: string) => ({ autor: darce === 'Fortepan' ? 'Fortepan' : `Fortepan / ${darce}`, licence: 'CC BY-SA 3.0', odkaz: `https://fortepan.hu/en/photos/?id=${id}`, fortepan: id });

export const SADY: { od: string; kola: Kolo[] }[] = [
  {
    od: '2026-11-28',
    kola: [
      {
        id: 'kv1907', typ: 'misto', rok: 1907, nazev: 'Karlovy Vary', popis: 'Mlýnská kolonáda, v pozadí lázeňský dům',
        foto: FORTEPAN(27577, 'Schoch Frigyes'),
        misto: { lat: 50.2243, lon: 12.8822, kraj: 'CZ-KA', krajNazev: 'Karlovarský kraj' },
        pano: { lon: 12.8825, lat: 50.2248, yaw: 'point' },
        data: {
          rady: [[1869, 14185], [1900, 42653], [1930, 63506], [1961, 50034], [1991, 56054], [2021, 48319]],
          text: 'V roce 1900 žilo ve Varech 42 653 lidí, v roce 1930 už 63 506. Při posledním údaji v roce 2021 jich bylo 48 319, tedy méně než za první republiky.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'nj1930', typ: 'misto', rok: 1930, nazev: 'Nový Jičín', popis: 'Masarykovo náměstí, tehdy Hlavní náměstí',
        foto: FORTEPAN(135158, 'Lőrinczi Ákos'),
        misto: { lat: 49.5945, lon: 18.0104, kraj: 'CZ-MO', krajNazev: 'Moravskoslezský kraj' },
        pano: { lon: 18.0104, lat: 49.5945, yaw: 'point' },
        data: {
          rady: [[1869, 12213], [1900, 16480], [1930, 18660], [1961, 17647], [1991, 24899], [2021, 23151]],
          text: 'V roce 1930, kdy fotka vznikla, měl Nový Jičín 18 660 obyvatel. V roce 2021 jich bylo 23 151. Nejvíc lidí tu žilo kolem roku 1991.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'zl1949', typ: 'misto', rok: 1949, nazev: 'Zlín', popis: 'Náměstí Práce a obchodní dům. Město se v roce 1949 jmenovalo Gottwaldov',
        foto: FORTEPAN(135006, 'Lőrinczi Ákos'),
        misto: { lat: 49.2246, lon: 17.664, kraj: 'CZ-ZL', krajNazev: 'Zlínský kraj' },
        pano: { lon: 17.664, lat: 49.2246, yaw: 'point' },
        data: {
          rady: [[1869, 9889], [1900, 10944], [1930, 33068], [1961, 61203], [1991, 81146], [2021, 74478]],
          text: 'V roce 1900 měl Zlín 10 944 obyvatel, v roce 1930 už 33 068. Za třicet let se tak rozrostl na trojnásobek. V roce 2021 tu žilo 74 478 lidí.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ph1956', typ: 'misto', rok: 1956, nazev: 'Praha', popis: 'Václavské náměstí, v dálce Národní muzeum',
        foto: FORTEPAN(51435, 'Nagy Gyula'),
        misto: { lat: 50.0812, lon: 14.4275, kraj: 'CZ-PR', krajNazev: 'Praha' },
        pano: { lon: 14.4262, lat: 50.0822, yaw: 2.37 },
        data: {
          rady: [[1869, 270389], [1900, 559433], [1930, 950465], [1961, 1133056], [1991, 1214174], [2021, 1335084]],
          text: 'Při sčítání v roce 1961 měla Praha 1 133 056 obyvatel, v roce 2021 už 1 335 084. Tramvaje přes Václavské náměstí jezdily až do roku 1980.',
          zdroj: `${ZDROJ_CSU}; tramvaje: prague.eu`,
        },
      },
      {
        id: 'favorit', typ: 'predmet', rok: 1987, nazev: 'Škoda Favorit', otazka: 'Ve kterém roce byl tenhle vůz představen?',
        popis: 'Oficiální premiéra 16. září 1987 na strojírenském veletrhu v Brně',
        foto: { autor: 'Wikimedia Commons', licence: 'CC BY-SA', odkaz: 'https://commons.wikimedia.org/wiki/Category:%C5%A0koda_Favorit' },
        data: {
          cena: 84600, mzda: 3030,
          text: 'Při uvedení na trh stál Favorit 84 600 Kčs. Průměrná hrubá mzda byla 3 030 Kčs, auto tedy stálo skoro 28 měsíčních platů. Mezi lety 1987 a 1994 jich Škoda vyrobila 783 167.',
          zdroj: 'Škoda Storyboard',
        },
      },
    ],
  },
  {
    od: '2026-11-30',
    kola: [
      {
        id: 'lb1914', typ: 'misto', rok: 1914, nazev: 'Liberec', popis: 'Náměstí Dr. Edvarda Beneše, vpravo radnice',
        foto: FORTEPAN(13842, 'Fortepan'),
        misto: { lat: 50.7697, lon: 15.0569, kraj: 'CZ-LI', krajNazev: 'Liberecký kraj' },
        pano: { lon: 15.0562, lat: 50.7697, yaw: 4.7 },
        data: {
          rady: [[1869, 50252], [1900, 79470], [1930, 95623], [1961, 78193], [1991, 101162], [2021, 104261]],
          text: 'V roce 1930 žilo v Liberci 95 623 lidí, v roce 1961 jen 78 193. Při sčítání 1991 jich bylo zase víc než před válkou (101 162) a v roce 2021 už 104 261.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'pl1905', typ: 'misto', rok: 1905, nazev: 'Plzeň', popis: 'Věznice Bory, tehdy ještě za městem na poli',
        foto: FORTEPAN(22827, 'Lakatos Mária'),
        misto: { lat: 49.7281, lon: 13.3718, kraj: 'CZ-PL', krajNazev: 'Plzeňský kraj' },
        pano: { lon: 13.3718, lat: 49.7281, yaw: 'point' },
        data: {
          rady: [[1869, 31436], [1900, 91334], [1930, 134288], [1961, 140106], [1991, 173791], [2021, 175219]],
          text: 'V roce 1869 měla Plzeň 31 436 obyvatel, v roce 1900 už 91 334. Za třicet let se tak zhruba ztrojnásobila. V roce 2021 tu žilo 175 219 lidí.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'cb1953', typ: 'misto', rok: 1953, nazev: 'České Budějovice', popis: 'Náměstí Přemysla Otakara II., Samsonova kašna a Černá věž',
        foto: FORTEPAN(39036, 'Fortepan'),
        misto: { lat: 48.9745, lon: 14.4744, kraj: 'CZ-JC', krajNazev: 'Jihočeský kraj' },
        pano: { lon: 14.4742, lat: 48.9744, yaw: 0.8 },
        data: {
          rady: [[1869, 19232], [1900, 45524], [1930, 59079], [1961, 64661], [1991, 97243], [2021, 94229]],
          text: 'Při sčítání 1961 měly Budějovice 64 661 obyvatel, do roku 1991 jich přibylo přes 32 tisíc (97 243). V roce 2021 jich bylo 94 229.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ta1959', typ: 'misto', rok: 1959, nazev: 'Tábor', popis: 'Žižkovo náměstí, stará radnice s Husitským muzeem',
        foto: FORTEPAN(51324, 'Nagy Gyula'),
        misto: { lat: 49.4136, lon: 14.6576, kraj: 'CZ-JC', krajNazev: 'Jihočeský kraj' },
        pano: { lon: 14.6576, lat: 49.4136, yaw: 'point' },
        data: {
          rady: [[1869, 10339], [1900, 15155], [1930, 19425], [1961, 24528], [1991, 36342], [2021, 34119]],
          text: 'V roce 1961 žilo v Táboře 24 528 lidí, v roce 1991 už 36 342. V roce 2021 jich bylo 34 119.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'mb1000', typ: 'predmet', rok: 1964, nazev: 'Škoda 1000 MB', otazka: 'Ve kterém roce začala výroba tohohle vozu?',
        popis: 'Škoda 1000 MB na fotce z roku 1972. Výroba začala na jaře 1964 v Mladé Boleslavi',
        foto: FORTEPAN(9859, 'Fortepan'),
        data: {
          fakta: [['440 639', 'vyrobených sedanů 1000 MB a 1100 MB'], ['1964–1969', 'roky výroby sedanu v Mladé Boleslavi']],
          text: 'Na jaře 1964 Škoda s modelem 1000 MB změnila koncepci: lehký motor dostal dozadu a karoserie byla samonosná. Do roku 1969 vyrobila 440 639 kusů sedanů 1000 MB a 1100 MB.',
          zdroj: 'Škoda Storyboard',
        },
      },
    ],
  },
  {
    od: '2026-12-03',
    kola: [
      {
        id: 'km1970', typ: 'misto', rok: 1970, nazev: 'Kroměříž', popis: 'Sněmovní náměstí z podloubí, naproti Mlýnská brána, vpravo Arcibiskupský zámek',
        foto: FORTEPAN(120232, 'Bogdan Celichowski'),
        misto: { lat: 49.2993, lon: 17.3927, kraj: 'CZ-ZL', krajNazev: 'Zlínský kraj' },
        pano: { lon: 17.3927, lat: 49.2993, yaw: 'point' },
        data: {
          rady: [[1869, 12848], [1900, 17509], [1930, 22024], [1961, 23178], [1991, 28636], [2021, 28360]],
          text: 'Při sčítání 1961 měla Kroměříž 23 178 obyvatel, v roce 1991 už 28 636. V roce 2021 jich bylo 28 360.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ph1953', typ: 'misto', rok: 1953, nazev: 'Praha', popis: 'Hlavní nádraží, vlevo budova dnešní Státní opery',
        foto: FORTEPAN(134841, 'Ladinek Viktor'),
        misto: { lat: 50.0831, lon: 14.4353, kraj: 'CZ-PR', krajNazev: 'Praha' },
        pano: { lon: 14.4353, lat: 50.0831, yaw: 'point' },
        data: {
          rady: [[1869, 270389], [1900, 559433], [1930, 950465], [1961, 1133056], [1991, 1214174], [2021, 1335084]],
          text: 'Při sčítání 1930 žilo v Praze (v dnešních hranicích) 950 465 lidí, v roce 1961 už 1 133 056. V roce 2021 to bylo 1 335 084.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'br1975', typ: 'misto', rok: 1975, nazev: 'Brno', popis: 'Náměstí Svobody, barevná fotka',
        foto: FORTEPAN(60527, 'Gárdos György'),
        misto: { lat: 49.195, lon: 16.6082, kraj: 'CZ-JM', krajNazev: 'Jihomoravský kraj' },
        pano: { lon: 16.6082, lat: 49.195, yaw: 'point' },
        data: {
          rady: [[1869, 104977], [1900, 176645], [1930, 283972], [1961, 324173], [1991, 388296], [2021, 382405]],
          text: 'V roce 1961 žilo v Brně 324 173 lidí, v roce 1991 už 388 296. V roce 2021 jich bylo 382 405, tedy o něco méně.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ov2007', typ: 'misto', rok: 2007, nazev: 'Ostrava', popis: 'Dolní oblast Vítkovice, jižní část',
        foto: { autor: 'Petr Štefek', licence: 'CC BY-SA 3.0 CZ', odkaz: 'https://commons.wikimedia.org/wiki/File:Dolni_Vitkovice_jih.jpg' },
        misto: { lat: 49.8167, lon: 18.2761, kraj: 'CZ-MO', krajNazev: 'Moravskoslezský kraj' },
        // bez pano: fotka je dálkový pohled z vyvýšeného místa, Panorama z ulice ho neukáže
        data: {
          rady: [[1971, 283392], [1980, 326929], [1990, 331466], [2000, 320041], [2010, 303609], [2025, 280853]],
          text: 'Železárny tu vznikly v roce 1828, výroba skončila v roce 1998 a dnes je z areálu centrum kultury a vzdělávání. Nejvíc obyvatel měla Ostrava v roce 1990 (331 466 v tehdejších hranicích), koncem roku 2025 jich bylo 280 853.',
          zdroj: 'ČSÚ, Databáze demografických údajů za vybraná města (stav k 31. 12., tehdejší hranice města); CzechTourism',
        },
      },
      {
        id: 't603', typ: 'predmet', rok: 1962, nazev: 'Tatra 2-603', otazka: 'Ve kterém roce byla představena tahle verze Tatry 603?',
        popis: 'Modernizovaná Tatra 2-603 se čtyřmi světlomety, vystavená poprvé v září 1962 na brněnském veletrhu. Fotka je z výstavy v Budapešti v roce 1965',
        foto: FORTEPAN(31536, 'Pálinkás Zsolt'),
        data: {
          fakta: [['1957', 'jaro, kdy se v Kopřivnici rozběhla sériová výroba Tatry 603'], ['3 → 4', 'světlomety: první verze měla tři pod jedním krytem, 2-603 dva páry']],
          text: 'Sériová výroba Tatry 603 se v Kopřivnici rozbíhala od jara 1957. Modernizovanou Tatru 2-603 se dvěma páry kulatých světlometů ukázali v září 1962 na brněnském veletrhu, sériově se začala vyrábět až koncem roku 1963.',
          zdroj: 'Automobil Revue, Tatra 603 (2. díl), 2021',
        },
      },
    ],
  },
  {
    od: '2026-12-24',
    kola: [
      {
        id: 'ol1958', typ: 'misto', rok: 1958, nazev: 'Olomouc', popis: 'Horní náměstí, vlevo radnice, v pozadí sloup Nejsvětější Trojice',
        foto: FORTEPAN(12763, 'Gyöngyi'),
        misto: { lat: 49.5939, lon: 17.2512, kraj: 'CZ-OL', krajNazev: 'Olomoucký kraj' },
        pano: { lon: 17.2523, lat: 49.59385, yaw: 5.2011 },
        data: {
          rady: [[1869, 30134], [1900, 52607], [1930, 77602], [1961, 80246], [1991, 102786], [2021, 100514]],
          text: 'Při sčítání 1961, tři roky po fotce, měla Olomouc 80 246 obyvatel. V roce 1991 jich bylo 102 786, v roce 2021 o něco méně: 100 514.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'lb1994', typ: 'misto', rok: 1994, nazev: 'Liberec', popis: 'Konečná tramvaje v Horním Hanychově, nad ní hotel a vysílač Ještěd',
        foto: COMMONS('Tatra tram, linie 3 and Ještěd hotel, Liberec 1994.jpg', 'Felix O', 'CC BY-SA 2.0'),
        misto: { lat: 50.7406, lon: 15.0052, kraj: 'CZ-LI', krajNazev: 'Liberecký kraj' },
        // bez pano: Ještěd je z ulice v Panoramě schovaný za mraky a stromy
        data: {
          fakta: [['94 m', 'výška hotelu s vysílačem'], ['1966–1973', 'roky stavby podle návrhu Karla Hubáčka']],
          text: 'Hotel s vysílačem stojí na vrcholu ve výšce 1 012 metrů a je v provozu od roku 1973. Karel Hubáček za projekt dostal v roce 1969 Perretovu cenu Mezinárodní unie architektů.',
          zdroj: 'ČTK (České noviny), 2026',
        },
      },
      {
        id: 'tc1984', typ: 'misto', rok: 1984, nazev: 'Telč', popis: 'Náměstí Zachariáše z Hradce, vpravo radnice',
        foto: FORTEPAN(78299, 'Berkó Pál'),
        misto: { lat: 49.1842, lon: 15.454, kraj: 'CZ-VY', krajNazev: 'Kraj Vysočina' },
        pano: { lon: 15.4533, lat: 49.1846, yaw: 2.3562 },
        data: {
          fakta: [['1992', 'zápis historického centra na seznam UNESCO'], ['1530', 'požár, po kterém náměstí dostalo dnešní podobu']],
          text: 'V roce 1530 shořela celá jedna strana náměstí i s radnicí. Domy se pak opravovaly jeden po druhém, ale všechny s podloubím a zdobeným štítem. Osm let po téhle fotce se centrum Telče dostalo na seznam světového dědictví.',
          zdroj: 'NPÚ; CzechTourism (Kudy z nudy)',
        },
      },
      {
        id: 'ph2002', typ: 'misto', rok: 2002, nazev: 'Praha', popis: 'Karlův most a rozvodněná Vltava 12. srpna 2002, dva dny před vrcholem povodně',
        foto: COMMONS('CharlesBridge2002floods.JPG', 'Jklamo', 'CC BY-SA 2.5'),
        misto: { lat: 50.0865, lon: 14.4117, kraj: 'CZ-PR', krajNazev: 'Praha' },
        pano: { lon: 14.4135, lat: 50.0896, yaw: 3.3161 },
        data: {
          fakta: [['5 160 m³/s', 'průtok Vltavy v Praze při vrcholu 14. srpna 2002'], ['3 700 m³/s', 'tolik tu znamená stoletá voda']],
          text: 'Když povodeň 14. srpna vrcholila, protékalo Prahou 5 160 metrů krychlových vody za sekundu. Hydrologové tomu přisoudili dobu opakování 500 let. Na fotce je voda ještě níž.',
          zdroj: 'ČHMÚ, Vyhodnocení katastrofální povodně v srpnu 2002',
        },
      },
      {
        id: 'cockostroj', typ: 'predmet', rok: 1961, nazev: 'Čočkostroj', otazka: 'O kterých Vánocích na něm vznikly první gelové kontaktní čočky?',
        popis: 'Stroj ze stavebnice Merkur, na kterém Otto Wichterle odlil první gelové kontaktní čočky. Fotka je z Muzea Merkur v Polici nad Metují',
        foto: COMMONS('Merkur based apparatus for centrifugal casting of contact lenses by wichterle.jpg', 'Jan Suchý', 'volné dílo'),
        data: {
          fakta: [['4', 'čočky se povedly napoprvé'], ['1913–1998', 'život chemika Otty Wichterleho']],
          text: 'Ministerstvo zdravotnictví výzkum čoček v roce 1961 zastavilo, a tak Otto Wichterle pokračoval doma. O Vánocích sestavil z dětského Merkuru odstředivku, poháněl ji dynamem z kola a odlil na ní první čtyři čočky.',
          zdroj: 'Národní technické muzeum; Český rozhlas (Radio Prague)',
        },
      },
    ],
  },
  {
    od: '2026-12-28',
    kola: [
      {
        id: 'ks1955', typ: 'misto', rok: 1955, nazev: 'Karlštejn', popis: 'Hrad od potoka v podhradí',
        foto: FORTEPAN(12721, 'Szent-tamási Mihály'),
        misto: { lat: 49.9392, lon: 14.1881, kraj: 'CZ-ST', krajNazev: 'Středočeský kraj' },
        pano: { lon: 14.189, lat: 49.9383, yaw: 6.0214 },
        data: {
          fakta: [['1348', 'rok, kdy hrad založil Karel IV.'], ['4,3 milionu', 'lidí přišlo v roce 2025 na státní hrady a zámky']],
          text: 'Státní hrady a zámky navštívilo v roce 2025 dohromady 4,3 milionu lidí. Karlštejn patřil vedle Lednice, Českého Krumlova, Hluboké a Bouzova k pěti nejoblíbenějším.',
          zdroj: 'NPÚ, 2025; CzechTourism (Kudy z nudy)',
        },
      },
      {
        id: 'op2001', typ: 'misto', rok: 2001, nazev: 'Opava', popis: 'Horní náměstí, Slezské divadlo a konkatedrála Nanebevzetí Panny Marie',
        foto: COMMONS('Opava Horní náměstí Theater Mariä Himmelfahrt.jpg', 'Christof Halbe', 'CC BY-SA 3.0'),
        misto: { lat: 49.938, lon: 17.903, kraj: 'CZ-MO', krajNazev: 'Moravskoslezský kraj' },
        data: {
          rady: [[1869, 27011], [1900, 42043], [1930, 54263], [1961, 48091], [1991, 62815], [2021, 55996]],
          text: 'V roce 1930 žilo v Opavě 54 263 lidí, v roce 1961 jen 48 091. Do roku 1991 město vyrostlo na 62 815 obyvatel, v roce 2021 jich bylo 55 996.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ml1907', typ: 'misto', rok: 1907, nazev: 'Mariánské Lázně', popis: 'Pavilon Křížového pramene, vpravo začátek hlavní kolonády',
        foto: FORTEPAN(86318, 'Schmidt Albin'),
        misto: { lat: 49.978, lon: 12.7067, kraj: 'CZ-KA', krajNazev: 'Karlovarský kraj' },
        pano: { lon: 12.7064, lat: 49.97775, yaw: 0.6632 },
        data: {
          fakta: [['11', 'lázeňských měst ze sedmi zemí zapsalo UNESCO v roce 2021 společně'], ['3', 'z nich leží v Česku']],
          text: 'Slavná lázeňská města Evropy jsou na seznamu UNESCO od července 2021. Z Česka mezi ně patří Mariánské Lázně, Karlovy Vary a Františkovy Lázně.',
          zdroj: 'NPÚ, 2022',
        },
      },
      {
        id: 'lt2008', typ: 'misto', rok: 2008, nazev: 'Litoměřice', popis: 'Mírové náměstí, dům Kalich s věží ve tvaru kalichu',
        foto: COMMONS('Litomerice Dum U kalicha.jpg', 'Karelj', 'volné dílo'),
        misto: { lat: 50.5336, lon: 14.1314, kraj: 'CZ-US', krajNazev: 'Ústecký kraj' },
        pano: { lon: 14.1317, lat: 50.5339, yaw: 3.3161 },
        data: {
          rady: [[1869, 10811], [1900, 14063], [1930, 19718], [1961, 16830], [1991, 25719], [2021, 23623]],
          text: 'V roce 1930 měly Litoměřice 19 718 obyvatel, v roce 1961 jen 16 830. V roce 2021 tu žilo 23 623 lidí.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'nokia3310', typ: 'predmet', rok: 2000, nazev: 'Nokia 3310', otazka: 'Ve kterém roce byl tenhle telefon představen?',
        popis: 'Představená 1. září 2000 v německém Oberhausenu',
        foto: COMMONS('Nokia 3310 phone.jpg', 'Santeri Viinamäki', 'CC BY-SA 4.0'),
        data: {
          fakta: [['2×', 'tolik SIM karet měli lidé v Česku na konci roku 2000 než o rok dřív'], ['126 mil.', 'kusů Nokie 3310 se prodalo na celém světě']],
          text: 'Zrovna v roce 2000 se počet mobilů v Česku zdvojnásobil, ze dvou milionů SIM karet na víc než čtyři. O deset let později jich bylo 14,4 milionu, tedy 138 na 100 obyvatel.',
          zdroj: 'ČSÚ, 2012; Mobile Phone Museum; GSMArena',
        },
      },
    ],
  },
  {
    od: '2027-01-04',
    kola: [
      {
        id: 'km1950', typ: 'misto', rok: 1950, nazev: 'Kroměříž', popis: 'Velké náměstí s kašnou a sloupem, v pozadí věž Arcibiskupského zámku',
        foto: FORTEPAN(73847, 'Romák Éva'),
        misto: { lat: 49.2985, lon: 17.3928, kraj: 'CZ-ZL', krajNazev: 'Zlínský kraj' },
        data: {
          rady: [[1869, 12848], [1900, 17509], [1930, 22024], [1961, 23178], [1991, 28636], [2021, 28360]],
          text: 'V roce 1930 měla Kroměříž 22 024 obyvatel, v roce 1961 jen o málo víc, 23 178. Do roku 1991 vyrostla na 28 636 a v roce 2021 tu žilo 28 360 lidí.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'ch1958', typ: 'misto', rok: 1958, nazev: 'Cheb', popis: 'Náměstí Krále Jiřího z Poděbrad, vlevo budova s hodinovou věží',
        foto: FORTEPAN(12781, 'Gyöngyi'),
        misto: { lat: 50.0797, lon: 12.3709, kraj: 'CZ-KA', krajNazev: 'Karlovarský kraj' },
        data: {
          rady: [[1869, 17826], [1900, 28084], [1930, 37599], [1961, 22133], [1991, 31847], [2021, 31920]],
          text: 'V roce 1930 měl Cheb 37 599 obyvatel, v roce 1961, tři roky po fotce, jen 22 133. V roce 2021 tu žilo 31 920 lidí, pořád asi o 15 % méně než za první republiky.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'pl2009', typ: 'misto', rok: 2009, nazev: 'Plzeň', popis: 'Náměstí Republiky a katedrála sv. Bartoloměje. Historický autobus Škoda RTO jezdil při oslavách 110 let plzeňské MHD',
        foto: COMMONS('Plzeň, Náměstí Republiky, Škoda RTO a katedrála.JPG', 'Aktron', 'CC BY-SA 3.0, upraveno (rozmazaný nápis)'),
        misto: { lat: 49.7475, lon: 13.3776, kraj: 'CZ-PL', krajNazev: 'Plzeňský kraj' },
        pano: { lon: 13.378287, lat: 49.746603, yaw: 5.4978 },
        data: {
          rady: [[1869, 31436], [1900, 91334], [1930, 134288], [1961, 140106], [1991, 173791], [2021, 175219]],
          text: 'V roce 1869 měla Plzeň 31 436 obyvatel, v roce 1900 už 91 334. V roce 2021 tu žilo 175 219 lidí a Plzeň je čtvrté největší město Česka.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'mi2020', typ: 'misto', rok: 2020, nazev: 'Mikulov', popis: 'Zámek s věží, pohled z Náměstí',
        foto: COMMONS('Mikulov castle as seen from Náměstí in 2020.jpg', 'Tadeáš Bednarz', 'CC BY-SA 4.0'),
        misto: { lat: 48.8062, lon: 16.6366, kraj: 'CZ-JM', krajNazev: 'Jihomoravský kraj' },
        pano: { lon: 16.638192, lat: 48.806958, yaw: 4.3633 },
        data: {
          fakta: [['1575–1945', 'roky, kdy zámek patřil Dietrichsteinům'], ['22. 4. 1945', 'den, kdy zámek na konci války zachvátil požár']],
          text: 'Dietrichsteinové drželi zámek od roku 1575 až do roku 1945. Na samém konci války, 22. dubna 1945, ho poškodil požár. Obnovili ho v 50. letech.',
          zdroj: 'Regionální muzeum v Mikulově',
        },
      },
      {
        id: 'rubik', typ: 'predmet', rok: 1974, nazev: 'Rubikova kostka', otazka: 'Ve kterém roce Ernő Rubik kostku vymyslel?',
        popis: 'Ernő Rubik ji sestavil jako pomůcku pro své studenty',
        foto: COMMONS('Rubiks cube by keqs.jpg', 'Lars Karlsson (Keqs)', 'CC BY-SA 3.0'),
        data: {
          fakta: [['1975', 'Rubik si nechal patentovat mechanismus uvnitř kostky'], ['1980', 'Kouzelná kostka se přejmenovala na Rubikovu a začala se prodávat po světě']],
          text: 'Ernő Rubik v roce 1974 vymyslel pohyblivý prostorový hlavolam, aby jeho studenti lépe pochopili vztahy v prostoru. Nejdřív se mu říkalo Kouzelná kostka, pod Rubikovým jménem se prodává od roku 1980.',
          zdroj: "Rubik's (rubiks.com)",
        },
      },
    ],
  },
  {
    od: '2027-01-07',
    kola: [
      {
        id: 'na1958', typ: 'misto', rok: 1958, nazev: 'Náchod', popis: 'Masarykovo náměstí, vlevo Nová radnice, vpravo kostel sv. Vavřince',
        foto: FORTEPAN(12753, 'Gyöngyi'),
        misto: { lat: 50.4167, lon: 16.1630, kraj: 'CZ-KR', krajNazev: 'Královéhradecký kraj' },
        data: {
          fakta: [['1902–1904', 'roky stavby Nové radnice'], ['1310', 'první zmínka o kostele sv. Vavřince']],
          text: 'Novou radnici postavili v letech 1902 až 1904 podle návrhu architekta Podhájského. Průčelí zdobí barevná figurální sgrafita od Mikoláše Alše.',
          zdroj: 'Město Náchod',
        },
      },
      {
        id: 'do1910', typ: 'misto', rok: 1910, nazev: 'Domažlice', popis: 'Náměstí Míru, vpředu klášterní kostel, za ním kostel Narození Panny Marie se šikmou věží',
        foto: FORTEPAN(75319, 'Rosta László'),
        misto: { lat: 49.4404, lon: 12.9297, kraj: 'CZ-PL', krajNazev: 'Plzeňský kraj' },
        data: {
          fakta: [['56 m', 'výška šikmé věže'], ['59 cm', 'o tolik se věž odklání od svislé osy']],
          text: 'Kostel Narození Panny Marie má šikmou věž. Na její ochoz vede 194 schodů.',
          zdroj: 'CzechTourism (Kudy z nudy)',
        },
      },
      {
        id: 'li2015', typ: 'misto', rok: 2015, nazev: 'Litomyšl', popis: 'Renesanční zámek se sgrafity, pohled ze zámecké zahrady',
        foto: COMMONS('Litomyšl (Leitomischl) chateau - by Pudelek.jpg', 'Pudelek', 'CC BY-SA 4.0'),
        misto: { lat: 49.8725, lon: 16.3124, kraj: 'CZ-PA', krajNazev: 'Pardubický kraj' },
        data: {
          fakta: [['1999', 'zápis zámku na seznam UNESCO'], ['16. století', 'kdy zámek vznikl jako renesanční stavba s arkádami']],
          text: 'Zámek s arkádami vznikl v 16. století, v 18. století dostal barokní úpravy. Na seznamu světového dědictví UNESCO je od roku 1999.',
          zdroj: 'UNESCO',
        },
      },
      {
        id: 'kh2014', typ: 'misto', rok: 2014, nazev: 'Kutná Hora', popis: 'Barborská ulice se sochami před jezuitskou kolejí a chrám sv. Barbory',
        foto: COMMONS('Barborská street in Kutná Hora, Kutná Hora District.JPG', 'Jiří Sedláček', 'CC BY-SA 3.0'),
        misto: { lat: 49.9447, lon: 15.2625, kraj: 'CZ-ST', krajNazev: 'Středočeský kraj' },
        pano: { lon: 15.26457, lat: 49.94694, yaw: 3.6774 },
        data: {
          fakta: [['1995', 'zápis historického centra na seznam UNESCO'], ['2', 'chrámy v zápisu: sv. Barbory a katedrála v Sedlci']],
          text: 'Historické centrum Kutné Hory s chrámem sv. Barbory a katedrálou v Sedlci je na seznamu světového dědictví UNESCO od roku 1995.',
          zdroj: 'UNESCO',
        },
      },
      {
        id: 'gameboy', typ: 'predmet', rok: 1989, nazev: 'Game Boy', otazka: 'Ve kterém roce Nintendo uvedlo Game Boy?',
        popis: 'Přenosná herní konzole Nintendo, původní šedý model',
        foto: COMMONS('Game-Boy-FL.jpg', 'Evan-Amos', 'volné dílo'),
        data: {
          fakta: [['118,69 mil.', 'kusů Game Boye uvádí Nintendo (k 30. 9. 2026)']],
          text: 'Nintendo uvedlo přenosnou konzoli Game Boy v roce 1989. Podle firmy se jí do konce září 2026 prodalo 118,69 milionu kusů.',
          zdroj: 'Nintendo, historie firmy a prodeje k 30. 9. 2026',
        },
      },
    ],
  },
];
