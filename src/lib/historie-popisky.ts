// Popisky a značky nad mapou Historického okénka (HTML prvky).
// Prvky, které se mezi roky nemění, zůstávají na místě. O tom, co se ukáže, rozhoduje pořadí důležitosti:
// co by se křížilo s důležitějším popiskem nebo by přečnívalo z mapy, se schová.
import type { Kamera, Mapa } from './historie-mapa';

export type Popisek = {
  klic: string; druh: 'zeme' | 'mesto' | 'soused' | 'znacka' | 'bod';
  x: number; y: number;           // místo v souřadnicích mapy
  dulezitost: number;             // menší číslo = dřív na řadě
  prvek: () => HTMLElement;
  text?: string; druhyRadek?: string; pismo?: number; tloustka?: number;
  dx?: number; dy?: number;       // posun značky ve vějíři (px)
  r?: number;                     // poloměr kolečka značky (px)
  oblast?: string[];              // díly mapy, ke kterým název patří (když jich je víc)
  maly?: boolean; ztrata?: boolean; vzdy?: boolean; bezTextu?: boolean; textNad?: boolean;
};
type Ram = [number, number, number, number];
type Polozka = { p: Popisek; el: HTMLElement; dx: number; dy: number; videt: boolean };

const platno = document.createElement('canvas').getContext('2d')!;
const sirky = new Map<string, number>();
export const zapomenSirky = () => sirky.clear();
const sirkaTextu = (t: string, px: number, vaha: number) => {
  const k = `${px}|${vaha}|${t}`;
  let w = sirky.get(k);
  if (w === undefined) { platno.font = `${vaha} ${px}px "Archivo Variable", Archivo, system-ui, sans-serif`; w = platno.measureText(t).width; sirky.set(k, w); }
  return w;
};
const VEDLE = 2;
const OKOLI = [[0, -14], [0, 14], [-18, 0], [18, 0], [-18, 14], [18, 14], [-18, -14], [18, -14], [0, -26], [0, 26], [-36, 0], [36, 0], [-36, 14], [36, 14], [-36, -14], [36, -14], [-20, 28], [20, 28], [0, 38], [-52, 0], [52, 0]];
const krizi = (a: Ram, b: Ram) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function vytvorPopisky(vrstva: HTMLElement, mapa: Mapa, prekazky: () => { okraj: Ram; zakazane: Ram[] }) {
  const polozky = new Map<string, Polozka>();
  let poradi: Polozka[] = [];
  let posunVrstvy: Kamera | null = null;

  const nastav = (nove: Popisek[]) => {
    const klice = new Set(nove.map((p) => p.klic));
    for (const [k, v] of polozky) if (!klice.has(k)) { v.el.remove(); polozky.delete(k); }
    const nasada = document.createDocumentFragment();
    for (const p of nove) {
      const v = polozky.get(p.klic);
      if (v) v.p = p;
      else {
        const el = p.prvek();
        el.classList.add('je-skryty');
        nasada.append(el);
        polozky.set(p.klic, { p, el, dx: 0, dy: 0, videt: false });
      }
    }
    vrstva.append(nasada);
    poradi = [...polozky.values()].sort((a, b) => a.p.dulezitost - b.p.dulezitost);
  };

  // ---------------------------------------------------------------- rozmístění pro danou kameru
  const rozmisti = (k: Kamera) => {
    const { okraj, zakazane } = prekazky();
    const hotove: Ram[] = [...zakazane];
    const volne = (r: Ram, okraje = true) => (!okraje || (r[0] >= okraj[0] && r[1] >= okraj[1] && r[2] <= okraj[2] && r[3] <= okraj[3])) && !hotove.some((h) => krizi(r, h));
    // tmavé území pod textem: 1 všude, 0 nikde, -1 napůl (tam by se text nečetl)
    const tmave = (r: Ram) => {
      const y = ((r[1] + r[3]) / 2 - k.ty) / k.s;
      let n = 0;
      for (const f of [0.04, 0.35, 0.65, 0.96]) {
        const d = mapa.druhPod((r[0] + (r[2] - r[0]) * f - k.tx) / k.s, y);
        if (d === 'jadro' || d === 'koruna') n++;
      }
      return n === 4 ? 1 : n === 0 ? 0 : -1;
    };
    // vedle území: popisek nesmí ležet na jiné části mapovaného státu
    const vedle = (r: Ram) => [0.04, 0.35, 0.65, 0.96].every((f) => [0.15, 0.85].every((g) => {
      const d = mapa.druhPod((r[0] + (r[2] - r[0]) * f - k.tx) / k.s, (r[1] + (r[3] - r[1]) * g - k.ty) / k.s);
      return d === null || d === 'ricce';
    }));
    // nejdřív kolečka značek: co by se překrývalo (Praha a Bílá hora), odsune se od sebe
    const kolecka = new Map<Polozka, { cx: number; cy: number; r: number }>();
    for (const v of poradi) if (v.p.druh === 'znacka') {
      const o = { cx: v.p.x * k.s + k.tx + (v.p.dx ?? 0), cy: v.p.y * k.s + k.ty + (v.p.dy ?? 0), r: v.p.r ?? 14 };
      // pod velký rok a tlačítka kolečko nepatří, sjede pod ně
      for (const z of zakazane) if (krizi([o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r], z)) o.cy = z[1] > okraj[3] / 2 ? z[1] - o.r - 1 : z[3] + o.r + 1; // nad legendu dole, nebo pod kartu nahoře
      for (let i = 0; i < 6; i++) {
        let hnulo = false;
        for (const h of kolecka.values()) {
          const ax = o.cx - h.cx, ay = o.cy - h.cy, d = Math.hypot(ax, ay), min = o.r + h.r + 3;
          if (d >= min - 0.5) continue;
          const [ux, uy] = d > 1 ? [ax / d, ay / d] : [-0.8, 0.6];
          o.cx = h.cx + ux * min; o.cy = h.cy + uy * min; hnulo = true;
        }
        if (!hnulo) break;
      }
      kolecka.set(v, o);
      if (o.cx > okraj[0] - 4 && o.cx < okraj[2] + 4 && o.cy > okraj[1] - 4 && o.cy < okraj[3] + 4) hotove.push([o.cx - o.r - 1, o.cy - o.r - 1, o.cx + o.r + 1, o.cy + o.r + 1]);
    }
    for (const v of poradi) {
      const { p, el } = v;
      const x = p.x * k.s + k.tx, y = p.y * k.s + k.ty;
      const px = p.pismo ?? 12, w = p.text ? sirkaTextu(p.text, px, p.tloustka ?? 700) + 2 : 0;
      let videt = false, dx = 0, dy = 0, svetly = false, vlevo = false, nad = false, sTextem = false, stitek = false;
      if (p.druh === 'znacka') {
        const { cx, cy, r } = kolecka.get(v)!;
        const o4 = p.vzdy ? -4 : r - 5; // u okraje celé kolečko, nebo nic (panovník vždycky)
        videt = cx > okraj[0] + o4 && cx < okraj[2] - o4 && cy > okraj[1] + o4 && cy < okraj[3] - o4;
        if (videt) {
          if (!p.bezTextu) {
            // jméno vpravo, vlevo nebo nad kolečkem, nejradši celé na jedné barvě; panovník má jméno vždycky
            const nadRam: Ram = [cx - w / 2, cy - r - 19, cx + w / 2, cy - r - 3], kand: [Ram, boolean, boolean][] = [
              [[cx + r + 5, cy - 8, cx + r + 5 + w, cy + 8], false, false], [[cx - r - 5 - w, cy - 8, cx - r - 5, cy + 8], true, false], [nadRam, false, true]];
            if (p.textNad) kand.unshift(kand.pop()!);
            const volny = kand.filter(([ram]) => volne(ram)), vyber = volny.find(([ram]) => tmave(ram) >= 0) ?? (p.vzdy ? volny[0] : undefined);
            if (vyber) {
              const [ram] = vyber, t = tmave(ram);
              sTextem = true; [, vlevo, nad] = vyber; svetly = t === 1; stitek = t < 0;
              hotove.push(ram);
            }
          }
        }
        dx = cx - x; dy = cy - y;
        el.classList.toggle('je-stitek', stitek); el.classList.toggle('je-nad', nad); el.classList.toggle('je-vlevo', vlevo); el.classList.toggle('je-bez-textu', !sTextem);
      } else if (p.druh === 'bod') {
        videt = true; hotove.push([x - 5, y - 5, x + 5, y + 5]);
      } else if (p.druh === 'mesto') {
        const bod: Ram = [x - 6, y - 6, x + 6, y + 6];
        if (p.bezTextu) videt = volne(bod);
        else for (const vl of [false, true]) {
          const ram: Ram = vl ? [x - 9 - w, y - 7, x - 7, y + 7] : [x + 7, y - 7, x + 9 + w, y + 7];
          const t = tmave(ram);
          if (t < 0 || !volne(ram) || !volne(bod)) continue;
          videt = true; vlevo = vl; svetly = t === 1; sTextem = true;
          hotove.push(ram, bod); break;
        }
        // hlavní město má tečku, i když se jméno nevejde
        if (!videt && p.vzdy && volne(bod)) { videt = true; hotove.push(bod); }
        el.classList.toggle('je-vlevo', vlevo); el.classList.toggle('je-bez-textu', !sTextem);
      } else {
        // země a sousedé: doprostřed, malému území vedle něj tmavým písmem
        const h = px * 1.3 + (p.druhyRadek ? 15 : 0), sw = Math.max(w, p.druhyRadek ? sirkaTextu(p.druhyRadek, 12, 800) : 0);
        const ram = (ox: number, oy: number): Ram => [x + ox - sw / 2, y + oy - h / 2, x + ox + sw / 2, y + oy + h / 2];
        const zkus = (ox: number, oy: number, jen?: number) => {
          const r = ram(ox, oy);
          if (!volne(r) || (jen === VEDLE && !vedle(r))) return false;
          const t = tmave(r);
          if (p.druh === 'zeme' && !p.ztrata && (t < 0 || (jen !== undefined && t !== (jen === VEDLE ? 0 : jen)))) return false;
          if (p.ztrata && jen !== undefined && t !== jen) return false;
          videt = true; dx = ox; dy = oy; svetly = t === 1; hotove.push([r[0] - 3, r[1] - 1, r[2] + 3, r[3] + 1]);
          return true;
        };
        if (p.druh === 'soused') { if (!zkus(0, 0, VEDLE)) for (const [ox, oy] of OKOLI) if (zkus(ox, oy, VEDLE)) break; }
        else if (!zkus(0, 0)) {
          const zdeDil = mapa.dilPod(p.x, p.y), dily = p.oblast ?? (zdeDil ? [zdeDil] : []);
          const oblast = p.ztrata || !dily.length ? null : mapa.ramDilu(dily);
          // vedle se píše malé území a název, který je delší než jeho území
          const okolo = oblast && (p.maly || p.oblast || w > (oblast[2] - oblast[0]) * k.s * 1.1) ? oblast : null;
          // název velké země zůstává uvnitř tmavého území, jen uhne značkám a městům
          const zde = mapa.druhPod(p.x, p.y), jen = p.ztrata ? 0 : zde === 'jadro' || zde === 'koruna' ? 1 : undefined;
          const pokusy: [number, number, number?][] = OKOLI.map(([ox, oy]) => [ox, oy, jen]);
          if (okolo) {
            const [a, b, c, d] = [okolo[0] * k.s + k.tx - x, okolo[1] * k.s + k.ty - y, okolo[2] * k.s + k.tx - x, okolo[3] * k.s + k.ty - y];
            const my = (b + d) / 2, mx = (a + c) / 2;
            const kolem: [number, number, number][] = [[a - sw / 2 - 5, my, VEDLE], [mx, b - h / 2 - 3, VEDLE], [mx, d + h / 2 + 3, VEDLE], [c + sw / 2 + 5, my, VEDLE], [a - sw / 2 + 4, b, VEDLE], [a - sw / 2 + 4, d, VEDLE], [c + sw / 2 - 4, b, VEDLE], [c + sw / 2 - 4, d, VEDLE], [a, b - h / 2 - 3, VEDLE],
              ...[0.2, 0.35, 0.65, 0.8, 0.95].flatMap((f): [number, number, number][] => [[a - sw / 2 - 5, b + (d - b) * f, VEDLE], [c + sw / 2 + 5, b + (d - b) * f, VEDLE]])];
            // malé území má popisek nejradši vedle, velké uvnitř
            if (p.maly) pokusy.unshift(...kolem); else pokusy.push(...kolem);
          }
          // uhnout smí jen uvnitř svého území (MORAVA nesmí skončit v Rakousích)
          const doma = (ox: number, oy: number) => dily.includes(mapa.dilPod((x + ox - k.tx) / k.s, (y + oy - k.ty) / k.s) ?? '');
          for (const [ox, oy, tma] of pokusy) if ((tma === VEDLE || p.ztrata || doma(ox, oy)) && zkus(ox, oy, tma)) break;
        }
      }
      v.dx = dx; v.dy = dy;
      if (videt !== v.videt) { v.videt = videt; el.classList.toggle('je-skryty', !videt); if (p.druh === 'znacka') (el as HTMLButtonElement).tabIndex = videt ? 0 : -1; }
      el.classList.toggle('je-svetly', svetly);
    }
  };

  const umisti = (k: Kamera, jenPosun = false) => {
    // při samotném posunu stačí hýbat celou vrstvou, jednotlivé popisky zůstanou
    if (jenPosun && posunVrstvy && posunVrstvy.s === k.s) {
      vrstva.style.transform = `translate3d(${(k.tx - posunVrstvy.tx).toFixed(1)}px, ${(k.ty - posunVrstvy.ty).toFixed(1)}px, 0)`;
      return;
    }
    posunVrstvy = k; vrstva.style.transform = '';
    for (const v of poradi) if (v.videt) v.el.style.transform = `translate(${(v.p.x * k.s + k.tx + v.dx).toFixed(1)}px, ${(v.p.y * k.s + k.ty + v.dy).toFixed(1)}px)`;
  };
  return { nastav, rozmisti, umisti };
}
