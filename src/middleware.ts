// Jazyk stránky podle adresy (/en/… = angličtina). Běží i při sestavení webu, takže formát čísel
// a texty z t() v komponentách vždy odpovídají stránce, která se právě skládá.
import { defineMiddleware } from 'astro:middleware';
import { jazykAdresy, nastavJazyk } from './lib/jazyk';

export const onRequest = defineMiddleware((kontext, dal) => {
  const j = jazykAdresy(kontext.url.pathname);
  nastavJazyk(j);
  kontext.locals.jazyk = j;
  return dal();
});
