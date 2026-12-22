// Příběh v Historickém okénku: 25 zastavení, která si návštěvník může přehrát (tlačítko Přehrát příběh).
// Nadpis je zjištění, pod ním jedna až dvě věty. Texty schválil Adam 22. 12. 2026.
// Obrázky a jejich autoři a licence jsou v historie-obrazky.json, soubory v public/historie/.
export type Zastaveni = {
  rok: number; nadpis: string; text: string;
  obr?: string;
  // místo mimo české země, které má být při zastavení na mapě vidět
  misto?: string;
};
export const PRIBEH: Zastaveni[] = [
  { rok: 623, nadpis: 'Slované si za vládce zvolili kupce', text: 'Franský kupec Sámo je vedl v boji proti Avarům. Jeho říše vydržela asi 35 let a po jeho smrti se rozpadla.', obr: 'udalost-slovane' },
  { rok: 863, nadpis: 'Bratři z Byzance přinesli první slovanské písmo', text: 'Kníže Rostislav požádal císaře o učitele, kterým budou lidé rozumět. Konstantin a Metoděj přivezli hlaholici a mše sloužili slovansky.', obr: 'osoba-cyril-metodej' },
  { rok: 884, nadpis: 'Velká Morava byla největší jen asi deset let', text: 'Svatopluk získal Panonii, Slezsko i území kolem Krakova. Zemřel v roce 894 a kolem roku 906 jeho říše zanikla.', obr: 'vladce-svatopluk' },
  { rok: 935, nadpis: 'Knížete Václava zabili lidé jeho bratra', text: 'Boleslav ho pozval do Staré Boleslavi a tam Václava zavraždili. Z mrtvého knížete se stal patron země, Boleslav pak vládl 37 let.', obr: 'vladce-vaclav-svaty' },
  { rok: 965, nadpis: 'Boleslavova země sahala od Prahy po Krakov', text: 'Cestovatel Ibrahim ibn Jakub tehdy popsal Prahu jako město z kamene a vápna a největší tržiště v okolí. Za Boleslava I. se tu začaly razit první české mince.', obr: 'vladce-boleslav1' },
  { rok: 1085, nadpis: 'První český král dostal korunu jen pro sebe', text: 'Vratislav II. ji získal od císaře Jindřicha IV. za pomoc ve válkách. Na dalšího krále Čechy čekaly 73 let.', obr: 'vladce-vratislav2' },
  { rok: 1212, nadpis: 'Královský titul zůstal Čechám natrvalo', text: 'Přemysl Otakar I. získal Zlatou bulu sicilskou. Fridrich II. v ní uznal za krále každého, koho si v Čechách zvolí.', obr: 'udalost-bula-1212' },
  { rok: 1270, nadpis: 'Český král vládl od Krkonoš až k Jadranu', text: 'Přemysl Otakar II. držel kromě Čech a Moravy i Rakousy, Štýrsko, Korutany a Kraňsko. Říkalo se mu král železný a zlatý.', obr: 'vladce-otakar2' },
  { rok: 1278, nadpis: 'Přemysl padl a Rakousko zůstalo Habsburkům', text: 'O alpské země přišel už v roce 1276, o dva roky později ho na Moravském poli porazil Rudolf Habsburský. Jeho rod pak v Rakousku vládl přes 600 let.', obr: 'udalost-moravske-pole' },
  { rok: 1348, nadpis: 'Praha dostala první univerzitu ve střední Evropě', text: 'Karel IV. ji založil 7. dubna a ve stejném roce začal stavět Nové Město. Z Prahy se za jeho vlády stalo jedno z největších měst ve střední Evropě.', obr: 'udalost-univerzita' },
  { rok: 1355, nadpis: 'Český král se stal římským císařem', text: 'Karla IV. korunovali 5. dubna v Římě, byl prvním českým králem s císařským titulem. Jeho země tehdy sahaly od Slezska skoro až k Norimberku.', obr: 'vladce-karel4' },
  { rok: 1415, nadpis: 'Upálení Jana Husa rozhněvalo českou šlechtu', text: 'Hus na koncilu v Kostnici odmítl odvolat své učení a 6. července ho upálili. K protestu připojilo pečeť 452 šlechticů z Čech a Moravy.', obr: 'osoba-hus', misto: 'Kostnice' },
  { rok: 1420, nadpis: 'Husité ubránili Prahu před křížovou výpravou', text: 'Jan Žižka ji zastavil na Vítkově. Do roku 1431 přišlo pět výprav a žádná husity neporazila.', obr: 'osoba-zizka' },
  { rok: 1458, nadpis: 'Králem se stal šlechtic bez královského původu', text: 'Jiřího z Poděbrad zvolil sněm na Staroměstské radnici. Později navrhl, aby evropští panovníci řešili spory jednáním místo války.', obr: 'vladce-jiri' },
  { rok: 1526, nadpis: 'Smrt mladého krále přivedla na trůn Habsburky', text: 'Dvacetiletý Ludvík Jagellonský se utopil na útěku z bitvy u Moháče. Šlechta zvolila Ferdinanda I. a jeho rod tu s krátkou přestávkou vládl do roku 1918.', obr: 'udalost-mohac', misto: 'Moháč' },
  { rok: 1583, nadpis: 'Císař si místo Vídně vybral Prahu', text: 'Rudolf II. sem přestěhoval dvůr a s ním umělce i vědce. Johannes Kepler tu popsal, jak se planety pohybují kolem Slunce.', obr: 'vladce-rudolf2' },
  { rok: 1620, nadpis: 'O českém povstání rozhodly dvě hodiny na Bílé hoře', text: 'Vojsko stavů prohrálo s císařským 8. listopadu. O rok později popravili 27 vůdců povstání a v roce 1627 zůstala v Čechách povolená jen katolická víra.', obr: 'udalost-bila-hora' },
  { rok: 1742, nadpis: 'Marie Terezie přišla o většinu Slezska', text: 'Získal ho pruský král Fridrich II. i s Kladskem a Hlučínskem. Česká koruna tak ztratila zemi, kterou držela přes 400 let.', obr: 'vladce-marie-terezie' },
  { rok: 1781, nadpis: 'Poddaní se mohli stěhovat bez svolení vrchnosti', text: 'Josef II. zrušil 1. listopadu nevolnictví, takže lidé mohli odejít za prací i učit se řemeslu. Robota ale skončila až v roce 1848.', obr: 'vladce-josef2' },
  { rok: 1918, nadpis: 'Po skoro 400 letech skončila vláda Habsburků', text: '28. října vzniklo Československo a české země se spojily se Slovenskem. V českých zemích tehdy žilo asi 10 milionů lidí.', obr: 'udalost-vznik-csr' },
  { rok: 1938, nadpis: 'O pohraničí rozhodly čtyři velmoci bez Československa', text: 'Německo, Itálie, Británie a Francie podepsaly dohodu v Mnichově. I se zábory Polska a Maďarska přišla republika o 30 % území a třetinu obyvatel.', obr: 'udalost-mnichov' },
  { rok: 1948, nadpis: 'Komunisté převzali moc na 41 let', text: 'Prezident Beneš přijal 25. února demisi ministrů, kteří se postavili proti KSČ. Následovaly politické procesy a další znárodňování.', obr: 'udalost-unor-1948' },
  { rok: 1968, nadpis: 'Pražské jaro ukončily tanky', text: 'V noci na 21. srpna vtrhla do země vojska Varšavské smlouvy. Sovětští vojáci tu zůstali skoro 23 let.', obr: 'udalost-prazske-jaro' },
  { rok: 1989, nadpis: 'Komunistický režim padl během šesti týdnů', text: 'Policie 17. listopadu zbila studenty na Národní třídě a lidé vyšli do ulic. 29. prosince už parlament zvolil prezidentem Václava Havla.', obr: 'udalost-sametova' },
  { rok: 1993, nadpis: 'Československo se pokojně rozdělilo', text: '1. ledna vznikla samostatná Česká republika. Hranice má skoro stejné, jaké měly české země v roce 1920.' },
];
