// Portréty lidí v žebříčcích: soubor public/portrety/{název bez diakritiky}.webp (nebo .jpg, .png),
// třeba strnad.webp, kellnerovi.webp. Název je česká položka z grafu (pole nazev), ne celé jméno.
// Když portrét chybí, web ukáže iniciály. Fotky dodává Adam (s licencí, která to dovoluje), nestahujeme je.
// Autora a licenci každé fotky zapiš do public/portrety/zdroje.json: { "strnad": "Jan Novák, CC BY-SA 4.0" }.
import fs from 'node:fs';
import path from 'node:path';
import { slugLoga } from './loga';

const SLOZKA = path.join(process.cwd(), 'public', 'portrety');

function zdroje(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(path.join(SLOZKA, 'zdroje.json'), 'utf-8'));
  } catch {
    return {};
  }
}

export function portret(nazev: string): { src: string; autor: string | null } | null {
  const slug = slugLoga(nazev);
  for (const p of ['webp', 'jpg', 'jpeg', 'png']) {
    if (fs.existsSync(path.join(SLOZKA, `${slug}.${p}`))) return { src: `/portrety/${slug}.${p}`, autor: zdroje()[slug] ?? null };
  }
  return null;
}

// Iniciály z celého jména: „Renáta Kellnerová s rodinou“ → RK
export function inicialy(jmeno: string): string {
  const slova = jmeno.replace(/\s+(s rodinou|and family)$/i, '').split(/\s+/).filter(Boolean);
  if (slova.length === 1) return slova[0].slice(0, 2).toUpperCase();
  return (slova[0][0] + slova[slova.length - 1][0]).toUpperCase();
}
