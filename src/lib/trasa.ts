// Dnešní trasa: pět denních her v jednom pořadí. Používá ji rozcestník (/hry/), úvodní stránka i konec každé hry,
// ať je všude stejné pořadí, stejné názvy a stejný stav. Lehký modul bez dat her.
// Pořadí: první se nabízí Letem světem (Adam 29. 12. 2026). Koláže k hrám jsou v public/hry/kolaze/.
import { dnes, vysledekDne, rozehrana } from './vyzva';
import { vysledekLetenek, rozehraneLetenky, NAZEV, CESTA } from './letenky-stav';
import { cisloSpojek } from './denni-hry';
import { nactiProfil, type Profil } from './hry';

export type Zastavka = { id: string; href: string; nazev: [string, string]; co: [string, string] };
export const TRASA: Zastavka[] = [
  { id: 'letenky', href: CESTA, nazev: [NAZEV, NAZEV], co: ['5 letů kolem světa', '5 flights, in Czech'] },
  { id: 'top5', href: '/hry/petiboj/', nazev: ['Pětiboj', 'Pětiboj'], co: ['5 otázek z 5 oborů', '5 questions, in Czech'] },
  { id: 'spojky', href: '/hry/spojky/', nazev: ['Spojky', 'Spojky'], co: ['Co mají slova společného', '16 words, in Czech'] },
  { id: 'kdeakdy', href: '/hry/kde-a-kdy/', nazev: ['Kde a kdy?', 'Kde a kdy?'], co: ['Místo a rok 5 fotek', '5 old photos, in Czech'] },
  { id: 'vlajky', href: '/hry/vlajky-sveta/#vyzva', nazev: ['Slepá mapa', 'Blind map'], co: ['Najdi 10 států bez popisků', '10 countries a day'] },
];

const cti = (k: string): Record<string, any> => { try { return JSON.parse(localStorage.getItem(k) || '{}') ?? {}; } catch { return {}; } };

/** Sada Kde a kdy? platná pro dnešek: poslední, která už začala (nová vychází v pondělí a ve čtvrtek) */
export const platnaSada = (sady: string[], d = dnes()) => sady.filter((x) => x <= d).sort().pop() ?? sady[0] ?? '';

export type StavZastavky = Zastavka & { hotovo: boolean; rozehrano: boolean; body: number };
/** Co je dnes dohrané a která hra je na řadě. sady = data začátku sad Kde a kdy? (rozcestník a úvod je mají v atributu data-sady). */
export function stavTrasy(sady: string[]) {
  const d = dnes(), sp = cisloSpojek(d);
  const top5 = cti('hra_top5_dny')[d], let_ = vysledekLetenek(d), spo = cti('hra_spojky_vysledky')[sp], kde = cti('hra_kdeakdy_dny')[platnaSada(sady, d)], vyz = vysledekDne(d);
  const spRoz = cti('hra_spojky_rozehrane')[sp];
  // body = kolik hra přidala do společného skóre
  const v: Record<string, [unknown, boolean, number]> = {
    top5: [top5, false, top5?.z ?? 0],
    letenky: [let_, !!rozehraneLetenky(d), let_?.z ?? 0],
    spojky: [spo, !!(spRoz?.nal?.length || spRoz?.p?.length), spo?.z ?? 0],
    kdeakdy: [kde, false, kde?.z ?? 0],
    vlajky: [vyz, !!rozehrana(d), vyz ? vyz.v.filter((x) => x === 1).length + 3 : 0],
  };
  const zastavky: StavZastavky[] = TRASA.map((z) => ({ ...z, hotovo: !!v[z.id][0], rozehrano: !v[z.id][0] && v[z.id][1], body: v[z.id][2] }));
  const hotovo = zastavky.filter((z) => z.hotovo).length;
  // na řadě je rozehraná hra, jinak první nedohraná
  const dalsi = zastavky.find((z) => z.rozehrano) ?? zastavky.find((z) => !z.hotovo) ?? null;
  return { zastavky, hotovo, dalsi, body: zastavky.reduce((s, z) => s + z.body, 0) };
}

/* ---------- týden a série ---------- */
const posun = (d: string, o: number) => new Date(Date.parse(d + 'T12:00:00Z') + o * 864e5).toISOString().slice(0, 10);

/** Kolik dní v řadě hráč hraje. Včerejší série ještě platí, starší už ne. */
export function serie(p: Profil = nactiProfil()) {
  const d = dnes();
  return p.den.posledni === d || p.den.posledni === posun(d, -1) ? p.den.serie : 0;
}
/** Dny, kdy hráč něco dohrál: z výsledků denních her a z běžící série */
function odehraneDny(p: Profil) {
  const s = new Set([...Object.keys(cti('hra_vlajky_vyzvy')), ...Object.keys(cti('hra_letenky_dny')), ...Object.keys(cti('hra_top5_dny')), ...Object.values(cti('hra_spojky_vysledky')).map((v: any) => String(v?.d ?? ''))]);
  if (p.den.posledni) for (let i = 0; i < p.den.serie; i++) s.add(posun(p.den.posledni, -i));
  return s;
}
/** Tento týden od pondělí do neděle */
export function tyden(p: Profil = nactiProfil()) {
  const d = dnes(), odPondeli = (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7, hrano = odehraneDny(p);
  return Array.from({ length: 7 }, (_, i) => { const den = posun(d, i - odPondeli); return { den, hrano: hrano.has(den), dnes: den === d, budouci: den > d }; });
}
