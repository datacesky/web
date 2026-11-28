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
];
