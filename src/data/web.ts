// Nastavení pro vyhledávače a měření návštěvnosti. Prázdné hodnoty se na webu neprojeví.
//
// google: kód z Google Search Console (Přidat službu → Předpona adresy URL → ověření značkou HTML,
//   z <meta name="google-site-verification" content="TADY_JE_KÓD"> zkopíruj jen obsah content).
// seznam: kód ze Seznam Webmaster (webmaster.seznam.cz → Přidat web → ověření meta značkou seznam-wmt).
// goatcounter: název tvého účtu na goatcounter.com (zdarma, bez cookies, nepotřebuje cookie lištu),
//   např. 'datacesky' pro https://datacesky.goatcounter.com
// umami: Website ID z Umami Cloud (cloud.umami.is → Websites → Edit → Tracking code, hodnota data-website-id).
//   Měří návštěvnost bez cookies a k tomu události z her, mapy supermarketů, hlasování a přepínače jazyka (src/lib/mereni.ts).
//   ID je veřejné, je vidět ve zdrojovém kódu každé stránky.
// trasy: adresa Cloudflare Workeru, který počítá vzdálenost a čas po silnici přes Mapy.com
//   (návod v navody/trasy/README.md), např. 'https://datacesky-trasy.tvuj-ucet.workers.dev'.
//   Dokud je prázdná, mapa supermarketů ukazuje vzdálenost vzdušnou čarou.
// ucet: přihlášení do her přes Google nebo e-mail, skóre se pak ukládá k účtu (Supabase, návod v navody/ucty/README.md).
//   url = Project URL (https://….supabase.co), klic = Publishable key (sb_publishable_…, případně starší „anon public“).
//   Oba údaje jsou veřejné a patří přímo sem. Dokud jsou prázdné, hry ukládají skóre jen do prohlížeče jako dřív.
export const web = {
  google: '',
  seznam: 'PmaRSsV3LYcJ8C97HNY0DFtFUsD62CVj',
  goatcounter: '',
  umami: 'fc92b933-d96f-4b1f-af03-347bd21ca0f7',
  trasy: 'https://datacesky-trasy.reporting-annicka.workers.dev',
  ucet: { url: 'https://bkmgmwuaneyhjvkciqxb.supabase.co', klic: 'sb_publishable_GNi6TdI4jeNQc8UD-FgQfg_NfHiK7WD' },
};
