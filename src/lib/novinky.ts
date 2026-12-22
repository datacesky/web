import { getCollection, type CollectionEntry } from 'astro:content';
import { obdobi } from './obdobi';

export type Vydani = CollectionEntry<'novinky'>;
export type Novinka = Vydani['data']['polozky'][number];

export const OBLASTI = { cesko: 'Česko', evropa: 'Evropa', svet: 'Svět' } as const;
export type Oblast = keyof typeof OBLASTI;

// Vydání novinek od nejnovějšího
export async function vydaniNovinek() {
  return (await getCollection('novinky')).sort((a, b) => b.data.datum.valueOf() - a.data.datum.valueOf());
}

// Hlavní novinka vydání: podle řádku hlavni:, jinak první položka
export function hlavniNovinka(v: Vydani): Novinka {
  return v.data.polozky.find((p) => p.id === v.data.hlavni) ?? v.data.polozky[0];
}

// Položky vydání s hlavní novinkou na začátku
export function polozkyVydani(v: Vydani): Novinka[] {
  const h = hlavniNovinka(v);
  return [h, ...v.data.polozky.filter((p) => p !== h)];
}

// „Novinky z dat: říjen 2026“ → „Říjen 2026“
export function nazevVydani(v: Vydani): string {
  const t = v.data.titul.replace(/^Novinky z dat:\s*/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export type Souhrn = NonNullable<Vydani['data']['souhrn']>;
export type BodSouhrnu = Souhrn['body'][number];

// Souhrn měsíce z nejnovějšího vydání, které ho má
export async function posledniSouhrn() {
  const v = (await vydaniNovinek()).find((x) => x.data.souhrn);
  return v ? { souhrn: v.data.souhrn!, vydani: v } : null;
}

// Nejčerstvější položky napříč vydáními: z každého ukazatele jen ta nejnovější, hlavní novinka posledního vydání první.
// Když má poslední vydání míň položek, doplní se z předchozích.
export async function posledniNovinky(kolik = 6) {
  const vydani = await vydaniNovinek();
  const videno = new Set<string>();
  const out = [];
  for (const [i, v] of vydani.entries()) {
    for (const p of polozkyVydani(v)) {
      if (videno.has(p.id)) continue;
      videno.add(p.id);
      out.push({ ...p, vydani: v.id, datumVydani: v.data.datum, hlavni: i === 0 && p === hlavniNovinka(v) });
    }
  }
  return out.slice(0, kolik);
}

// ---------- stránka Novinky: jeden seznam na měsíc ----------

export type Ton = 'dobre' | 'spatne' | 'neutralni' | 'dalsi';
// „dalsi“ mají jen starší vydání, která ještě neměla pole ton a radek
export const SKUPINY: [Ton, string][] = [['dobre', 'Lepší než loni'], ['spatne', 'Horší než loni'], ['neutralni', 'Skoro beze změny'], ['dalsi', 'Další čísla']];

export type Radek = {
  id: string;
  ton: Ton;
  // 3D ikona z public/ikony/ (bez přípony a velikosti)
  ikona: string;
  veta: string;
  cislo: string;
  slovy: string;
  // text po rozkliknutí: jedna věta z praxe a vysvětlení
  praxe?: string;
  text: string;
  graf?: Novinka['graf'];
  srovnani?: BodSouhrnu['srovnani'];
  // oblast souhrnu (odkazy #s-ceny) a ukazatel (odkazy #n-inflace), které řádek ukazuje
  oblast?: string;
  ukazatel?: string;
  tema: string;
  zdroj: string;
  url: string;
  obdobi: string;
};

// Měsíc může mít víc vydání (třeba dvě říjnová): na stránce jsou pohromadě
export type Mesic = { id: string; nazev: string; vMesici: string; rok: number; vydani: Vydani[]; souhrn?: Souhrn; radky: Radek[] };

const V_MESICI = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
const MESICE = ['Leden', 'Únor', 'Březen', 'Duben', 'Květen', 'Červen', 'Červenec', 'Srpen', 'Září', 'Říjen', 'Listopad', 'Prosinec'];

// 3D ikona podle id oblasti souhrnu nebo ukazatele
const IKONY_3D: Record<string, string> = {
  ceny: 'ceny', inflace: 'ceny', 'inflace-eu': 'ceny',
  vyplaty: 'nejbohatsi-cesi', mzdy: 'nejbohatsi-cesi',
  tankovani: 'tankovani', 'pohonne-hmoty': 'tankovani',
  energie: 'elektrina', 'elektrina-eu': 'elektrina',
  nakupy: 'supermarkety', maloobchod: 'supermarkety',
  prace: 'prace', nezamestnanost: 'prace',
  bydleni: 'bydleni', 'bydleni-eu': 'bydleni',
  ekonomika: 'rust-ekonomik', hdp: 'rust-ekonomik', 'rust-hdp-svet': 'rust-ekonomik', 'hdp-na-obyvatele-svet': 'hdp',
  prumysl: 'prumysl', turiste: 'zahranicni-turiste', narozeni: 'narozeni', 'dluh-eu': 'dluh',
};
const ikona3d = (id: string) => IKONY_3D[id] ?? 'rust-ekonomik';
// krátké jméno ukazatele do zdrojů dole
const TEMA: Record<string, string> = { turiste: 'Turisté', narozeni: 'Narozené děti' };
const maleZac = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
// starší vydání nemají pole radek: věta se složí ze štítku oblasti („Rychleji než v EU“)
const PREDPONA: Record<string, string> = { bydleni: 'Byty a domy zdražují', prace: 'Nezaměstnanost je', ekonomika: 'Ekonomika', nakupy: '' };
const starsiVeta = (b: BodSouhrnu) => (b.id in PREDPONA ? (PREDPONA[b.id] ? `${PREDPONA[b.id]} ${maleZac(b.stav)}` : b.stav) : `${b.tema}: ${maleZac(b.stav)}`);

export async function mesiceNovinek(): Promise<Mesic[]> {
  const vsechna = await vydaniNovinek();
  const podle = new Map<string, Vydani[]>();
  for (const v of vsechna) {
    const k = v.data.datum.toISOString().slice(0, 7);
    podle.set(k, [...(podle.get(k) ?? []), v]);
  }
  return [...podle].map(([id, vydani]) => {
    const od = vsechna.indexOf(vydani[0]);
    const souhrn = vydani.find((v) => v.data.souhrn)?.data.souhrn;
    // z každého ukazatele jen nejnovější výskyt v měsíci
    const polozky: Novinka[] = [];
    for (const p of vydani.flatMap((v) => polozkyVydani(v))) if (!polozky.some((q) => q.id === p.id)) polozky.push(p);
    // graf k oblasti souhrnu: nejnovější vydání do tohoto měsíce, které ukazatel má
    const sGrafem = (uk?: string) => (uk ? vsechna.slice(od).flatMap((v) => v.data.polozky).find((p) => p.id === uk) : undefined);
    const zOblasti: Radek[] = (souhrn?.body ?? []).map((b) => {
      const p = sGrafem(b.novinka);
      return {
        id: b.id, oblast: b.id, ukazatel: b.novinka, tema: b.tema, ikona: ikona3d(b.id),
        // dřív byly ceny blízko cíle ČNB „dobrá zpráva“, proti loňsku se ale skoro nemění
        ton: b.radek ? b.ton : b.id === 'ceny' && b.ton === 'dobre' ? 'neutralni' : b.ton,
        veta: b.radek?.veta ?? starsiVeta(b), cislo: b.radek?.cislo ?? b.cislo, slovy: b.radek?.slovy ?? b.popisCisla ?? '',
        praxe: b.veta, text: b.text, graf: p?.graf, 
        // pruhy jen když ukážou něco, co graf ne: srovnání s EU, nebo když graf chybí
        srovnani: p?.graf && (p.graf.typ === 'zeme' || !b.srovnani?.pruhy.some(([, , barva]) => barva === 'eu')) ? undefined : b.srovnani,
        zdroj: b.zdroj, url: b.url, obdobi: b.obdobi ?? (p ? obdobi(p.obdobi) : ''),
      };
    });
    const kryte = new Set([...zOblasti.map((r) => r.ukazatel), ...(zOblasti.some((r) => r.id === 'vyplaty') ? ['mzdy'] : [])]);
    const zUkazatelu: Radek[] = polozky.filter((p) => !kryte.has(p.id)).map((p) => ({
      id: p.id, ukazatel: p.id, tema: TEMA[p.id] ?? p.stitek ?? p.nadpis, ikona: ikona3d(p.id), ton: p.ton ?? 'dalsi',
      veta: p.radek?.veta ?? p.nadpis, cislo: p.radek?.cislo ?? p.cislo, slovy: p.radek?.slovy ?? p.popisCisla ?? '',
      text: p.text, graf: p.graf, zdroj: p.zdroj, url: p.url, obdobi: obdobi(p.obdobi),
    }));
    return { id, nazev: MESICE[Number(id.slice(5)) - 1], vMesici: V_MESICI[Number(id.slice(5)) - 1], rok: Number(id.slice(0, 4)), vydani, souhrn, radky: [...zOblasti, ...zUkazatelu] };
  });
}
