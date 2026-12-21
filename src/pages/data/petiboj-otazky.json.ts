// Otázky pro Pětiboj jako jeden soubor: nadčasový balík a aktuální otázky, které ještě platí.
// Samostatně, ať se balík nestahuje na jiných stránkách. Hra ho bere v src/pages/hry/petiboj.astro.
import fs from 'node:fs';
import path from 'node:path';
import { BALIK } from '../../data/top5-balik';
import type { Aktualni } from '../../lib/top5-vyber';

const SLOZKA = path.join(process.cwd(), 'src', 'data', 'petiboj-aktualni');

// Chyba v ručně upraveném souboru nesmí zastavit celý web: vadná otázka se jen vynechá a napíše se to do výpisu sestavení
function aktualni(): Aktualni[] {
  const dnes = new Date().toISOString().slice(0, 10), out: Aktualni[] = [];
  for (const f of fs.existsSync(SLOZKA) ? fs.readdirSync(SLOZKA).filter((x) => x.endsWith('.json')).sort() : []) {
    try {
      const v = JSON.parse(fs.readFileSync(path.join(SLOZKA, f), 'utf8')) as Aktualni;
      if (v.do < dnes) continue;
      const otazky = v.otazky.filter((o) => {
        const ok = o.id && o.q && o.ok && o.src && o.url && o.sp?.length === 4 && new Set([o.ok, ...o.sp]).size === 5;
        if (!ok) console.warn(`Pětiboj: vynechávám otázku „${o.q ?? o.id}“ v ${f}, chybí jí odpověď, zdroj nebo má dvě stejné možnosti.`);
        return ok;
      });
      out.push({ ...v, otazky });
    } catch (e) { console.warn(`Pětiboj: soubor ${f} se nepodařilo přečíst (${(e as Error).message}), jeho otázky ve hře nebudou.`); }
  }
  return out;
}

export const GET = () => new Response(JSON.stringify({ balik: BALIK, aktualni: aktualni() }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
