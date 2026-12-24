// Vodorovná řada, která se posouvá doprava: šipky, tažení myší, prstem sama (největší města, největší státy).
export function posuvnaRada(rada: HTMLElement, sipky: HTMLButtonElement[], krok: (b: HTMLButtonElement) => number) {
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stav = () => { const max = rada.scrollWidth - rada.clientWidth; sipky[0].disabled = rada.scrollLeft < 4; sipky[1].disabled = rada.scrollLeft > max - 4; };
  const posun = (x: number) => rada.scrollTo({ left: x, behavior: klid ? 'auto' : 'smooth' });
  sipky.forEach((b) => b.addEventListener('click', () => posun(rada.scrollLeft + krok(b) * rada.clientWidth * 0.7)));
  rada.addEventListener('scroll', stav, { passive: true });
  new ResizeObserver(stav).observe(rada);
  // Myš řadu chytne až po pár pixelech, ať na položky v řadě jde i kliknout; klik na konci tažení se zahodí
  let tah: { x: number; s: number; jede: boolean } | null = null, zahod = false;
  rada.addEventListener('pointerdown', (e) => { zahod = false; if (e.pointerType === 'mouse' && e.button === 0) tah = { x: e.clientX, s: rada.scrollLeft, jede: false }; });
  rada.addEventListener('pointermove', (e) => {
    if (!tah) return;
    if (!tah.jede) {
      if (Math.abs(e.clientX - tah.x) < 6) return;
      if (!(e.buttons & 1)) { tah = null; return; }
      tah.jede = zahod = true;
      rada.setPointerCapture(e.pointerId);
      rada.classList.add('je-tah');
    }
    rada.scrollLeft = tah.s - (e.clientX - tah.x);
  });
  for (const u of ['pointerup', 'pointercancel']) rada.addEventListener(u, () => { tah = null; rada.classList.remove('je-tah'); });
  rada.addEventListener('click', (e) => { if (zahod) { e.preventDefault(); e.stopPropagation(); zahod = false; } }, true);
  rada.addEventListener('dragstart', (e) => e.preventDefault());
  // Najetí na položku tak, aby byla uprostřed okna
  return (cil: HTMLElement) => posun(cil.offsetLeft - rada.offsetLeft - (rada.clientWidth - cil.offsetWidth) / 2);
}
