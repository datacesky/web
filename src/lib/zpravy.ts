// „Co se kolem toho děje“ na stránce Novinky: titulky zpráv z ČT24 a iROZHLAS přiřazené k tématům měsíce.
// Stahují se při sestavení webu (každý den ráno), stejně jako RSS ČSÚ v zajimavosti.ts. Bere se jen titulek, zdroj,
// datum a odkaz. Zpráva starší než 14 dní nebo bez shody s tématem se neukáže. Když zdroj neodpoví, blok se skryje
// a web se sestaví dál. Zdroje schválil Adam (22. 12. 2026).

export type Tema = 'tankovani' | 'energie' | 'bydleni' | 'nakupy' | 'vyplaty' | 'prace' | 'turiste' | 'prumysl' | 'ceny' | 'ekonomika';
export type Zprava = { tema: Tema; titulek: string; odkaz: string; zdroj: string; datum: Date; svet: boolean };

export const NAZVY_TEMAT: Record<Tema, string> = {
  tankovani: 'Tankování', energie: 'Energie', bydleni: 'Bydlení', nakupy: 'Nákupy', vyplaty: 'Výplaty', prace: 'Práce',
  turiste: 'Turisté', prumysl: 'Průmysl', ceny: 'Ceny', ekonomika: 'Ekonomika',
};

const ZDROJE = [
  { id: 'ct24', zdroj: 'ČT24', url: 'https://ct24.ceskatelevize.cz/rss/rubrika/ekonomika-17', domena: 'ct24.ceskatelevize.cz', svet: false },
  { id: 'irozhlas', zdroj: 'iROZHLAS', url: 'https://www.irozhlas.cz/rss/irozhlas/section/ekonomika', domena: 'www.irozhlas.cz', svet: false },
  // ze světa jen ropa a energie, ostatní světové zprávy s českými čísly na stránce nesouvisí
  { id: 'irozhlas-svet', zdroj: 'iROZHLAS', url: 'https://www.irozhlas.cz/rss/irozhlas/section/zpravy-svet', domena: 'www.irozhlas.cz', svet: true },
];

// Klíčová slova v titulku. Pořadí rozhoduje: „ceny elektřiny“ patří k energiím, ne k cenám.
const KLIC: [Tema, string][] = [
  ['tankovani', 'naft(a|y|u|ě|ou)|benz[ií]n(u|em|y|ů)?|pohonn\\p{L}+|tankov\\p{L}+|čerpac\\p{L}+|ropa|ropy|ropu|ropě|orlen\\p{L}*|unipetrol\\p{L}*'],
  ['energie', 'elektřin\\p{L}+|energi(e|í|ích|emi)|plyn(u|em)?'],
  ['bydleni', 'byt(y|ů|u|ech|em)?|hypoték?\\p{L}*|hypoteč\\p{L}+|nájm\\p{L}+|nájem\\p{L}*|bydlen\\p{L}+|nemovitost\\p{L}*'],
  ['vyplaty', 'mzd(a|y|u|ě|ou|ách)|mezd|platy|platů|výplat\\p{L}*'],
  ['prace', 'nezaměstnan\\p{L}+|zaměstnan\\p{L}+|pracovník\\p{L}*|(trhu|trh|úřad|úřadu|úřady) práce|propoušt\\p{L}+'],
  ['nakupy', 'obchody|obchodů|obchodech|nákup\\p{L}*|maloobchod\\p{L}*|supermarket\\p{L}*|řetězc\\p{L}+|e-shop\\p{L}*'],
  ['turiste', 'turist\\p{L}+|hotel\\p{L}*|ubytov\\p{L}+|dovolen\\p{L}+'],
  ['prumysl', 'průmysl\\p{L}*|továr\\p{L}+|závod(u|ů|y|ě)?|automobilk\\p{L}+|škoda auto'],
  ['ceny', 'inflac\\p{L}+|zdraž\\p{L}+|zdražen\\p{L}+|zlevn\\p{L}+|cen(a|y|u|ě|ách|ami)?|připlat\\p{L}+|čnb|sazb\\p{L}+'],
  ['ekonomika', 'hdp|ekonomik(a|y|u|ce|ou)|státn\\p{L}+ rozpoč\\p{L}+|recese|recesi|státní dluh'],
];
const TEMATA = KLIC.map(([t, v]) => [t, new RegExp(`(?<!\\p{L})(${v})(?!\\p{L})`, 'iu')] as const);
// výročí, kvízy, podcasty a „ceny“ jako ocenění
const VYNECHAT = /před \d+ lety|kvíz|podcast|nobel/iu;

const STARI_DNI = 14;
const CEKANI = 8000;

const odXml = (s: string) => s
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

async function stahni(z: (typeof ZDROJE)[number]): Promise<string | null> {
  try {
    // zkouška bez internetu: složka s uloženými kanály ct24.xml, irozhlas.xml… (ZPRAVY_SLOZKA=…)
    if (process.env.ZPRAVY_SLOZKA) return (await import('node:fs')).readFileSync(`${process.env.ZPRAVY_SLOZKA}/${z.id}.xml`, 'utf8');
    const r = await fetch(z.url, { signal: AbortSignal.timeout(CEKANI), headers: { 'user-agent': 'datacesky.cz (sestaveni webu)' } });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}

export function temaTitulku(titulek: string): Tema | null {
  if (VYNECHAT.test(titulek)) return null;
  return TEMATA.find(([, re]) => re.test(titulek))?.[0] ?? null;
}

let nacteno: Promise<Zprava[]> | null = null;

// Všechny zprávy k tématům, nejdřív domácí a od nejnovější
export function nactiZpravy(ted = new Date()): Promise<Zprava[]> {
  nacteno ??= (async () => {
    const kanaly = await Promise.all(ZDROJE.map(stahni));
    const videno = new Set<string>();
    const out: Zprava[] = [];
    ZDROJE.forEach((z, i) => {
      for (const m of (kanaly[i] ?? '').matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
        const tag = (t: string) => odXml(m[1].match(new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '');
        const titulek = tag('title'), odkaz = tag('link'), datum = new Date(tag('pubDate'));
        const tema = temaTitulku(titulek);
        const stari = (ted.valueOf() - datum.valueOf()) / 864e5;
        if (!tema || !odkaz.startsWith(`https://${z.domena}/`) || !(stari > -1 && stari <= STARI_DNI) || videno.has(odkaz)) continue;
        // i český kanál míchá zprávy ze světa (ČT24 je má v adrese /clanek/svet/)
        const svet = z.svet || odkaz.includes('/clanek/svet/');
        if (svet && tema !== 'tankovani' && tema !== 'energie') continue;
        videno.add(odkaz);
        out.push({ tema, titulek, odkaz, zdroj: z.zdroj, datum, svet });
      }
    });
    return out.sort((a, b) => Number(a.svet) - Number(b.svet) || b.datum.valueOf() - a.datum.valueOf());
  })();
  return nacteno;
}
