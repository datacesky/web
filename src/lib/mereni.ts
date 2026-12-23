// Měření návštěvnosti přes Umami Cloud (bez cookies, nic neukládá do prohlížeče, nesbírá osobní údaje).
// Skript se načítá v src/layouts/Base.astro, když je v src/data/web.ts vyplněné umami.
// Zobrazení stránek měří Umami samo, tady se posílají jen vlastní události:
//   hra-start             { hra, rezim }          spuštění hry (Letem světem, Pětiboj, Kde a kdy?, Spojky, režimy Vlajek světa)
//   hra-konec             { hra, rezim, skore }   dohraná hra (posílá zapis() v src/lib/hry.ts)
//   supermarket-trasa     { retezec }             zobrazení trasy k prodejně na mapě
//   supermarket-navigovat { retezec, aplikace }   otevření navigace v Mapy.com / Google Mapách
//   hlasovani             { zeme }                hlas pro zemi dalšího dílu
//   jazyk                 { na }                  přepnutí jazyka webu
// Nikdy sem neposílej polohu, e-mail, jméno ani nic, co by šlo spojit s konkrétním člověkem.
// Na Hobby plánu je limit 100 000 událostí (zobrazení stránek + události) měsíčně, proto žádné události na každé kliknutí.
// Když skript chybí (blokátor reklam, lokální vývoj, vyřazené vlastní návštěvy), nestane se nic.

type Data = Record<string, string | number | boolean>;

export function zaznam(nazev: string, data?: Data) {
  try { (window as any).umami?.track(nazev, data); } catch {}
}

/** Čitelné názvy her a režimů pro přehled v Umami (id ze zapis() → název) */
export const HRA: Record<string, string> = { top5: 'petiboj', kdeakdy: 'kde-a-kdy', vlajky: 'vlajky-sveta', spojky: 'spojky', letenky: 'letem-svetem' };
