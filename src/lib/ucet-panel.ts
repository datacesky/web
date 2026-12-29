// Řádek s účtem (přihlášení / kdo hraje / stav ukládání) a okno pro přihlášení a správu účtu.
// Logika přihlášení a ukládání je v src/lib/ucet.ts, tady je jen vzhled. Styly jsou v src/styles/hry.css (hry-ucet).
//
// Použití: vlozUcet(prvek, { tmave: true }) vykreslí řádek do prvku a sám ho překresluje, když se stav účtu změní.

import { stavUctu, naZmenuUctu, prihlasGoogle, posliKod, overKod, odhlas, smazUcet, rozhodni, synchronizuj, nastavZebricek, type StavUctu } from './ucet';
import { t, odkaz, lokal } from './jazyk';
import { cislo, sklonuj, LIMITY } from './hry';

// Pravidla bodů v žebříčku. Čísla limitů se berou z LIMITY v src/lib/hry.ts, ať text vždy sedí.
// 500 = celkový denní strop na serveru (v_limit v navody/ucty/databaze.sql).
function pravidlaZebricku() {
  const L = Object.values(LIMITY);
  const seznam = (en: boolean) => L.map((x, i) => `${i && i === L.length - 1 ? (en ? ' and ' : ' a ') : i ? ', ' : ''}${en ? x.nazevEn : x.nazev} ${x.body}`).join('');
  return t(
    `Body v žebříčku jdou za skóre ze her. Denní hry (Letem světem, Pětiboj, Kde a kdy?, denní výzva) se počítají celé. Z režimů Vlajek světa, které jdou hrát pořád dokola, se do žebříčku za den počítá nejvýš: ${seznam(false)} bodů. Celkové skóre ti roste dál bez omezení. Velké skóre z doby před účtem se do žebříčku dorovná postupně, nejvýš o 500 bodů za den.`,
    `Leaderboard points follow your game score. Daily games (Letem světem, Pětiboj, Kde a kdy?, the daily challenge) count in full. From the World Flags modes you can replay any time, at most this much counts per day: ${seznam(true)} points. Your total score keeps growing without limits. A big score from before you had an account catches up gradually, at most 500 points a day.`,
  );
}

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

// Ikony Tabler (obrys 24×24) jako na zbytku webu
const CESTY: Record<string, string> = {
  osoba: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M6.17 18.85A4 4 0 0 1 10 16h4a4 4 0 0 1 3.83 2.86',
  mail: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 7l9 6 9-6',
  ulozeno: 'M11 18H6.66C4.08 18 2 16 2 13.52s2.08-4.48 4.66-4.48c.39-1.77 1.79-3.2 3.67-3.78 1.88-.57 3.96-.19 5.45 1 1.49 1.19 2.16 3.01 1.77 4.77h.99c1.39 0 2.58.82 3.14 2.01 M15 19l2 2 4-4',
  offline: 'M9.58 5.55c.24-.11.49-.21.75-.29 1.88-.57 3.96-.19 5.45 1 1.49 1.19 2.16 3.01 1.77 4.77h.99a3.47 3.47 0 0 1 2.46 5.94M18 18H6.66C4.08 18 2 16 2 13.52s2.08-4.48 4.66-4.48c.13-.58.37-1.13.7-1.62 M3 3l18 18',
  uklada: 'M20 11a8.1 8.1 0 0 0-15.5-2M4 5v4h4 M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4',
  chyba: 'M12 9v4 M12 16v.01 M10.36 3.59 2.26 17.12a1.91 1.91 0 0 0 1.63 2.88h16.22a1.91 1.91 0 0 0 1.63-2.87L13.64 3.59a1.91 1.91 0 0 0-3.28 0z',
  zavrit: 'M18 6 6 18 M6 6l12 12',
  zpet: 'M5 12h14 M5 12l6 6 M5 12l6-6',
  odhlasit: 'M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2 M9 12h12l-3-3 M18 15l3-3',
  pohar: 'M8 21h8 M12 17v4 M7 4h10 M17 4v8a5 5 0 0 1-10 0V4 M3 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  zamek: 'M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z M11 16a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M8 11V7a4 4 0 1 1 8 0v4',
};
const ik = (n: string, v = 18) => `<svg viewBox="0 0 24 24" width="${v}" height="${v}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CESTY[n]}"/></svg>`;
// Značka „G“ v barvách podle pravidel Googlu pro tlačítko přihlášení
const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

const kdo = (s: StavUctu) => s.jmeno || s.email;
const pismeno = (s: StavUctu) => (kdo(s).trim()[0] ?? '?').toUpperCase();
const cas = (ms: number) => new Intl.DateTimeFormat(lokal(), { hour: 'numeric', minute: '2-digit' }).format(ms);

// kratce = do řádku pod skóre, jinak do okna účtu
function stavUkladani(s: StavUctu, kratce = false): { ikona: string; text: string } {
  switch (s.sync) {
    case 'uklada': return { ikona: 'uklada', text: kratce ? t('Ukládám…', 'Saving…') : t('Ukládám do účtu…', 'Saving to your account…') };
    case 'offline': return { ikona: 'offline', text: t('Bez připojení, uložím později', 'Offline, will save later') };
    case 'chyba': return { ikona: 'chyba', text: kratce ? t('Nepodařilo se uložit', 'Could not save') : t('Skóre se nepodařilo uložit', 'Could not save your score') };
    default: return { ikona: 'ulozeno', text: kratce ? t('Uloženo v účtu', 'Saved to your account') : t('Skóre je uložené v účtu', 'Score saved to your account') };
  }
}

/* ---------- řádek ---------- */
let oznameni = ''; // krátká zpráva po odhlášení nebo smazání účtu
let oznameniCasovac: ReturnType<typeof setTimeout> | undefined;
const oznam = (z: string) => { oznameni = z; clearTimeout(oznameniCasovac); oznameniCasovac = setTimeout(() => { oznameni = ''; prekresliRadky(); }, 9000); prekresliRadky(); };

function radekHTML(s: StavUctu, tmave: boolean): string {
  if (!s.zapnuto) return '';
  const svetle = tmave ? ' tlacitko--svetly' : '';
  if (s.nacita) return `<div class="hry-ucet"><span class="hry-ucet__ikona">${ik('osoba', 22)}</span><span class="hry-ucet__text"><b>${t('Účet', 'Account')}</b><small>${ik('uklada', 14)} ${t('Načítám…', 'Loading…')}</small></span></div>`;
  if (!s.prihlasen) {
    const pod = s.chyba ? `<span class="hry-ucet__chyba">${esc(s.chyba)}</span>` : oznameni ? esc(oznameni) : t('Přihlas se a skóre budeš mít na mobilu i počítači.', 'Sign in and your score follows you to every device.');
    return `<div class="hry-ucet hry-ucet--odhlaseny"><span class="hry-ucet__ikona">${ik('osoba', 22)}</span><span class="hry-ucet__text"><b>${t('Hraj za sebe', 'Play as yourself')}</b><small>${pod}</small></span><button type="button" class="tlacitko tlacitko--male${svetle}" data-ucet="prihlasit">${t('Přihlásit se', 'Sign in')}</button></div>`;
  }
  if (s.sync === 'rozhodnout' && s.rozhodnout) {
    const { zarizeni, ucet } = s.rozhodnout;
    const body = (n: number) => `${cislo(n)} ${sklonuj(n, 'bod', 'body', 'bodů', 'point', 'points')}`;
    const pod = zarizeni
      ? t(`Tady máš ${body(zarizeni)}, v účtu ${body(ucet)}. Když je nepřidáš, nahradí je skóre z účtu.`, `You have ${body(zarizeni)} here and ${body(ucet)} in your account. If you don't add them, the account score replaces them.`)
      : t('Tady máš výsledky her, které v účtu nejsou. Když je nepřidáš, nahradí je skóre z účtu.', `You have game results here that are not in your account. If you don't add them, the account score replaces them.`);
    return `<div class="hry-ucet hry-ucet--otazka"><span class="hry-ucet__avatar" aria-hidden="true">${esc(pismeno(s))}</span><span class="hry-ucet__text"><b>${t('Přidat skóre z tohoto zařízení k účtu?', 'Add the score from this device to your account?')}</b><small>${pod}</small></span><span class="hry-ucet__tl"><button type="button" class="tlacitko tlacitko--male tlacitko--oranzovy" data-ucet="pridat">${t('Přidat k účtu', 'Add to account')}</button><button type="button" class="tlacitko tlacitko--male${svetle}" data-ucet="zahodit">${t('Nepřidávat', "Don't add")}</button></span></div>`;
  }
  const u = oznameni ? { ikona: 'ulozeno', text: esc(oznameni) } : stavUkladani(s, true);
  // S jménem z Googlu „Hraješ jako Adam“, jinak e-mail (dlouhý se zkrátí třemi tečkami)
  const krestni = s.jmeno.split(/\s+/)[0];
  const titul = krestni ? `${t('Hraješ jako', 'Playing as')} ${esc(krestni)}` : `<span class="hry-ucet__email">${esc(s.email)}</span>`;
  return `<div class="hry-ucet"><span class="hry-ucet__avatar" aria-hidden="true">${esc(pismeno(s))}</span><span class="hry-ucet__text"><b title="${esc(s.email)}">${titul}</b><small class="hry-ucet__stav hry-ucet__stav--${s.sync}">${ik(u.ikona, 14)} ${u.text}</small></span><button type="button" class="tlacitko tlacitko--male${svetle}" data-ucet="ucet">${t('Účet', 'Account')}</button></div>`;
}

const radky = new Map<HTMLElement, boolean>(); // prvek → tmavé pozadí
function prekresliRadky() {
  const s = stavUctu();
  for (const [el, tmave] of radky) {
    if (!el.isConnected) { radky.delete(el); continue; }
    el.innerHTML = radekHTML(s, tmave);
    el.hidden = !el.innerHTML;
  }
}

/** Vykreslí řádek s účtem do prvku. tmave = řádek je na tmavém panelu (karta profilu). */
export function vlozUcet(el: HTMLElement, { tmave = false } = {}) {
  if (!stavUctu().zapnuto) { el.hidden = true; return; }
  radky.set(el, tmave);
  el.classList.add('hry-ucet-misto');
  if (tmave) el.classList.add('hry-ucet-misto--tmave');
  if (!el.dataset.ucetPripojeno) {
    el.dataset.ucetPripojeno = '1';
    el.addEventListener('click', async (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-ucet]');
      if (!b) return;
      e.stopPropagation();
      const a = b.dataset.ucet;
      if (a === 'prihlasit') otevriOkno('vyber');
      else if (a === 'ucet') otevriOkno('ucet');
      else if (a === 'pridat' || a === 'zahodit') { b.disabled = true; await rozhodni(a === 'pridat'); }
    });
  }
  prekresliRadky();
}

naZmenuUctu((s) => {
  prekresliRadky();
  if (!okno?.open || pracuje) return;
  if (s.prihlasen && (pohled === 'vyber' || pohled === 'kod')) okno.close(); // přihlášení se povedlo
  else if (!s.prihlasen && !s.nacita && pohled !== 'vyber' && pohled !== 'kod') okno.close(); // přihlášení mezitím vypršelo
  else if (pohled === 'ucet') vykresliOkno();
});

/* ---------- okno ---------- */
type Pohled = 'vyber' | 'kod' | 'ucet' | 'smazat' | 'neulozeno' | 'zebricek';
let okno: HTMLDialogElement | null = null;
let pohled: Pohled = 'vyber';
let email = '';
let odeslano = 0;
let odpocet: ReturnType<typeof setInterval> | undefined;
let pracuje = false; // běží akce z okna: okno se mezitím nepřekresluje
const CEKANI = 60; // Supabase pustí další kód na stejný e-mail nejdřív po minutě

function pripravOkno() {
  if (okno) return okno;
  okno = document.createElement('dialog');
  okno.className = 'hry-ucet-okno';
  okno.setAttribute('aria-labelledby', 'hry-ucet-titul');
  document.body.appendChild(okno);
  okno.addEventListener('keydown', (e) => e.stopPropagation()); // Escape zavře jen tohle okno, ne okno hry pod ním
  okno.addEventListener('click', (e) => {
    if (e.target === okno) { okno!.close(); return; } // klik mimo obsah
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-akce]');
    if (b) akce(b.dataset.akce!, b);
  });
  okno.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    if (f.dataset.form === 'email') odesliEmail(f);
    else if (f.dataset.form === 'kod') odesliKod(f);
    else if (f.dataset.form === 'zebricek') odesliPrezdivku(f);
  });
  okno.addEventListener('close', () => clearInterval(odpocet));
  return okno;
}

function otevriOkno(p: Pohled) {
  const o = pripravOkno();
  pohled = p;
  vykresliOkno();
  if (!o.open) o.showModal();
  if (p === 'kod') o.querySelector<HTMLInputElement>('#hry-ucet-kod')?.focus();
}

/** Okno přihlášení (třeba z výzvy u žebříčku). */
export const otevriPrihlaseni = () => otevriOkno('vyber');
/** Okno s přezdívkou do žebříčku; nepřihlášenému nejdřív přihlášení. */
export const otevriZebricek = () => otevriOkno(stavUctu().prihlasen ? 'zebricek' : 'vyber');

/** Prohlížeč uvnitř aplikace (Instagram, Facebook, TikTok…). Google v něm přihlášení nepovolí (chyba 403 disallowed_useragent),
 *  proto se tam jeho tlačítko neukazuje a zůstane přihlášení kódem z e-mailu, které funguje všude. */
const vAplikaci = () => /Instagram|FBAN|FBAV|FB_IAB|Barcelona|musical_ly|TikTok|Bytedance|Snapchat|LinkedInApp|; wv\)/i.test(navigator.userAgent);

const zavrit = () => `<button type="button" class="hry-ucet-okno__roh" data-akce="zavrit" aria-label="${t('Zavřít', 'Close')}">${ik('zavrit', 20)}</button>`;
const chybaHTML = '<p class="hry-ucet-okno__chyba" role="alert" data-chyba></p>';

function vykresliOkno() {
  if (!okno) return;
  const s = stavUctu();
  clearInterval(odpocet);
  let h = '';
  if (pohled === 'vyber') {
    h = `${zavrit()}
      <h2 id="hry-ucet-titul">${t('Přihlášení do her', 'Sign in to the games')}</h2>
      <p>${t('Skóre, rekordy a denní výzvy se uloží k účtu, takže na mobilu i počítači hraješ za sebe. Heslo není potřeba.', 'Your score, records and daily challenges are saved to your account, so you play as yourself on your phone and computer. No password needed.')}</p>
      ${vAplikaci() ? '' : `<button type="button" class="hry-ucet-google" data-akce="google">${GOOGLE}<span>${t('Pokračovat přes Google', 'Continue with Google')}</span></button>
      <div class="hry-ucet-okno__nebo"><span>${t('nebo e-mailem', 'or by email')}</span></div>`}
      <form data-form="email" novalidate>
        <label for="hry-ucet-email">${t('E-mail', 'Email')}</label>
        <input id="hry-ucet-email" type="email" name="email" autocomplete="email" inputmode="email" required spellcheck="false" placeholder="${t('jmeno@seznam.cz', 'name@example.com')}" value="${esc(email)}" />
        <button type="submit" class="tlacitko tlacitko--plny tlacitko--plna-sirka">${ik('mail', 19)} ${t('Poslat kód', 'Send code')}</button>
        ${chybaHTML}
      </form>
      <p class="drobne">${t('Pošleme ti e-mail s kódem a odkazem pro přihlášení. Účet slouží jen k ukládání skóre, víc v', 'We will email you a sign-in code and link. The account is only used to save your score, more under')} <a href="${odkaz('/metodika/#soukromi')}">${t('soukromí', 'privacy')}</a>.</p>`;
  } else if (pohled === 'kod') {
    h = `<button type="button" class="hry-ucet-okno__roh hry-ucet-okno__roh--zpet" data-akce="zpet" aria-label="${t('Zpět', 'Back')}">${ik('zpet', 20)}</button>
      <h2 id="hry-ucet-titul">${t('Zadej kód z e-mailu', 'Enter the code from the email')}</h2>
      <p>${t('Poslali jsme ho na', 'We sent it to')} <b>${esc(email)}</b>. ${t('Místo kódu můžeš kliknout i na odkaz v e-mailu. Když nic nepřišlo, podívej se i do spamu.', 'Instead of the code you can also click the link in the email. If nothing arrived, check your spam folder too.')}</p>
      <form data-form="kod" novalidate>
        <label for="hry-ucet-kod">${t('Kód', 'Code')}</label>
        <input id="hry-ucet-kod" class="hry-ucet-kod" name="kod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required placeholder="123456" />
        <button type="submit" class="tlacitko tlacitko--plny tlacitko--plna-sirka">${t('Přihlásit se', 'Sign in')}</button>
        ${chybaHTML}
      </form>
      <div class="hry-ucet-okno__rada"><button type="button" class="hry-ucet-odkaz" data-akce="znovu" data-znovu></button><button type="button" class="hry-ucet-odkaz" data-akce="zpet">${t('Jiný e-mail', 'Different email')}</button></div>`;
  } else if (pohled === 'ucet') {
    const u = stavUkladani(s);
    const kdy = s.sync === 'ulozeno' && s.ulozeno ? ` (${cas(s.ulozeno)})` : '';
    h = `${zavrit()}
      <div class="hry-ucet-okno__hlava"><span class="hry-ucet__avatar hry-ucet__avatar--velky" aria-hidden="true">${esc(pismeno(s))}</span><div><h2 id="hry-ucet-titul">${esc(s.jmeno || t('Tvůj účet', 'Your account'))}</h2><p class="drobne">${esc(s.email)}</p></div></div>
      <ul class="hry-ucet-okno__fakta">
        <li>${s.pres === 'google' ? GOOGLE.replace(/width="20" height="20"/, 'width="18" height="18"') : ik('mail')} ${s.pres === 'google' ? t('Přihlášení přes Google', 'Signed in with Google') : t('Přihlášení e-mailem', 'Signed in by email')}</li>
        <li class="hry-ucet__stav--${s.sync}">${ik(u.ikona)} ${u.text}${kdy}</li>
        <li>${ik('pohar')} <span>${s.vZebricku ? `${t('V žebříčku jako', 'On the leaderboard as')} <b>${esc(s.prezdivka)}</b>` : t('Nejsi v žebříčku hráčů', 'Not on the player leaderboard')}</span> <button type="button" class="hry-ucet-odkaz hry-ucet-okno__vpravo" data-akce="zebricek">${s.vZebricku ? t('Změnit', 'Change') : t('Přidat se', 'Join')}</button></li>
      </ul>
      <p>${t('K účtu se ukládá celkové skóre, rekordy, objevené státy a razítka, síň slávy a výsledky denních her. Na jiném zařízení se stačí přihlásit stejně.', 'Your account stores your total score, records, discovered countries and stamps, hall of fame and daily game results. On another device just sign in the same way.')}</p>
      ${s.sync === 'offline' || s.sync === 'chyba' ? `<button type="button" class="tlacitko tlacitko--plna-sirka" data-akce="zkusit">${ik('uklada')} ${t('Zkusit uložit znovu', 'Try saving again')}</button>` : ''}
      <button type="button" class="tlacitko tlacitko--plna-sirka" data-akce="odhlasit">${ik('odhlasit')} ${t('Odhlásit se', 'Sign out')}</button>
      <p class="drobne">${t('Po odhlášení zmizí skóre účtu z tohoto zařízení. V účtu zůstane.', 'After signing out, the account score disappears from this device. It stays in your account.')}</p>
      ${chybaHTML}
      <button type="button" class="hry-ucet-odkaz hry-ucet-odkaz--cervene" data-akce="smazat">${t('Smazat účet', 'Delete account')}</button>`;
  } else if (pohled === 'smazat') {
    h = `${zavrit()}
      <h2 id="hry-ucet-titul">${t('Smazat účet?', 'Delete account?')}</h2>
      <p>${t('Smaže se účet', 'This deletes the account')} <b>${esc(s.email)}</b> ${t('i skóre uložené u něj. Na tomhle zařízení skóre zůstane, dokud ho nesmažeš. Vrátit to nejde.', 'and the score saved with it. The score stays on this device until you delete it. It cannot be undone.')}</p>
      <div class="hry-ucet-okno__dva"><button type="button" class="tlacitko" data-akce="ucet">${t('Nechat', 'Keep')}</button><button type="button" class="tlacitko hry-ucet-cervene" data-akce="smazatAno">${t('Smazat účet', 'Delete account')}</button></div>
      ${chybaHTML}`;
  } else if (pohled === 'zebricek') {
    h = `<button type="button" class="hry-ucet-okno__roh hry-ucet-okno__roh--zpet" data-akce="ucet" aria-label="${t('Zpět', 'Back')}">${ik('zpet', 20)}</button>
      <h2 id="hry-ucet-titul">${t('Žebříček hráčů', 'Player leaderboard')}</h2>
      <p>${t('V žebříčku ostatní uvidí jen tvou přezdívku, úroveň a body. E-mail ani jméno z účtu ne.', 'Others on the leaderboard see only your nickname, level and points. Never your email or account name.')}</p>
      ${s.vZebricku && s.skryty ? `<p class="hry-ucet-okno__chyba">${t('Správce tě ze žebříčku skryl. Jestli jde o omyl, napiš na data.cesky@gmail.com.', 'The admin has hidden you from the leaderboard. If this is a mistake, write to data.cesky@gmail.com.')}</p>` : ''}
      <form data-form="zebricek" novalidate>
        <label for="hry-ucet-prezdivka">${t('Přezdívka', 'Nickname')}</label>
        <input id="hry-ucet-prezdivka" type="text" name="prezdivka" maxlength="20" autocomplete="nickname" spellcheck="false" required placeholder="${t('třeba Vlajkař42', 'e.g. FlagFan42')}" value="${esc(s.prezdivka)}" />
        <p class="drobne">${t('3 až 20 znaků: písmena, číslice, mezera, tečka, pomlčka nebo podtržítko. Nevhodné přezdívky mažu.', '3 to 20 characters: letters, digits, spaces, dots, hyphens or underscores. Inappropriate nicknames get removed.')}</p>
        <button type="submit" class="tlacitko tlacitko--plny tlacitko--plna-sirka">${ik('pohar', 19)} ${s.vZebricku ? t('Uložit přezdívku', 'Save nickname') : t('Přidat se do žebříčku', 'Join the leaderboard')}</button>
        ${chybaHTML}
      </form>
      ${s.vZebricku ? `<button type="button" class="hry-ucet-odkaz hry-ucet-odkaz--cervene" data-akce="zebricekVen">${t('Odebrat mě ze žebříčku', 'Remove me from the leaderboard')}</button>` : ''}
      <p class="drobne">${pravidlaZebricku()}</p>`;
  } else if (pohled === 'neulozeno') {
    h = `${zavrit()}
      <h2 id="hry-ucet-titul">${t('Skóre ještě není v účtu', 'Your score is not in your account yet')}</h2>
      <p>${t('Poslední výsledky se nepodařilo uložit, nejspíš jsi bez připojení. Když se teď odhlásíš, přijdeš o ně.', 'Your latest results could not be saved, you are probably offline. If you sign out now, you will lose them.')}</p>
      <div class="hry-ucet-okno__dva"><button type="button" class="tlacitko tlacitko--plny" data-akce="zkusitOdhlasit">${t('Zkusit znovu', 'Try again')}</button><button type="button" class="tlacitko" data-akce="odhlasitITak">${t('Odhlásit i tak', 'Sign out anyway')}</button></div>
      ${chybaHTML}`;
  }
  okno.innerHTML = `<div class="hry-ucet-okno__obsah">${h}</div>`;
  if (pohled === 'kod') { aktualizujZnovu(); odpocet = setInterval(aktualizujZnovu, 1000); }
}

function aktualizujZnovu() {
  const b = okno?.querySelector<HTMLButtonElement>('[data-znovu]');
  if (!b) return;
  const zbyva = Math.ceil(CEKANI - (Date.now() - odeslano) / 1000);
  b.disabled = zbyva > 0;
  b.textContent = zbyva > 0 ? t(`Poslat znovu za ${zbyva} s`, `Resend in ${zbyva} s`) : t('Poslat kód znovu', 'Resend code');
}

const ukazChybu = (text: string) => { const el = okno?.querySelector<HTMLElement>('[data-chyba]'); if (el) el.textContent = text; };

/** Spustí akci s tlačítkem v režimu „pracuji“ (vypnuté, jiný text) a chybu ukáže v okně. */
async function pracuj(b: HTMLButtonElement | null, text: string, f: () => Promise<unknown>) {
  const puvodni = b?.innerHTML ?? '';
  okno?.querySelectorAll<HTMLButtonElement>('button').forEach((x) => (x.disabled = true));
  if (b) b.textContent = text;
  ukazChybu('');
  pracuje = true;
  try { await f(); }
  catch (e) { ukazChybu(e instanceof Error && e.message ? e.message : t('Něco se nepovedlo, zkus to prosím znovu.', 'Something went wrong, please try again.')); }
  finally {
    pracuje = false;
    if (b?.isConnected) b.innerHTML = puvodni;
    okno?.querySelectorAll<HTMLButtonElement>('button').forEach((x) => (x.disabled = false));
    aktualizujZnovu();
  }
}

async function odesliEmail(f: HTMLFormElement) {
  const pole = f.querySelector<HTMLInputElement>('input[name=email]')!;
  const hodnota = pole.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(hodnota)) { ukazChybu(t('Tohle nevypadá jako platný e-mail.', 'That does not look like a valid email address.')); pole.focus(); return; }
  await pracuj(f.querySelector('button[type=submit]'), t('Posílám…', 'Sending…'), async () => {
    await posliKod(hodnota);
    email = hodnota;
    odeslano = Date.now();
    otevriOkno('kod');
  });
}

async function odesliKod(f: HTMLFormElement) {
  const pole = f.querySelector<HTMLInputElement>('input[name=kod]')!;
  const kod = pole.value.replace(/\D/g, '');
  if (kod.length < 6) { ukazChybu(t('Kód má aspoň 6 číslic.', 'The code has at least 6 digits.')); pole.focus(); return; }
  await pracuj(f.querySelector('button[type=submit]'), t('Přihlašuji…', 'Signing in…'), () => overKod(email, kod));
}

async function odesliPrezdivku(f: HTMLFormElement) {
  const pole = f.querySelector<HTMLInputElement>('input[name=prezdivka]')!;
  await pracuj(f.querySelector('button[type=submit]'), t('Ukládám…', 'Saving…'), async () => {
    await nastavZebricek(pole.value, true);
    okno?.close();
    oznam(t('Hotovo, jsi v žebříčku.', "Done, you're on the leaderboard."));
  });
}

async function akce(a: string, b: HTMLButtonElement) {
  if (a === 'zavrit') okno?.close();
  else if (a === 'zebricek') otevriOkno('zebricek');
  else if (a === 'zebricekVen') {
    await pracuj(b, t('Odebírám…', 'Removing…'), async () => {
      await nastavZebricek('', false);
      okno?.close();
      oznam(t('Ze žebříčku jsi odebraný. Přezdívka zůstává, kdyby ses chtěl(a) vrátit.', 'You were removed from the leaderboard. Your nickname is kept in case you come back.'));
    });
  }
  else if (a === 'zpet') otevriOkno('vyber');
  else if (a === 'ucet') otevriOkno('ucet');
  else if (a === 'smazat') otevriOkno('smazat');
  else if (a === 'google') await pracuj(b, t('Otevírám Google…', 'Opening Google…'), prihlasGoogle);
  else if (a === 'znovu') {
    await pracuj(b, t('Posílám…', 'Sending…'), async () => { await posliKod(email); odeslano = Date.now(); });
  } else if (a === 'zkusit') await pracuj(b, t('Ukládám…', 'Saving…'), synchronizuj);
  else if (a === 'odhlasit' || a === 'zkusitOdhlasit' || a === 'odhlasitITak') {
    await pracuj(b, t('Odhlašuji…', 'Signing out…'), async () => {
      const v = await odhlas(a === 'odhlasitITak');
      if (v === 'neulozeno') { otevriOkno('neulozeno'); return; }
      okno?.close();
      oznam(t('Odhlášeno. Skóre zůstává ve tvém účtu.', 'Signed out. Your score stays in your account.'));
    });
  } else if (a === 'smazatAno') {
    await pracuj(b, t('Mažu…', 'Deleting…'), async () => {
      await smazUcet().catch(() => { throw new Error(t('Účet se nepodařilo smazat. Zkus to prosím znovu.', 'The account could not be deleted. Please try again.')); });
      okno?.close();
      oznam(t('Účet je smazaný i se skóre na serveru.', 'Account deleted, including the score on the server.'));
    });
  }
}
