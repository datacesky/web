// Kresba bankovky pro stránku HDP na obyvatele (Bankovky.astro) a její obrázek ke sdílení (skripty/og_grafy.mjs).
// Vlastní návrh, žádná skutečná měna: rozeta a vlnky (giloš) počítané vzorcem, uprostřed hodnota.
// Barvy jsou proměnné --bk-papir (papír) a --bk-tisk (kresba), nastaví je řádek, ve kterém bankovka leží.
const f = (n: number) => n.toFixed(1).replace(/\.0$/, '');

// Rozeta: křivka kolem středu, která se po celém obvodu vlní a sama sebe protíná
function rozeta(cx: number, cy: number, r: number, vln: number, hloubka: number, posun = 0): string {
  let d = '';
  for (let i = 0; i <= 240; i++) {
    const u = (i / 240) * 2 * Math.PI, R = r * (1 - hloubka + hloubka * Math.cos(vln * u + posun));
    d += `${i ? 'L' : 'M'}${f(cx + R * Math.cos(u))} ${f(cy + R * Math.sin(u))}`;
  }
  return `${d}Z`;
}
const vlnka = (y: number, a: number, delka: number, posun: number) => {
  let d = '';
  for (let x = 6; x <= 214; x += 4) d += `${x > 6 ? 'L' : 'M'}${x} ${f(y + a * Math.sin((x / delka) * 2 * Math.PI + posun))}`;
  return d;
};

export const BANKOVKA = { sirka: 220, vyska: 100, hodnota: 20000 };

/** Obsah <symbol viewBox="0 0 220 100">. Vlnky a písmo se na malé bankovce slijí v jemný tón, rozeta zůstane čitelná. */
export const kresbaBankovky = () => {
  const vlny = [0, 1, 2, 3, 4, 5].map((i) => vlnka(50, 30, 104, (i * Math.PI) / 6)).join('') + [0, 1, 2].map((i) => vlnka(50, 14, 52, (i * Math.PI) / 3)).join('');
  const kruhy = [0, 1, 2].map((i) => rozeta(50, 50, 38, 12, 0.24, (i * 2 * Math.PI) / 3)).join('') + rozeta(50, 50, 22, 8, 0.3);
  return `<rect x="1.5" y="1.5" width="217" height="97" rx="8" fill="var(--bk-papir)" stroke="var(--bk-tisk)" stroke-width="3"/>`
    + `<rect x="8" y="8" width="204" height="84" rx="4" fill="none" stroke="var(--bk-tisk)" stroke-opacity=".45" stroke-width="1.5"/>`
    + `<path d="${vlny}" fill="none" stroke="var(--bk-tisk)" stroke-opacity=".32" stroke-width="1"/>`
    + `<circle cx="50" cy="50" r="39" fill="var(--bk-papir)"/><path d="${kruhy}" fill="none" stroke="var(--bk-tisk)" stroke-width="1.6"/>`
    + `<circle cx="50" cy="50" r="13" fill="var(--bk-tisk)"/><text x="50" y="57.5" text-anchor="middle" font-family="Montserrat, sans-serif" font-weight="900" font-size="21" fill="var(--bk-papir)">$</text>`
    + `<rect x="97" y="32" width="106" height="36" rx="4" fill="var(--bk-papir)"/><text x="149" y="59.5" text-anchor="middle" font-family="Montserrat, sans-serif" font-weight="900" font-size="26" fill="var(--bk-tisk)">20 000</text>`;
};

// Řada bankovek v jednom řádku: poslední je uříznutá podle hodnoty, takže délka řady přesně odpovídá číslu.
// Krok = šířka bankovky a mezera; symbol #bankovka vkládá na stránku Bankovky.astro.
const KROK = BANKOVKA.sirka + 8;
export function radaBankovek(hodnota: number): string {
  const n = hodnota / BANKOVKA.hodnota;
  // zbytek užší než okraj bankovky se nekreslí, vypadal by jako chyba (délka řádku zůstává přesná)
  const kusu = n % 1 < 0.04 ? Math.floor(n) : Math.ceil(n);
  const uses = Array.from({ length: kusu }, (_, i) => `<use href="#bankovka" x="${i * KROK}" width="${BANKOVKA.sirka}" height="${BANKOVKA.vyska}"/>`).join('');
  return `<svg viewBox="0 0 ${(n * KROK).toFixed(1)} ${BANKOVKA.vyska}" style="--n: ${n.toFixed(4)};" aria-hidden="true">${uses}</svg>`;
}
