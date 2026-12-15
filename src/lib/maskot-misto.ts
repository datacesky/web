// Vloží maskota do prvku: hned obrázek lva (public/maskot/) a když to prohlížeč zvládne, po chvíli živého
// 3D lva přes něj (three.js se stahuje až tady). S volbou zivy: false zůstane jen obrázek.
import { obrazekMaskota, type Pohled } from './maskot-data';
import type { Maskot } from './maskot';

function umiWebgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const pockej = () => new Promise<void>((ok) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(() => ok(), { timeout: 1200 }) : setTimeout(ok, 300)));

export async function osadMaskota(el: HTMLElement, o: { uroven: number; pohled?: Pohled; zivy?: boolean; uvitani?: boolean; natoceni?: number; interaktivni?: boolean }): Promise<Maskot | null> {
  el.classList.add('maskot');
  let img = el.querySelector<HTMLImageElement>('.maskot__obr');
  if (!img) {
    img = new Image();
    img.className = 'maskot__obr';
    img.alt = '';
    img.decoding = 'async';
    el.appendChild(img);
  }
  img.src = obrazekMaskota(o.uroven, o.pohled);
  if (o.zivy === false || !umiWebgl() || (navigator as any).connection?.saveData) return null;
  await pockej();
  try {
    const { vytvorMaskota } = await import('./maskot');
    const m = await vytvorMaskota(el, { uroven: o.uroven, pohled: o.pohled, uvitani: o.uvitani, natoceni: o.natoceni, interaktivni: o.interaktivni });
    el.classList.add('maskot--zivy');
    return m;
  } catch {
    return null;
  }
}
