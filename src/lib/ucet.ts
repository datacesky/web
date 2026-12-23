// Účet pro hry: přihlášení přes Google, nebo e-mailem (kód nebo odkaz v e-mailu, žádné heslo). Skóre se pak ukládá
// k účtu, takže je stejné na mobilu i počítači. Běží na Supabase, nastavení je v navody/ucty/README.md.
// Dokud v src/data/web.ts není vyplněné ucet, nic z toho se nenačítá a hry ukládají jen do prohlížeče.
//
// K účtu se ukládá „balík“: profil (hry_profil), výsledky denních výzev, rekordy slepé mapy, odehrané dny Pětiboje
// a odehrané sady hry Kde a kdy?.
// Zařízení si pamatuje „základ“, tedy poslední stav, na kterém se se serverem shodlo, i s číslem verze:
//  - změnilo se jen zařízení → uloží se na server,
//  - změnil se jen server (hrálo se jinde) → stáhne se,
//  - změnilo se obojí → k serveru se přičte, co na zařízení přibylo od základu (sloucit). Nic se nezdvojí ani neztratí.
// Knihovna pro přihlášení (@supabase/auth-js) se stahuje, až když je někdo přihlášený nebo se přihlašuje.
//
// Žebříček: přihlášený hráč si může zvolit přezdívku a ukázat se v žebříčku všech hráčů (nastavZebricek).
// Žebříček čte kdokoli (nactiZebricek). Body do něj počítá server z profil.zebricek v balíku (skóre, kde režimy
// hratelné dokola mají denní limit, viz LIMITY v src/lib/hry.ts), a navíc hlídá celkový denní přírůstek.

import type { GoTrueClient as Klient, Session } from '@supabase/auth-js';
import { web } from '../data/web';
import { nactiProfil, prazdnyProfil, doplnZebricek, type Profil, type HracSiny } from './hry';
import { K_VYSLEDKY, K_ROZEHRANA } from './vyzva';
import { K_DNY as K_LETENKY, K_ROZEHRANA as K_LETENKY_ROZEHRANA } from './letenky-stav';
import { t } from './jazyk';

const ADRESA = web.ucet.url.trim().replace(/\/+$/, '');
const KLIC = web.ucet.klic.trim();
export const ucetZapnuty = () => !!(ADRESA && KLIC);

const K_SESE = 'dc-ucet'; // přihlášení, spravuje ho knihovna
const K_ZAKLAD = 'dc-ucet-zaklad';
const K_PROFIL = 'hry_profil';
const K_MAPY = 'hra_vlajky_mapaRekordy'; // rekordy slepé mapy (ulozeni.set('mapaRekordy') ve hře Vlajky světa)
const K_TOP5 = 'hra_top5_dny'; // odehrané dny Pětiboje (src/lib/top5.ts, K_DNY; uvnitř se hra dál jmenuje top5)
const K_TOP5_ROZEHRANA = 'hra_top5_rozehrana';
const K_KDEAKDY = 'hra_kdeakdy_dny'; // odehrané sady hry Kde a kdy? (src/lib/kdeakdy.ts, K_DNY)
const K_KDEAKDY_ROZEHRANA = 'hra_kdeakdy_rozehrana';
const K_SPOJKY = 'hra_spojky_vysledky'; // dohrané hádanky Spojek (src/lib/spojky.ts, K_VYSL; klíč = číslo hádanky)
const K_SPOJKY_ROZEHRANE = 'hra_spojky_rozehrane';

type Mapy = Record<string, { p: number; t: number }>;
export type Balik = { profil: Profil; vyzvy: Record<string, unknown>; mapy: Mapy; top5: Record<string, unknown>; kdeakdy: Record<string, unknown>; spojky: Record<string, unknown>; letenky: Record<string, unknown> };
type Zaklad = { uid: string; verze: number; data: Balik; ceka?: { id: string; verze: number; data: Balik } };
type NaServeru = { verze: number; data: Balik; zmeny: string[]; prezdivka: string; vZebricku: boolean; skryty: boolean };
export type RadekZebricku = { poradi: number; prezdivka: string; body: number; ja: boolean; celkem: number };

export type StavUctu = {
  zapnuto: boolean;
  nacita: boolean; // zjišťuje se, jestli je někdo přihlášený
  prihlasen: boolean;
  email: string;
  jmeno: string;
  pres: 'google' | 'email' | '';
  sync: 'nic' | 'uklada' | 'ulozeno' | 'offline' | 'chyba' | 'rozhodnout';
  ulozeno: number; // kdy naposledy sedělo zařízení se serverem
  rozhodnout: { zarizeni: number; ucet: number } | null; // body na zařízení a v účtu, když je potřeba se zeptat
  chyba: string; // chyba z návratu po přihlášení (třeba starý odkaz z e-mailu)
  prezdivka: string; // přezdívka v žebříčku
  vZebricku: boolean; // hráč se chce ukazovat v žebříčku
  skryty: boolean; // správce ho ze žebříčku skryl
};

/* ---------- stav a posluchači ---------- */
const stav: StavUctu = { zapnuto: ucetZapnuty(), nacita: false, prihlasen: false, email: '', jmeno: '', pres: '', sync: 'nic', ulozeno: 0, rozhodnout: null, chyba: '', prezdivka: '', vZebricku: false, skryty: false };
const posluchaci = new Set<(s: StavUctu) => void>();
export const stavUctu = (): Readonly<StavUctu> => stav;
export function naZmenuUctu(f: (s: StavUctu) => void) { posluchaci.add(f); return () => { posluchaci.delete(f); }; }
function zmen(z: Partial<StavUctu>) {
  Object.assign(stav, z);
  posluchaci.forEach((f) => { try { f(stav); } catch {} });
}

/* ---------- místní data ---------- */
const cti = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const pis = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const objekt = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, any>) : {});

function upravProfil(x: unknown): Profil {
  const p = { ...prazdnyProfil(), ...objekt(x) } as Profil;
  p.den = { ...prazdnyProfil().den, ...objekt(p.den) };
  p.hry = objekt(p.hry); p.objev = objekt(p.objev); p.sin = objekt(p.sin);
  return doplnZebricek(p);
}
const upravBalik = (x: unknown): Balik => { const b = objekt(x); return { profil: upravProfil(b.profil), vyzvy: objekt(b.vyzvy), mapy: objekt(b.mapy) as Mapy, top5: objekt(b.top5), kdeakdy: objekt(b.kdeakdy), spojky: objekt(b.spojky), letenky: objekt(b.letenky) }; };
const prazdny = () => upravBalik({});
const mistni = (): Balik => upravBalik({ profil: nactiProfil(), vyzvy: cti(K_VYSLEDKY, {}), mapy: cti(K_MAPY, {}), top5: cti(K_TOP5, {}), kdeakdy: cti(K_KDEAKDY, {}), spojky: cti(K_SPOJKY, {}), letenky: cti(K_LETENKY, {}) });

function zapisMistni(b: Balik) {
  pis(K_PROFIL, b.profil);
  pis('hra_vlajky_rekord', null); // starý rekord bleskovky už je v profilu
  pis(K_VYSLEDKY, b.vyzvy);
  pis(K_MAPY, b.mapy);
  pis(K_TOP5, b.top5);
  pis(K_KDEAKDY, b.kdeakdy);
  pis(K_SPOJKY, b.spojky);
  pis(K_LETENKY, b.letenky);
  dispatchEvent(new Event('dc-skore-nacteno')); // stránky si podle toho překreslí skóre
}

const jePrazdny = (b: Balik) =>
  !b.profil.skore && !b.profil.her && !b.profil.odpovedi && !Object.keys(b.profil.sin).length &&
  !Object.values(b.profil.objev).some((a) => a?.length) && !Object.keys(b.vyzvy).length && !Object.keys(b.mapy).length && !Object.keys(b.top5).length && !Object.keys(b.kdeakdy).length && !Object.keys(b.spojky).length && !Object.keys(b.letenky).length;

// Porovnání bez ohledu na pořadí klíčů a pořadí kódů v seznamech (objevené státy)
const otisk = (x: unknown) =>
  JSON.stringify(x, (_k, v) => {
    if (Array.isArray(v)) return v.every((a) => typeof a === 'string') ? [...v].sort() : v;
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]));
    return v;
  });
const stejne = (a: unknown, b: unknown) => otisk(a) === otisk(b);

const nactiZaklad = () => cti<Zaklad | null>(K_ZAKLAD, null);
const ulozZaklad = (z: Zaklad | null) => pis(K_ZAKLAD, z);

/* ---------- slučování ---------- */
// Profily z doby, kdy si profil ještě nepamatoval, které klíče jsou rekordy (p.rek)
const ZNAME_REKORDY: Record<string, string[]> = { vlajky: ['rekord', 'vyzva'] };

/** Tříbodové sloučení jedné hodnoty: c = server, l = zařízení, b = základ. Změnilo-li se jen jedno, platí to. */
function tri<T>(c: T, l: T, b: T, lepsi: (c: T, l: T) => T): T {
  if (stejne(l, b)) return c;
  if (stejne(c, b)) return l;
  return lepsi(c, l);
}
const plus = (c = 0, l = 0, b = 0) => Math.max(0, c + l - b); // počítadla: k serveru přičti přírůstek zařízení
const vic = (c?: number, l?: number) => (c == null ? l : l == null ? c : Math.max(c, l));
const klice = (...o: (object | undefined)[]) => [...new Set(o.flatMap((x) => Object.keys(x ?? {})))];

function sloucProfil(c: Profil, l: Profil, b: Profil): Profil {
  const r = upravProfil({});
  r.skore = plus(c.skore, l.skore, b.skore);
  r.her = plus(c.her, l.her, b.her);
  r.spravne = plus(c.spravne, l.spravne, b.spravne);
  r.odpovedi = plus(c.odpovedi, l.odpovedi, b.odpovedi);
  // Body do žebříčku jako počítadlo (základ z doby před limity je nemá, pak platí jeho skóre)
  const zb = (p: Profil) => (typeof p.zebricek === 'number' ? p.zebricek : p.skore);
  r.zebricek = plus(zb(c), zb(l), zb(b));
  // Čerpání denních limitů: platí poslední den a k serveru se přičte, co dnes přibylo na zařízení
  const den = [c.zebDen?.den ?? '', l.zebDen?.den ?? ''].sort().pop() ?? '';
  const dk = (p: Profil) => (p.zebDen?.den === den ? objekt(p.zebDen.k) : {});
  const k: Record<string, number> = {};
  for (const x of klice(dk(c), dk(l), dk(b))) k[x] = plus(dk(c)[x], dk(l)[x], dk(b)[x]);
  r.zebDen = { den, k };

  const rek: Record<string, string[]> = {};
  for (const h of klice(c.rek, l.rek)) rek[h] = [...new Set([...(c.rek?.[h] ?? []), ...(l.rek?.[h] ?? [])])];
  if (Object.keys(rek).length) r.rek = rek;
  const jeRekord = (h: string, k: string) => !!(rek[h]?.includes(k) || b.rek?.[h]?.includes(k) || ZNAME_REKORDY[h]?.includes(k));

  for (const h of klice(c.hry, l.hry, b.hry)) {
    const C = c.hry[h] ?? {}, L = l.hry[h] ?? {}, B = b.hry[h] ?? {}, out: Record<string, number> = {};
    for (const k of klice(C, L, B)) {
      const v = jeRekord(h, k) ? tri(C[k], L[k], B[k], vic) : k in C || k in L ? plus(C[k], L[k], B[k]) : undefined;
      if (v != null) out[k] = v;
    }
    if (Object.keys(out).length) r.hry[h] = out;
  }

  for (const h of klice(c.objev, l.objev, b.objev)) {
    const C = new Set(c.objev[h] ?? []), L = new Set(l.objev[h] ?? []), B = new Set(b.objev[h] ?? []);
    L.forEach((x) => { if (!B.has(x)) C.add(x); });
    B.forEach((x) => { if (!L.has(x)) C.delete(x); });
    if (C.size) r.objev[h] = [...C];
  }

  const nic: HracSiny = { jmeno: '', hry: 0, vyhry: 0, body: 0, spravne: 0, tahu: 0, posledni: '' };
  for (const k of klice(c.sin, l.sin, b.sin)) {
    const C = c.sin[k], L = l.sin[k], B = b.sin[k];
    const s: HracSiny = { ...nic, ...(C ?? L) };
    for (const f of ['hry', 'vyhry', 'body', 'spravne', 'tahu'] as const) s[f] = plus((C ?? nic)[f], (L ?? nic)[f], (B ?? nic)[f]);
    s.jmeno = L && L.jmeno !== B?.jmeno ? L.jmeno : C?.jmeno ?? L?.jmeno ?? '';
    s.posledni = [(C ?? nic).posledni, (L ?? nic).posledni].sort().pop() ?? '';
    if (s.hry > 0) r.sin[k] = s;
  }

  r.den = tri(c.den, l.den, b.den, (C, L) => {
    const v = L.posledni > C.posledni || (L.posledni === C.posledni && L.serie > C.serie) ? L : C;
    return { ...v, nejdelsi: Math.max(C.nejdelsi, L.nejdelsi) };
  });
  return r;
}

/** Sloučí stav serveru (c) se stavem zařízení (l), když se od společného základu (b) změnily oba. */
export function sloucit(c: Balik, l: Balik, b: Balik): Balik {
  const vyzvy: Record<string, unknown> = {};
  // Denní výzva se hraje jednou: když ji stejný den dohrálo i jiné zařízení, platí výsledek z účtu
  for (const d of klice(c.vyzvy, l.vyzvy, b.vyzvy)) { const v = tri(c.vyzvy[d], l.vyzvy[d], b.vyzvy[d], (C, L) => C ?? L); if (v != null) vyzvy[d] = v; }
  const top5: Record<string, unknown> = {}; // Pětiboj se taky hraje jednou denně, platí stejné pravidlo
  for (const d of klice(c.top5, l.top5, b.top5)) { const v = tri(c.top5[d], l.top5[d], b.top5[d], (C, L) => C ?? L); if (v != null) top5[d] = v; }
  const kdeakdy: Record<string, unknown> = {}; // sada Kde a kdy? se taky hraje jednou, platí stejné pravidlo
  for (const d of klice(c.kdeakdy, l.kdeakdy, b.kdeakdy)) { const v = tri(c.kdeakdy[d], l.kdeakdy[d], b.kdeakdy[d], (C, L) => C ?? L); if (v != null) kdeakdy[d] = v; }
  const spojky: Record<string, unknown> = {}; // hádanka Spojek se taky hraje jednou, platí stejné pravidlo
  for (const d of klice(c.spojky, l.spojky, b.spojky)) { const v = tri(c.spojky[d], l.spojky[d], b.spojky[d], (C, L) => C ?? L); if (v != null) spojky[d] = v; }
  const letenky: Record<string, unknown> = {}; // Letem světem se taky hraje jednou denně, platí stejné pravidlo
  for (const d of klice(c.letenky, l.letenky, b.letenky)) { const v = tri(c.letenky[d], l.letenky[d], b.letenky[d], (C, L) => C ?? L); if (v != null) letenky[d] = v; }
  const mapy: Mapy = {};
  const lepsi = (C?: Mapy[string], L?: Mapy[string]) => (!C ? L : !L ? C : L.p > C.p || (L.p === C.p && L.t < C.t) ? L : C);
  for (const k of klice(c.mapy, l.mapy, b.mapy)) { const v = tri(c.mapy[k], l.mapy[k], b.mapy[k], lepsi); if (v) mapy[k] = v; }
  return { profil: sloucProfil(c.profil, l.profil, b.profil), vyzvy, mapy, top5, kdeakdy, spojky, letenky };
}

/* ---------- přihlášení ---------- */
let klient: Klient | null = null;
let nacitani: Promise<Klient> | null = null;
let uid = '';
let token = '';

function auth(): Promise<Klient> {
  return (nacitani ??= import('@supabase/auth-js').then(({ AuthClient }) => {
    klient = new AuthClient({
      url: `${ADRESA}/auth/v1`,
      headers: { apikey: KLIC },
      storageKey: K_SESE,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'implicit', // odkaz z e-mailu pak funguje, i když se otevře v jiném prohlížeči
    });
    // Knihovna radí v posluchači nic dalšího nevolat, proto až po setTimeout
    klient.onAuthStateChange((_u: string, sese: Session | null) => { setTimeout(() => prijmiSesi(sese), 0); });
    return klient;
  }));
}

function prijmiSesi(sese: Session | null) {
  token = sese?.access_token ?? '';
  if (!sese) {
    uid = '';
    zmen({ nacita: false, prihlasen: false, email: '', jmeno: '', pres: '', sync: 'nic', rozhodnout: null, prezdivka: '', vZebricku: false, skryty: false });
    return;
  }
  const u = sese.user, m = u.user_metadata ?? {};
  const novy = u.id !== uid;
  uid = u.id;
  zmen({ nacita: false, prihlasen: true, chyba: '', email: u.email ?? '', jmeno: String(m.full_name || m.name || '').trim(), pres: u.app_metadata?.provider === 'google' ? 'google' : 'email' });
  if (novy) synchronizuj();
}

const navrat = () => location.origin + location.pathname;

function prelozChybu(e: any): string {
  const kod = String(e?.code ?? ''), zprava = String(e?.message ?? ''), status = Number(e?.status ?? 0);
  const sekundy = zprava.match(/after (\d+) seconds?/)?.[1];
  if (sekundy) return t(`Další kód jde poslat za ${sekundy} s.`, `You can request another code in ${sekundy} s.`);
  if (status === 429 || kod.includes('rate_limit')) return t('Kódů odešlo moc najednou. Zkus to prosím za pár minut.', 'Too many codes were sent. Please try again in a few minutes.');
  if (kod === 'otp_expired' || /expired|invalid.*token|token.*invalid/i.test(zprava)) return t('Kód neplatí nebo už vypršel. Nech si poslat nový.', 'The code is invalid or has expired. Request a new one.');
  if (kod === 'email_address_invalid' || kod === 'validation_failed' || /email.*(invalid|format)/i.test(zprava)) return t('Tohle nevypadá jako platný e-mail.', 'That does not look like a valid email address.');
  if (kod === 'email_address_not_authorized') return t('Na tuhle adresu teď e-mail poslat neumíme.', 'We cannot send email to this address right now.');
  if (kod === 'signup_disabled' || kod === 'otp_disabled') return t('Přihlášení e-mailem je teď vypnuté.', 'Email sign-in is turned off right now.');
  if (e?.name === 'AuthRetryableFetchError' || e instanceof TypeError) return t('Nepodařilo se spojit se serverem. Jsi online?', 'Could not reach the server. Are you online?');
  return t('Něco se nepovedlo, zkus to prosím znovu.', 'Something went wrong, please try again.');
}

export async function prihlasGoogle() {
  zmen({ chyba: '' });
  const k = await auth();
  const { error } = await k.signInWithOAuth({ provider: 'google', options: { redirectTo: navrat(), queryParams: { prompt: 'select_account' } } });
  if (error) throw new Error(prelozChybu(error));
  // Prohlížeč teď odchází na Google a vrátí se sem s přihlášením v adrese
}

export async function posliKod(email: string) {
  zmen({ chyba: '' });
  const k = await auth();
  const { error } = await k.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: navrat(), shouldCreateUser: true } });
  if (error) throw new Error(prelozChybu(error));
}

export async function overKod(email: string, kod: string) {
  const k = await auth();
  const { error } = await k.verifyOtp({ email: email.trim(), token: kod.replace(/\D/g, ''), type: 'email' });
  if (error) throw new Error(prelozChybu(error));
  // Přihlášený hráč dorazí přes onAuthStateChange
}

/* ---------- server ---------- */
class Odhlasen extends Error {}
class BezSite extends Error {}
class ChybaApi extends Error { constructor(public status: number, public kod: string, zprava: string) { super(zprava); } }

const hlavicky = (tok: string) => ({ apikey: KLIC, Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json', Accept: 'application/json' });

async function api(cesta: string, telo?: unknown) {
  const k = await auth();
  const { data } = await k.getSession(); // vrátí platné přihlášení, prošlé si samo obnoví
  const tok = data.session?.access_token;
  if (!tok) throw new Odhlasen();
  let r: Response;
  try {
    r = await fetch(`${ADRESA}/rest/v1/${cesta}`, { method: telo === undefined ? 'GET' : 'POST', headers: hlavicky(tok), body: telo === undefined ? undefined : JSON.stringify(telo), cache: 'no-store' });
  } catch { throw new BezSite(); }
  if (r.status === 401) throw new Odhlasen();
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    let j: any = {}; try { j = JSON.parse(text); } catch {}
    throw new ChybaApi(r.status, String(j.code ?? ''), String(j.message ?? text));
  }
  const s = await r.text();
  return s ? JSON.parse(s) : null;
}

async function stahni(): Promise<NaServeru> {
  const r = await api('herni_profily?select=data,verze,zmeny,prezdivka,v_zebricku,skryty');
  const x = Array.isArray(r) ? r[0] : null;
  const s: NaServeru = x
    ? { verze: Number(x.verze), data: upravBalik(x.data), zmeny: Array.isArray(x.zmeny) ? x.zmeny : [], prezdivka: x.prezdivka ?? '', vZebricku: !!x.v_zebricku, skryty: !!x.skryty }
    : { verze: 0, data: prazdny(), zmeny: [], prezdivka: '', vZebricku: false, skryty: false };
  if (s.prezdivka !== stav.prezdivka || s.vZebricku !== stav.vZebricku || s.skryty !== stav.skryty) zmen({ prezdivka: s.prezdivka, vZebricku: s.vZebricku, skryty: s.skryty });
  return s;
}

const noveId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** Uloží balík na server. z = základ, ze kterého se vychází (jeho verzi musí server mít). */
async function uloz(b: Balik, z: Zaklad): Promise<'ok' | 'konflikt'> {
  const id = noveId();
  // Značka „čeká“: kdyby odpověď nedorazila, příště se podle seznamu změn na serveru pozná, jestli uložení prošlo
  ulozZaklad({ uid: z.uid, verze: z.verze, data: z.data, ceka: { id, verze: z.verze + 1, data: b } });
  const v = await api('rpc/ulozit_herni_profil', { p_data: b, p_verze: z.verze, p_zmena: id });
  if (v == null) { ulozZaklad({ uid: z.uid, verze: z.verze, data: z.data }); return 'konflikt'; }
  ulozZaklad({ uid: z.uid, verze: Number(v), data: b });
  return 'ok';
}

/* ---------- synchronizace ---------- */
let volba: 'pridat' | 'zahodit' | null = null; // odpověď hráče na otázku, co se skóre, které bylo na zařízení před přihlášením
let posledniStazeni = 0;

async function krok(): Promise<'ok' | 'konflikt' | 'ceka'> {
  const s = await stahni();
  posledniStazeni = Date.now();
  const l = mistni(); // až po stažení, ať mezi čtením a zápisem nic neproběhne
  let z = nactiZaklad();
  const cizi = !!z && z.uid !== uid; // na zařízení je skóre jiného účtu
  if (z && !cizi && z.ceka) {
    z = s.zmeny.includes(z.ceka.id) ? { uid, verze: z.ceka.verze, data: z.ceka.data } : { uid, verze: z.verze, data: z.data };
    ulozZaklad(z);
  }

  if (!z || cizi) {
    // Účet se na tomhle zařízení synchronizuje poprvé
    const zServeru: Zaklad = { uid, verze: s.verze, data: s.data };
    if (cizi) { zapisMistni(s.data); ulozZaklad(zServeru); return 'ok'; }
    if (s.verze === 0 && !jePrazdny(l)) return uloz(l, zServeru); // účet je nový: dostane skóre ze zařízení
    if (s.verze === 0) { ulozZaklad(zServeru); return 'ok'; }
    if (jePrazdny(l) || volba === 'zahodit') { zapisMistni(s.data); ulozZaklad(zServeru); return 'ok'; }
    if (volba === 'pridat') { const v = sloucit(s.data, l, prazdny()); ulozZaklad(zServeru); zapisMistni(v); return uloz(v, zServeru); }
    zmen({ sync: 'rozhodnout', rozhodnout: { zarizeni: l.profil.skore, ucet: s.data.profil.skore } });
    return 'ceka';
  }

  const zmeneno = !stejne(l, z.data);
  if (s.verze === z.verze) return zmeneno ? uloz(l, z) : 'ok';
  // Mezitím ukládalo jiné zařízení: základem je teď stav serveru a přičte se jen to, co přibylo tady
  const zServeru: Zaklad = { uid, verze: s.verze, data: s.data };
  ulozZaklad(zServeru);
  const vysledek = zmeneno ? sloucit(s.data, l, z.data) : s.data;
  if (!stejne(vysledek, l)) zapisMistni(vysledek);
  return zmeneno ? uloz(vysledek, zServeru) : 'ok';
}

async function jednou() {
  if (!stav.prihlasen || !uid) return;
  if (stav.sync !== 'rozhodnout' || volba) zmen({ sync: 'uklada' });
  try {
    let v: string = 'konflikt';
    for (let pokus = 0; pokus < 4 && v === 'konflikt'; pokus++) v = await krok();
    if (v === 'ok') { volba = null; zmen({ sync: 'ulozeno', ulozeno: Date.now(), rozhodnout: null }); }
    else if (v === 'konflikt') zmen({ sync: 'chyba' });
  } catch (e) {
    if (e instanceof Odhlasen) { await klient?.signOut({ scope: 'local' }).catch(() => {}); return; }
    zmen({ sync: e instanceof BezSite || !navigator.onLine ? 'offline' : 'chyba' });
    if (!(e instanceof BezSite)) console.warn('[účet]', e);
  }
}

let bezi: Promise<void> | null = null;
let znovu = false;
const sZamkem = (f: () => Promise<void>): Promise<void> => {
  const zamky = (navigator as any).locks;
  return zamky?.request ? zamky.request('dc-ucet-sync', f) : f();
};

/** Srovná skóre na zařízení a v účtu. Volá se po přihlášení, po každé změně skóre a při návratu na stránku. */
export function synchronizuj(): Promise<void> {
  if (!stav.prihlasen || !uid) return Promise.resolve();
  if (bezi) { znovu = true; return bezi; }
  bezi = (async () => { do { znovu = false; await sZamkem(jednou); } while (znovu); })().finally(() => { bezi = null; });
  return bezi;
}

/** Odpověď na otázku, co se skóre, které bylo na zařízení před přihlášením: přidat k účtu, nebo nahradit účtem. */
export function rozhodni(pridat: boolean) {
  volba = pridat ? 'pridat' : 'zahodit';
  zmen({ rozhodnout: null, sync: 'uklada' });
  return synchronizuj();
}

let casovac: ReturnType<typeof setTimeout> | undefined;
function naplanuj() {
  if (!stav.prihlasen) return;
  clearTimeout(casovac);
  casovac = setTimeout(synchronizuj, 1500);
}

// Při zavírání stránky se ještě zkusí poslat neuložené skóre (keepalive dojde i po zavření)
function odesliHned() {
  if (!stav.prihlasen || !token || bezi || stav.sync === 'rozhodnout') return;
  const z = nactiZaklad();
  if (!z || z.uid !== uid || z.ceka) return;
  const l = mistni();
  if (stejne(l, z.data)) return;
  const id = noveId(), telo = JSON.stringify({ p_data: l, p_verze: z.verze, p_zmena: id });
  if (telo.length > 60000) return;
  clearTimeout(casovac);
  ulozZaklad({ ...z, ceka: { id, verze: z.verze + 1, data: l } });
  fetch(`${ADRESA}/rest/v1/rpc/ulozit_herni_profil`, { method: 'POST', keepalive: true, headers: hlavicky(token), body: telo })
    .then(async (r) => {
      if (!r.ok) return;
      const v = JSON.parse((await r.text()) || 'null');
      ulozZaklad(v == null ? { uid: z.uid, verze: z.verze, data: z.data } : { uid: z.uid, verze: Number(v), data: l });
    })
    .catch(() => {});
}

/* ---------- spuštění, odhlášení, smazání ---------- */
let spusteno = false;

/** Zapne účet na stránce (rozcestník her a hry). Bez přihlášení nic nestahuje. */
export function spustUcet() {
  if (!stav.zapnuto || spusteno) return;
  spusteno = true;
  addEventListener('dc-skore', naplanuj);
  addEventListener('online', () => { synchronizuj(); });
  addEventListener('pagehide', odesliHned);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') odesliHned();
    else if (stav.prihlasen && Date.now() - posledniStazeni > 30000) synchronizuj();
  });

  const hash = location.hash;
  const zPrihlaseni = /(^#|&)(access_token|error_description)=/.test(hash);
  let ulozene = false;
  try { ulozene = !!localStorage.getItem(K_SESE); } catch {}
  if (!zPrihlaseni && !ulozene) return;

  zmen({ nacita: true });
  auth()
    .then(async (k) => {
      const { data } = await k.getSession();
      if (zPrihlaseni) {
        history.replaceState(history.state, '', location.pathname + location.search);
        const p = new URLSearchParams(hash.slice(1));
        if (!data.session && p.get('error_description')) {
          zmen({ chyba: p.get('error_code') === 'otp_expired'
            ? t('Odkaz z e-mailu už neplatí. Nech si poslat nový kód.', 'The link from the email has expired. Request a new code.')
            : t('Přihlášení se nedokončilo. Zkus to prosím znovu.', 'Sign-in was not completed. Please try again.') });
        }
      }
      if (!data.session) zmen({ nacita: false });
    })
    .catch(() => zmen({ nacita: false }));
}

/** Odhlásí. Skóre účtu z tohoto zařízení zmizí (zůstává v účtu), takže tu další hráč začíná od nuly.
 *  Když se poslední výsledky nepodařilo uložit, vrátí 'neulozeno' a odhlásí až s iTak = true. */
export async function odhlas(iTak = false): Promise<'ok' | 'neulozeno'> {
  const z = nactiZaklad();
  const patri = !!z && z.uid === uid; // skóre na zařízení patří tomuhle účtu
  if (patri && !iTak) {
    await synchronizuj();
    const z2 = nactiZaklad();
    if (!z2 || z2.ceka || !stejne(mistni(), z2.data)) return 'neulozeno';
  }
  clearTimeout(casovac);
  ulozZaklad(null);
  if (patri) {
    [K_PROFIL, 'hra_vlajky_rekord', K_VYSLEDKY, K_ROZEHRANA, K_MAPY, K_TOP5, K_TOP5_ROZEHRANA, K_KDEAKDY, K_KDEAKDY_ROZEHRANA, K_SPOJKY, K_SPOJKY_ROZEHRANE, K_LETENKY, K_LETENKY_ROZEHRANA].forEach((k) => pis(k, null));
    dispatchEvent(new Event('dc-skore-nacteno'));
  }
  volba = null;
  await (await auth()).signOut({ scope: 'local' }).catch(() => {});
  prijmiSesi(null);
  return 'ok';
}

/** Smaže účet i skóre uložené na serveru. Skóre na tomhle zařízení zůstane jako skóre bez účtu. */
export async function smazUcet() {
  await api('rpc/smazat_ucet', {});
  clearTimeout(casovac);
  ulozZaklad(null);
  volba = null;
  await (await auth()).signOut({ scope: 'local' }).catch(() => {});
  prijmiSesi(null);
}

/* ---------- žebříček ---------- */
const RE_PREZDIVKA = /^[0-9A-Za-zÀ-ž._-]+( [0-9A-Za-zÀ-ž._-]+)*$/;
export const upravPrezdivku = (p: string) => p.normalize('NFC').trim().replace(/\s+/g, ' ');
/** Prázdný text = přezdívka je v pořádku, jinak důvod. Stejná pravidla hlídá i databáze. */
export function chybaPrezdivky(p: string): string {
  if (p.length < 3) return t('Přezdívka musí mít aspoň 3 znaky.', 'The nickname needs at least 3 characters.');
  if (p.length > 20) return t('Přezdívka může mít nejvýš 20 znaků.', 'The nickname can have at most 20 characters.');
  if (!RE_PREZDIVKA.test(p)) return t('Použij jen písmena, číslice, mezeru, tečku, pomlčku nebo podtržítko.', 'Use only letters, digits, spaces, dots, hyphens or underscores.');
  return '';
}

/** Přidá hráče do žebříčku pod přezdívkou, změní ji, nebo ho ze žebříčku odebere (zobrazit = false; přezdívka zůstane). */
export async function nastavZebricek(prezdivka: string, zobrazit: boolean) {
  if (!stav.prihlasen) throw new Error(t('Nejdřív se přihlas.', 'Sign in first.'));
  const p = zobrazit ? upravPrezdivku(prezdivka) : stav.prezdivka;
  if (zobrazit) { const ch = chybaPrezdivky(p); if (ch) throw new Error(ch); }
  await synchronizuj(); // ať je skóre na serveru dřív, než se hráč v žebříčku ukáže
  try {
    await api('rpc/nastavit_zebricek', { p_prezdivka: p || null, p_zobrazit: zobrazit });
  } catch (e) {
    if (e instanceof ChybaApi && e.kod === '23505') throw new Error(t('Tuhle přezdívku už někdo má. Zkus jinou.', 'That nickname is taken. Try another one.'));
    if (e instanceof ChybaApi && e.kod === '23514') throw new Error(chybaPrezdivky(p) || t('Tahle přezdívka nejde použít.', 'That nickname cannot be used.'));
    if (e instanceof BezSite) throw new Error(t('Nepodařilo se spojit se serverem. Jsi online?', 'Could not reach the server. Are you online?'));
    if (e instanceof Odhlasen) throw new Error(t('Přihlášení vypršelo, přihlas se prosím znovu.', 'Your sign-in expired, please sign in again.'));
    throw new Error(t('Něco se nepovedlo, zkus to prosím znovu.', 'Something went wrong, please try again.'));
  }
  zmen({ prezdivka: p, vZebricku: zobrazit });
}

/** Žebříček: nejlepších `pocet` hráčů a přihlášený hráč, i když je níž. Číst ho smí kdokoli. */
export async function nactiZebricek(pocet = 50): Promise<RadekZebricku[]> {
  if (!ucetZapnuty()) return [];
  const h: Record<string, string> = { apikey: KLIC, 'Content-Type': 'application/json', Accept: 'application/json' };
  if (stav.prihlasen && klient) {
    const { data } = await klient.getSession();
    if (data.session) h.Authorization = `Bearer ${data.session.access_token}`; // pak víme, který řádek je „ty“
  } else if (KLIC.startsWith('eyJ')) h.Authorization = `Bearer ${KLIC}`; // starší klíč „anon“
  const r = await fetch(`${ADRESA}/rest/v1/rpc/zebricek`, { method: 'POST', headers: h, body: JSON.stringify({ p_pocet: pocet }), cache: 'no-store' });
  if (!r.ok) throw new Error(`žebříček ${r.status}`);
  const x = await r.json();
  return Array.isArray(x) ? x.map((a) => ({ poradi: Number(a.poradi), prezdivka: String(a.prezdivka), body: Number(a.body), ja: !!a.ja, celkem: Number(a.celkem) })) : [];
}
