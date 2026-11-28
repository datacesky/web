import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://datacesky.cz',
  // /grafy/, /hra/ a /hry/top-5-dne/ jen přesměrovávají (na Žebříčky, na Hry a na Pětiboj), do mapy webu nepatří
  integrations: [sitemap({ filter: (stranka) => !stranka.endsWith('/grafy/') && !stranka.endsWith('/hra/') && !stranka.endsWith('/top-5-dne/') && !stranka.includes('/ladeni/') })],
  // 3D model (three.js) se načítá zvlášť a jen na Mapě Česka, velikost je v pořádku
  vite: { build: { chunkSizeWarningLimit: 800 } },
});
