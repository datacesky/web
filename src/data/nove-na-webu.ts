// Co nového přibylo na webu. Úvodní stránka to ukazuje v kapitolách příběhu s glóbusem
// (kapitola: svet, zebricky, evropa nebo cesko). Náhledy v public/nahledy/ jsou snímky přímo z těch stránek (720 × 440 px).
export type Novinka = { kapitola: 'svet' | 'zebricky' | 'evropa' | 'cesko'; href: string; obr: string; titul: string; text: string };

export const noveNaWebu: Novinka[] = [
  { kapitola: 'cesko', href: '/hry/spojky/', obr: '/nahledy/spojky.webp', titul: 'Nová hra: Spojky', text: '16 slov, 4 skupiny. Najdi, co je spojuje.' },
  { kapitola: 'cesko', href: '/hry/kde-a-kdy/', obr: '/nahledy/kdeakdy.webp', titul: 'Nová hra: Kde a kdy?', text: 'Stará fotka z Česka: hádej místo na mapě a rok.' },
  { kapitola: 'svet', href: '/hry/petiboj/', obr: '/nahledy/top5.webp', titul: 'Nová hra: Pětiboj', text: 'Pět disciplín denně, razítka do Datového pasu.' },
  { kapitola: 'svet', href: '/hry/', obr: '/nahledy/hra.webp', titul: 'Hry: Vlajky světa', text: 'Kostka, kartičky a nově slepá mapa.' },
  { kapitola: 'svet', href: '/svet/#v=konflikty', obr: '/nahledy/konflikty.webp', titul: 'Konflikty ve světě', text: 'Kdo s kým bojuje a od kdy, na glóbusu.' },
  { kapitola: 'svet', href: '/svet/#capi', obr: '/nahledy/capi.webp', titul: 'Cesta čápů do Afriky', text: 'Devět čápů z Česka se satelitní vysílačkou.' },
  { kapitola: 'cesko', href: '/mapa/kraje/#v=vlaky', obr: '/nahledy/vlaky.webp', titul: 'Vlaky za 24 hodin', text: 'Každá tečka je jeden vlak podle jízdního řádu.' },
];
