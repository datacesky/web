// Doplní do dnešních her (components/hry/Trasa.astro) stav: co je hotové, která hra je na řadě, a nastaví hlavní tlačítko.
// Hlavní tlačítko = [data-trasa-hrat] kdekoli na stránce (uvnitř [data-trasa-hrat-text]), bez JavaScriptu vede na první hru.
import { stavTrasy } from './trasa';
import { cislo, sklonuj } from './hry';
import { t, jeEn, odkaz } from './jazyk';

export function kresliTrasu(koren: ParentNode = document) {
  const el = koren.querySelector<HTMLElement>('[data-trasa]');
  if (!el) return null;
  const s = stavTrasy(JSON.parse(el.dataset.sady || '[]')), j = jeEn() ? 1 : 0;
  el.classList.toggle('je-vse', !s.dalsi);
  for (const z of s.zastavky) {
    const li = el.querySelector<HTMLElement>(`[data-zast="${z.id}"]`);
    if (!li) continue;
    li.classList.toggle('je-hotovo', z.hotovo);
    li.classList.toggle('je-dalsi', z.id === s.dalsi?.id);
    const stav = li.querySelector<HTMLElement>('[data-zast-stav]');
    if (stav) stav.textContent = z.hotovo ? `✓ ${z.body ? `+${cislo(z.body)} ${sklonuj(z.body, 'bod', 'body', 'bodů', 'point', 'points')}` : t('hotovo', 'done')}` : z.rozehrano ? t('rozehráno', 'in progress') : z.co[j];
    else li.querySelector('a')?.setAttribute('aria-label', `${z.nazev[j]}${z.hotovo ? t(', dnes hotovo', ', done today') : ''}`);
  }
  document.querySelectorAll<HTMLAnchorElement>('[data-trasa-hrat]').forEach((a) => {
    const d = s.dalsi;
    a.href = d ? odkaz(d.href) : a.dataset.poTrase || odkaz('/hry/');
    // Text je obecný, bez názvu hry (Adam 29. 12. 2026). Kam vede, řekne velká koláž a čtečkám aria-label.
    const text = !d ? t('Hrát dál bez omezení', 'Keep playing') : d.rozehrano ? t('Pokračovat ve hře', 'Continue') : s.hotovo ? t('Zahraj si další', 'Play the next one') : t('Zahraj si', 'Play now');
    a.querySelector<HTMLElement>('[data-trasa-hrat-text]')!.textContent = text;
    if (d) a.setAttribute('aria-label', `${text}: ${d.nazev[j]}`); else a.removeAttribute('aria-label');
  });
  return s;
}
