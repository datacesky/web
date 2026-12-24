// Největší státy světa podle obyvatel a podle rozlohy (stránky /zebricky/staty-podle-poctu-obyvatel/ a -rozlohy/).
// 197 států: 193 členů OSN, Vatikán, Palestina, Kosovo a Tchaj-wan. Hodnoty jsou z src/data/svet.json, jen Vatikán tam není.
// Běží jen při buildu.
import fs from 'node:fs';
import { hodnota } from './svet';

export type Rezim = 'pop' | 'area';
export type Stat = { a3: string; a2: string; n: string; v: number; poradi: number; evropa: boolean };

// Vatikán: 882 lidí k 31. 12. 2024 (Stát Vatikán), 0,44 km² (OSN, Demografická ročenka 2025)
const VATIKAN: Record<Rezim, number> = { pop: 882, area: 0.44 };
const JMENA: Record<string, string> = { USA: 'USA', COD: 'DR Kongo', SWZ: 'Eswatini', GBR: 'Velká Británie' };
// Státy, které v Evropě leží jen malou částí nebo do ní patří jen podle některých dělení, v evropském pořadí nejsou
const MIMO_EVROPU = new Set(['TUR', 'KAZ', 'AZE', 'GEO', 'CYP']);

const vlajky = JSON.parse(fs.readFileSync('public/data/hra-vlajky.json', 'utf8')).zeme as { c: string; a2: string; n: string; cont: string[] }[];

export function staty(rezim: Rezim): Stat[] {
  return vlajky
    .map((z) => ({
      a3: z.c, a2: z.a2.toLowerCase(), n: JMENA[z.c] ?? z.n,
      v: z.c === 'VAT' ? VATIKAN[rezim] : hodnota(rezim, z.c === 'UNK' ? 'XKX' : z.c)!,
      evropa: z.cont.includes('EU') && !MIMO_EVROPU.has(z.c),
    }))
    .sort((a, b) => b.v - a.v)
    .map((z, i) => ({ ...z, poradi: i + 1 }));
}
