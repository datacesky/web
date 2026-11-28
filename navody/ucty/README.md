# Účty a žebříček ve hrách (Supabase)

Na stránce Hry se hráč může přihlásit **přes Google**, nebo **e-mailem** (přijde mu kód a odkaz, heslo není potřeba).
Jeho skóre se pak ukládá k účtu, takže ho má na mobilu i počítači: body, úroveň, rekordy, objevené státy a razítka,
síň slávy deskové hry, výsledky denní výzvy a Pětiboje. Přihlášený hráč se může s přezdívkou přidat do **žebříčku hráčů**.

Přihlášení a databázi obstarává **Supabase** (zdarma). Web dál běží na GitHub Pages, žádný vlastní server není potřeba.
Dokud v `src/data/web.ts` není vyplněné `ucet`, tlačítko Přihlásit se ani žebříček se nikde neukážou a hry ukládají skóre
jen do prohlížeče jako dřív. Nic se nerozbije.

Soubory:
- `databaze.sql`: tabulka se skóre, žebříček a pravidla, kdo smí co (spouští se v Supabase, i opakovaně),
- `email-prihlaseni.html`: vzhled e-mailu s kódem,
- kód na webu: `src/lib/ucet.ts` (přihlášení, ukládání, žebříček) a `src/lib/ucet-panel.ts` (řádek s účtem a okno),
  žebříček na stránce `src/pages/hry/index.astro`.

## Nastavení (jednou, asi 45 minut)

Podrobný návod klik po kliku je v dokumentu, který k tomu vznikl. Ve zkratce:

1. **Supabase:** na https://supabase.com/dashboard → New project, region **Central EU (Frankfurt)**.
   V okně **Connect** si opiš **Project URL** a **Publishable key** (`sb_publishable_…`).
2. **Databáze:** SQL Editor → New query → vlož celé `databaze.sql` → Run (varování o „destructive operation“ potvrď).
3. **Adresy:** Authentication → URL Configuration → Site URL `https://datacesky.cz`,
   Redirect URLs `https://datacesky.cz/**` a `http://localhost:4321/**`.
4. **E-maily:** v účtu data.cesky@gmail.com zapni dvoufázové ověření a na https://myaccount.google.com/apppasswords
   vytvoř heslo aplikace. V Supabase Authentication → Emails → SMTP Settings → Enable Custom SMTP:
   sender `data.cesky@gmail.com`, name `data.cesky`, host `smtp.gmail.com`, port `465`, username `data.cesky@gmail.com`,
   password = heslo aplikace bez mezer. Pak Authentication → Rate Limits → e-maily na 100 za hodinu.
   Teprve s vlastním SMTP jdou upravit šablony: v Emails → Templates u **Confirm signup** i **Magic link** dej předmět
   `Kód pro přihlášení do her na data.cesky` a tělo z `email-prihlaseni.html`.
   V Sign In / Providers → Email nastav Email OTP Length `6` a Email OTP Expiration `900`.
5. **Google:** v Supabase Authentication → Sign In / Providers → Google zkopíruj Callback URL. Na https://console.cloud.google.com
   nový projekt → Google Auth Platform → Get started (External). V Branding domovská stránka, odkaz na soukromí
   (`https://datacesky.cz/metodika/#soukromi`) a autorizované domény `datacesky.cz` a `xxxx.supabase.co`, **bez loga**.
   Clients → Create client → Web application, JavaScript origins `https://datacesky.cz` a `http://localhost:4321`,
   redirect URI = Callback URL. Audience → Publish app. Client ID a secret vlož v Supabase u Google a zapni ho.
6. **Klíče do webu** (`src/data/web.ts`):
   ```ts
   ucet: { url: 'https://xxxx.supabase.co', klic: 'sb_publishable_…' },
   ```
   Oba údaje jsou veřejné. Nikdy sem nedávej secret key (`sb_secret_…`) ani `service_role`.
7. `npm run dev`, vyzkoušet na http://localhost:4321/hry/, pak commit a push.

## Jak to funguje

- Bez přihlášení se nic nemění: skóre je jen v prohlížeči a knihovna pro přihlášení se ani nestahuje.
- Po přihlášení se skóre uloží k účtu po každé hře a stáhne se, když se stránka otevře nebo se na ni vrátíš.
- **Nový účet** dostane skóre, které už bylo na zařízení. Když má skóre zařízení i účet, web se zeptá, jestli ho přidat.
- **Dvě zařízení nebo hraní bez internetu:** přičte se jen to, co na zařízení přibylo, nic se nezdvojí ani neztratí.
- **Odhlášení** smaže skóre účtu z tohoto zařízení (v účtu zůstane). **Smazat účet** smaže i data na serveru.

## Žebříček

- Dobrovolný: hráč si zvolí přezdívku (3–20 znaků, písmena i s diakritikou, číslice, mezera, `.`, `-`, `_`, jedinečná).
  Ostatní vidí jen přezdívku, úroveň a body. Na stránce Hry je prvních 10, tlačítkem 50, a vždy i vlastní řádek.
- Body v žebříčku = celkové skóre, ale režimy, které jdou hrát pořád dokola, mají **denní limit**: z bleskovky
  60, ze slepé mapy 60, z deskové hry 40 a ze studovny 30 bodů za den. Denní hry (Pětiboj, Kde a kdy?, denní výzva)
  se počítají celé. Celkové skóre a úroveň hráče rostou dál bez omezení, limit platí jen pro žebříček.
  Limity jsou v `LIMITY` v `src/lib/hry.ts` (text pro hráče se z nich bere sám). Nový režim hratelný dokola dostane
  limit tak, že ho přidáš do `LIMITY` a v `zapis()` mu dáš `limit: 'klic'`.
- Server navíc hlídá, že za den (pražského času) může v žebříčku přibýt nejvýš **500** bodů celkem. Hra počítá body
  v prohlížeči, strop brání „dopsání“ bodů. Mění se v `databaze.sql` (`v_limit`), pak SQL spustit znovu.
- **Správa** (Supabase → Table Editor → `herni_profily`): skrýt podvodníka = `skryty` na `true`; nevhodná přezdívka =
  přepsat `prezdivka`, nebo ji smazat a `v_zebricku` dát na `false`. Smazání uživatele (Authentication → Users) ho odstraní
  i ze žebříčku. Přehled s e-maily (vidíš jen ty v dashboardu):
  ```sql
  select h.prezdivka, h.body, h.skryty, u.email
    from public.herni_profily h join auth.users u on u.id = h.user_id
   where h.v_zebricku order by h.body desc limit 50;
  ```

## Na co myslet

- **Bezplatný projekt se uspí**, když týden skoro nikdo nehraje. Supabase předem pošle e-mail; probudí se v dashboardu,
  data nezmizí. Web mezitím funguje dál, jen se skóre neukládá k účtu a žebříček se nenačte.
- Nová hra se k účtu přidá sama, když body zapisuje přes `zapis()` z `src/lib/hry.ts`. Když si ukládá ještě vlastní
  výsledky (jako denní výzva nebo Pětiboj), přidej jejich klíč do balíku v `src/lib/ucet.ts` a po uložení zavolej `oznamZmenu()`.
