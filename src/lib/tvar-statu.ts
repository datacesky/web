// Tvar státu vyplněný jeho vlajkou jako SVG. Tvary jsou v src/data/staty-tvary.json (první desítky a Česko)
// a v public/data/staty-tvary.json (všechny, pro hledání), generuje je skripty/staty_tvary.py.
export type Tvar = [number, number, string]; // šířka, výška, cesta

const obr = (a2: string, x: number, y: number, w: number) =>
  `<image href="/vlajky/${a2}.svg" x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(w * 0.75)}"/>`;

// Vlajka 4 : 3 přes celý tvar, na střed. U tří států ručně tak, aby byl vidět její znak.
function vypln(a3: string, a2: string, w: number, h: number): string {
  const W = Math.max(w, (h * 4) / 3);
  if (a3 === 'CHN') return obr(a2, (w - W) * 0.42, (h - W * 0.75) / 2, W);
  // USA: hvězdy na Aljašce, na pevnině celá vlajka
  if (a3 === 'USA') return obr(a2, 0, 0, W) + obr(a2, w * 0.37, h * 0.44, w * 0.7);
  // Kanada: list na pevnině západně od Hudsonova zálivu, pruhy protažené přes celou výšku
  if (a3 === 'CAN') {
    const f = w * 0.7, x = w * 0.01;
    return `<path fill="#d52b1e" d="M0 0h${w}v${h}H0z"/><path fill="#fff" d="M${Math.round(x + f * 0.235)} 0h${Math.round(f * 0.53)}v${h}h-${Math.round(f * 0.53)}z"/>${obr(a2, x, h * 0.4, f)}`;
  }
  return obr(a2, (w - W) / 2, (h - W * 0.75) / 2, W);
}

export const kresba = (a3: string, a2: string, [w, h, d]: Tvar, id: string) =>
  `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${vypln(a3, a2, w, h)}</g><path class="obrys" d="${d}"/>`;
