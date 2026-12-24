// HDP na obyvatele: pořadí států pro stránku /zebricky/hdp-na-obyvatele/. Stejné hodnoty i pořadí jako vrstva hdp na glóbusu,
// v Žebříčcích a v Novinkách (src/lib/svet.ts). Běží jen při buildu.
import { zebricek, jmeno, ZEME, META } from './svet';

export type ZemeHdp = { a3: string; a2: string; n: string; v: number; r: number };
export const hdpZemi = (): ZemeHdp[] => zebricek('hdp').filter((z) => z.r).map((z) => ({ a3: z.a3, a2: ZEME[z.a3][1], n: jmeno(z.a3), v: z.v, r: z.r }));
export const HDP_META = META.hdp;
export const HDP_ROK = META.roky.hdp;
