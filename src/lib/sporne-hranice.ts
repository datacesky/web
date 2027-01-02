// Sporné hranice (Maroko a Západní Sahara, Izrael a palestinská území, Čína a Indie, Indie a Pákistán v Kašmíru).
// Kreslí se čárkovaně: plná čára, kterou mají na hranici obě země, se přetáhne barvou země a na ni přijdou čárky.
// Čáry připravuje skripty/hranice_sveta.py. Hry je mají v public/data/hra-vlajky.json (pole mapa.sporne),
// glóbus, Svět a Cesta čápů v src/lib/sporne-svet.ts.

/** s = kódy obou stran ('' = území, které ve hrách není), d = cesta SVG */
export type SpornaCesta = { s: [string, string]; d: string };

/** Čárka a mezera podle tloušťky čáry */
export const carky = (sirka: number): [number, number] => [sirka * 4.5, sirka * 3.5];
