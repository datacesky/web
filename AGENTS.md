## Vzhled webu

**Před každou vizuální změnou si přečti [DESIGN.md](DESIGN.md).** Pro koho web je a co musí platit vždy: [PRODUCT.md](PRODUCT.md).
Tokeny (písmo, velikosti, mezery, zaoblení, stín) jsou nahoře v `src/styles/global.css`. Před pushem spusť `bash skripty/kontrola-designu.sh`: čísla nesmí růst.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
