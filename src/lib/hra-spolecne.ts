// Společné kousky obrazovek všech her, ať se hry ovládají stejně:
// dlaždice „já“ (maskot a úroveň) do řady čísel na startu hry, maskot, který na konci hry reaguje na výsledek,
// a nabídka dalších her pod výsledkem. Styly jsou v src/styles/hry.css (hry-ja, hry-konec-maskot, hry-dalsi).
import { nactiProfil, uroven } from './hry';
import { obrazekMaskota, MAX_UROVEN } from './maskot-data';
import { osadMaskota } from './maskot-misto';
import type { Maskot } from './maskot';
import { jeEn, odkaz } from './jazyk';
import { NAZEV, CESTA } from './letenky-stav';

const uM = (n: number) => Math.min(MAX_UROVEN, n);
const tt = (cs: string, en: string) => (jeEn() ? en : cs);

/** Dlaždice s maskotem, názvem a číslem úrovně. Vede na profil na rozcestníku her. */
export function dlazdiceJa(trida = '') {
  const u = uroven(nactiProfil().skore);
  return `<a class="hry-ja ${trida}" href="${odkaz('/hry/#profil')}" aria-label="${tt('Tvůj profil', 'Your profile')}: ${tt('úroveň', 'level')} ${u.cislo}"><img src="${obrazekMaskota(uM(u.cislo), 'portret')}" alt="" width="44" height="44"><span><b>${tt('Úroveň', 'Level')} ${u.cislo}</b><span>${tt('tvůj profil', 'your profile')}</span></span></a>`;
}

let aktivni: Maskot | null = null;
/** Maskot na konci hry: uspech 0…1, od 0,6 se raduje, od 0,3 kývne, jinak posmutní. */
export function maskotNaKonci(el: HTMLElement | null, uspech: number) {
  aktivni?.znic();
  aktivni = null;
  if (!el) return;
  const u = uroven(nactiProfil().skore);
  osadMaskota(el, { uroven: uM(u.cislo) }).then((m) => {
    if (!m) return;
    if (!el.isConnected) { m.znic(); return; }
    aktivni = m;
    setTimeout(() => m.akce(uspech >= 0.6 ? 'radost' : uspech >= 0.3 ? 'kyvnuti' : 'smutek'), 450);
  });
}

// Ikony her jsou 3D obrázky z public/hry/ikony/ (vyrábí je dílna /ladeni/ikony/ ze src/lib/ikony-her.ts)
const HRY = [
  { id: 'letenky', href: CESTA, nazev: [NAZEV, NAZEV], popis: ['Pět letů denně kolem světa', 'Five flights a day'], barva: '#86BBD8' },
  { id: 'spojky', href: '/hry/spojky/', nazev: ['Spojky', 'Spojky'], popis: ['Denní slovní hádanka', 'Daily word puzzle'], barva: '#E0664F' },
  { id: 'top5', href: '/hry/petiboj/', nazev: ['Pětiboj', 'Pětiboj'], popis: ['5 otázek každý den', '5 questions every day'], barva: '#1B2A4A' },
  { id: 'kdeakdy', href: '/hry/kde-a-kdy/', nazev: ['Kde a kdy?', 'Kde a kdy?'], popis: ['Místo a rok staré fotky', 'Place and year of an old photo'], barva: '#D9771F' },
  { id: 'vlajky', href: '/hry/vlajky-sveta/', nazev: ['Vlajky světa', 'World Flags'], popis: ['Bleskovka, slepá mapa, výzva', 'Blitz, blind map, challenge'], barva: '#1E8F84' },
];

/** Nabídka ostatních her pod výsledkem a odkaz zpět na všechny hry. */
export function dalsiHry(ted: string) {
  const en = jeEn() ? 1 : 0;
  return `<nav class="hry-dalsi" aria-label="${tt('Další hry', 'More games')}"><span class="hry-dalsi__nadpis">${tt('Zahraj si ještě', 'Play another')}</span><div class="hry-dalsi__rada">${HRY.filter((h) => h.id !== ted)
    .map((h) => `<a href="${odkaz(h.href)}" style="--hc:${h.barva}"><i><img src="/hry/ikony/${h.id}.webp" alt="" width="64" height="64" loading="lazy"></i><span><b>${h.nazev[en]}</b><small>${h.popis[en]}</small></span></a>`)
    .join('')}</div></nav>`;
}
