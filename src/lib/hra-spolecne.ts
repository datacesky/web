// Společné kousky obrazovek všech her, ať se hry ovládají stejně:
// dlaždice „já“ (maskot a úroveň) do řady čísel na startu hry, maskot, který na konci hry reaguje na výsledek,
// a nabídka dalších her pod výsledkem. Styly jsou v src/styles/hry.css (hry-ja, hry-konec-maskot, hry-dalsi).
import { nactiProfil, uroven } from './hry';
import { obrazekMaskota, MAX_UROVEN } from './maskot-data';
import { osadMaskota } from './maskot-misto';
import type { Maskot } from './maskot';
import { jeEn, odkaz } from './jazyk';

const uM = (n: number) => Math.min(MAX_UROVEN, n);
const tt = (cs: string, en: string) => (jeEn() ? en : cs);

/** Dlaždice s maskotem, názvem a číslem úrovně. Vede na profil na rozcestníku her. */
export function dlazdiceJa(trida = '') {
  const u = uroven(nactiProfil().skore);
  return `<a class="hry-ja ${trida}" href="${odkaz('/hry/#profil')}" aria-label="${tt('Tvůj profil', 'Your profile')}: ${u.nazev}"><img src="${obrazekMaskota(uM(u.cislo), 'portret')}" alt="" width="44" height="44"><span><b>${u.nazev}</b><span>${tt('úroveň', 'level')} ${u.cislo}</span></span></a>`;
}

let aktivni: Maskot | null = null;
/** Maskot na konci hry: uspech 0…1, od 0,6 se raduje, od 0,3 kývne, jinak posmutní. */
export function maskotNaKonci(el: HTMLElement | null, uspech: number) {
  aktivni?.znic();
  aktivni = null;
  if (!el) return;
  const u = uroven(nactiProfil().skore);
  osadMaskota(el, { uroven: uM(u.cislo), natoceni: 0.22 }).then((m) => {
    if (!m) return;
    if (!el.isConnected) { m.znic(); return; }
    aktivni = m;
    setTimeout(() => m.akce(uspech >= 0.6 ? 'radost' : uspech >= 0.3 ? 'kyvnuti' : 'smutek'), 450);
  });
}

const IKONY: Record<string, string> = {
  spojky: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  top5: '<circle cx="12" cy="12" r="8"/><path d="M14.5 8.5h-4l-.5 3.5c.6-.4 1.3-.6 2-.6a2.4 2.4 0 1 1-2.2 3.4"/>',
  kdeakdy: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  vlajky: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
};
const HRY = [
  { id: 'spojky', href: '/hry/spojky/', nazev: ['Spojky', 'Spojky'], popis: ['Denní slovní hádanka', 'Daily word puzzle'], barva: '#E0664F' },
  { id: 'top5', href: '/hry/petiboj/', nazev: ['Pětiboj', 'Pětiboj'], popis: ['5 otázek každý den', '5 questions every day'], barva: '#1B2A4A' },
  { id: 'kdeakdy', href: '/hry/kde-a-kdy/', nazev: ['Kde a kdy?', 'Kde a kdy?'], popis: ['Místo a rok staré fotky', 'Place and year of an old photo'], barva: '#D9771F' },
  { id: 'vlajky', href: '/hry/vlajky-sveta/', nazev: ['Vlajky světa', 'World Flags'], popis: ['Bleskovka, slepá mapa, výzva', 'Blitz, blind map, challenge'], barva: '#1E8F84' },
];

/** Nabídka ostatních her pod výsledkem a odkaz zpět na všechny hry. */
export function dalsiHry(ted: string) {
  const en = jeEn() ? 1 : 0;
  return `<nav class="hry-dalsi" aria-label="${tt('Další hry', 'More games')}"><span class="hry-dalsi__nadpis">${tt('Zahraj si ještě', 'Play another')}</span><div class="hry-dalsi__rada">${HRY.filter((h) => h.id !== ted)
    .map((h) => `<a href="${odkaz(h.href)}" style="--hc:${h.barva}"><i><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[h.id]}</svg></i><span><b>${h.nazev[en]}</b><small>${h.popis[en]}</small></span></a>`)
    .join('')}</div></nav>`;
}
