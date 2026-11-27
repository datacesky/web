// Kola hry Kde a kdy? (/hry/kde-a-kdy/). Hraje se po sadách po 5 kolech, sada platí od data „od“ (pražský čas)
// do začátku další sady. Novou sadu přidáš na konec pole SADY s pozdějším datem. Pořadí kol = pořadí ve hře.
//
// Fotky leží v public/hry/kde-a-kdy/: <id>.webp (1600 px) a <id>-m.webp (900 px pro mobil).
// U každé fotky musí být ověřené místo, rok a licence. Fortepan = CC BY-SA 3.0, uvádí se „Fortepan / dárce“.
// typ 'misto' = hádá se místo i rok, typ 'predmet' = jen rok (body za rok se počítají dvakrát).
// pano: kam se dívá dnešní pohled z Panoramy Mapy.com (yaw v radiánech, 0 = sever, 'point' = otočit se k lon/lat).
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
  data: { text: string; rady?: [number, number][]; cena?: number; mzda?: number; zdroj: string };
};

export const ZDROJ_CSU = 'ČSÚ, 50 největších měst v roce 2021 (přepočteno na územní stav k 1. 1. 2021)';
const FORTEPAN = (id: number, darce: string) => ({ autor: `Fortepan / ${darce}`, licence: 'CC BY-SA 3.0', odkaz: `https://fortepan.hu/en/photos/?id=${id}`, fortepan: id });

export const SADY: { od: string; kola: Kolo[] }[] = [
  {
    od: '2026-11-28',
    kola: [
      {
        id: 'kv1907', typ: 'misto', rok: 1907, nazev: 'Karlovy Vary', popis: 'Mlýnská kolonáda, v pozadí lázeňský dům',
        foto: FORTEPAN(27577, 'Schoch Frigyes'),
        misto: { lat: 50.2243, lon: 12.8822, kraj: 'CZ-KA', krajNazev: 'Karlovarský kraj' },
        pano: { lon: 12.8818, lat: 50.2238, yaw: 0.2 },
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
        pano: { lon: 18.0104, lat: 49.5945, yaw: 'auto' },
        data: {
          rady: [[1869, 12213], [1900, 16480], [1930, 18660], [1961, 17647], [1991, 24899], [2021, 23151]],
          text: 'V roce 1930, kdy fotka vznikla, měl Nový Jičín 18 660 obyvatel. V roce 2021 jich bylo 23 151. Nejvíc lidí tu žilo kolem roku 1991.',
          zdroj: ZDROJ_CSU,
        },
      },
      {
        id: 'zl1949', typ: 'misto', rok: 1949, nazev: 'Zlín', popis: 'Náměstí Práce a obchodní dům. Město se v roce 1949 jmenovalo Gottwaldov',
        foto: FORTEPAN(135006, 'Lőrinczi Ákos'),
        misto: { lat: 49.2257, lon: 17.6648, kraj: 'CZ-ZL', krajNazev: 'Zlínský kraj' },
        pano: { lon: 17.6648, lat: 49.2257, yaw: 'point' },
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
        pano: { lon: 14.4244, lat: 50.0838, yaw: 2.36 },
        data: {
          rady: [[1869, 270389], [1900, 559433], [1930, 950465], [1961, 1133056], [1991, 1214174], [2021, 1335084]],
          text: 'Při sčítání v roce 1961 měla Praha 1 133 056 obyvatel, v roce 2021 už 1 335 084. Tramvaje přes Václavské náměstí jezdily až do roku 1980.',
          zdroj: `${ZDROJ_CSU}; tramvaje: prague.eu`,
        },
      },
      {
        id: 'favorit', typ: 'predmet', rok: 1987, nazev: 'Škoda Favorit', otazka: 'Ve kterém roce byl tenhle vůz představen?',
        popis: 'Oficiální premiéra 16. září 1987 na strojírenském veletrhu v Brně',
        // TODO: doplnit autora a odkaz na soubor na Wikimedia Commons (licence CC BY-SA vyžaduje autora)
        foto: { autor: 'Wikimedia Commons', licence: 'CC BY-SA', odkaz: 'https://commons.wikimedia.org/wiki/Category:%C5%A0koda_Favorit' },
        data: {
          cena: 84600, mzda: 3030,
          text: 'Při uvedení na trh stál Favorit 84 600 Kčs. Průměrná hrubá mzda byla 3 030 Kčs, auto tedy stálo skoro 28 měsíčních platů. Mezi lety 1987 a 1994 jich Škoda vyrobila 783 167.',
          zdroj: 'Škoda Storyboard',
        },
      },
    ],
  },
];
