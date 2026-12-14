// „Česko právě teď“ na úvodní stránce: odhad počtu obyvatel a dnešních narozených a zemřelých.
// Není to živé počítadlo ČSÚ, ale přepočet z jeho posledních čísel: stav k datu (stav, k) a průměrné
// denní tempo za období (obdobi). Na webu je proto vždy označené jako odhad i se zdrojem.
// Po nové rychlé informaci ČSÚ „Pohyb obyvatelstva“ (vychází čtvrtletně) stačí přepsat čísla níž.
export const CESKO_TED = {
  stav: 10_903_655, // počet obyvatel (předběžně)
  k: '2026-06-30', // ke konci tohoto dne
  obdobi: { dni: 181, narozeni: 36_466, zemreli: 57_564, migrace: 8_914 }, // 1. pololetí 2026
  zdroj: 'ČSÚ, Pohyb obyvatelstva – 1. pololetí 2026',
  zdrojEn: 'Czech Statistical Office, population change in H1 2026',
  url: 'https://csu.gov.cz/rychle-informace/pohyb-obyvatelstva-1-pololeti-2026',
};
