// Sekvenční paleta od světlé po navy. Tmavší = vyšší hodnota (v tmavém režimu světlejší = vyšší).
// Barvy jsou CSS proměnné --k1 až --k5 z global.css. Pro export do PNG se používá světlá verze.
// Promítání mapy krajů: d3.geoMercator().fitExtent([[10, 10], [990, 567.5]], kraje z Natural Earth 1:10m),
// parametry jsou v src/data/cesko-mapa.json (projekce).
export const PALETA = ['var(--k1)', 'var(--k2)', 'var(--k3)', 'var(--k4)', 'var(--k5)'];
export const BEZ_DAT = 'var(--k-bez)';
export const PALETA_SVETLA = ['#DDE2EA', '#AEB9CB', '#7D8DA8', '#4B5E82', '#1B2A4A'];
export const BEZ_DAT_SVETLA = '#E4DDCF';
// Převede barvu z palety na pevnou světlou (pro canvas a stažení PNG)
export const svetlaBarva = (b: string) => {
  const i = PALETA.indexOf(b);
  if (i >= 0) return PALETA_SVETLA[i];
  if (b === BEZ_DAT) return BEZ_DAT_SVETLA;
  return b.startsWith('var(--slate') ? '#6E7C96' : b;
};

// Zaokrouhlí na dvě platné číslice, aby legenda byla čitelná (524 951 → 520 000).
export function zaokrouhli(v: number): number {
  if (v === 0) return 0;
  const rad = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - 1);
  return Math.round(v / rad) * rad;
}

// Hranice tříd podle kvantilů. Vrací až 4 hranice pro 5 tříd.
export function hranice(hodnoty: number[], pocetTrid = PALETA.length): number[] {
  const s = [...hodnoty].sort((a, b) => a - b);
  const out: number[] = [];
  for (let i = 1; i < pocetTrid; i++) {
    const q = (s.length - 1) * (i / pocetTrid);
    const lo = Math.floor(q);
    const hi = Math.ceil(q);
    out.push(zaokrouhli(s[lo] + (s[hi] - s[lo]) * (q - lo)));
  }
  return [...new Set(out)];
}

export function trida(v: number, hr: number[]): number {
  let i = 0;
  while (i < hr.length && v > hr[i]) i++;
  return i;
}

export function barvaTridy(i: number, pocetTrid: number): string {
  if (pocetTrid <= 1) return PALETA[PALETA.length - 1];
  const idx = Math.round((i * (PALETA.length - 1)) / (pocetTrid - 1));
  return PALETA[idx];
}

export type Vrstva = {
  id: string;
  skupina: string;
  // Volitelně vývoj v čase: { '2015': { praha: 1, ... }, ... }. Když je vyplněné, objeví se posuvník let.
  roky?: Record<string, Record<string, number>>;
  nazev: string;
  popis: string;
  // 'mesta' = bubliny ve městech, data jsou v src/data/mesta.json
  typ: 'ciselna' | 'kategorie' | 'mesta';
  // Ikona (cesta SVG ve stylu Tabler, 24×24)
  ikona?: string;
  jednotka?: string;
  desetinna?: number;
  obdobi: string;
  zdroj: string;
  zdrojUrl: string;
  soucet?: boolean;
  barvy?: Record<string, string>;
  hodnoty: Record<string, number | string>;
  // anglické texty (vrací se samy podle jazyka stránky, viz dvojjazycne v src/lib/jazyk.ts)
  en?: Partial<Pick<Vrstva, 'nazev' | 'popis' | 'jednotka' | 'obdobi' | 'zdroj'>>;
};

export function barvaKraje(v: Vrstva, id: string, hr: number[]): string {
  const h = v.hodnoty[id];
  if (h === undefined) return BEZ_DAT;
  if (v.typ === 'kategorie') return v.barvy?.[String(h)] ?? 'var(--slate)';
  return barvaTridy(trida(Number(h), hr), hr.length + 1);
}
