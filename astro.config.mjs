import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { posledniZmena } from './skripty/zmeny-stranek.mjs';

// Stránky, které jen přesměrovávají nebo jsou skryté, do mapy webu nepatří
const VYNECHAT = ['/grafy/', '/hra/', '/serie/', '/hry/top-5-dne/'];

export default defineConfig({
  site: 'https://datacesky.cz',
  integrations: [sitemap({
    filter: (stranka) => { const c = new URL(stranka).pathname; return !VYNECHAT.includes(c) && !c.includes('/ladeni/'); },
    // Datum poslední změny obsahu podle gitu. Když ho nejde spolehlivě zjistit, zůstane stránka bez data.
    serialize: (s) => { const lastmod = posledniZmena(new URL(s.url).pathname); return lastmod ? { ...s, lastmod } : s; },
  })],
  // 3D model (three.js) se načítá zvlášť a jen na Mapě Česka, velikost je v pořádku
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
