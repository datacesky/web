# Portréty v žebříčku Nejbohatší Češi

3D žebříček ukazuje nad každou věží z mincí kruhový portrét. Když portrét chybí, ukáže se monogram (iniciály). Fotky se na web nestahují automaticky, dodáváš je ty.

## Kam soubor dát

- Složka `public/portrety/` (vytvoř ji, pokud neexistuje).
- Název souboru je česká položka z grafu bez diakritiky, malými písmeny: `strnad.webp`, `kellnerovi.webp`, `kretinsky.webp`, `komarek.webp`, `tykac.webp`, `vitek.webp`, `babis.webp`, `drda.webp`, `zavoral.webp`, `tesar.webp`.
- Formát `.webp`, `.jpg` nebo `.png`, ideálně čtverec aspoň 400 × 400 px s obličejem uprostřed. Ve scéně se fotka zobrazí černobíle, barevně jen u vybraného člověka.

## Autor a licence (povinné)

Do `public/portrety/zdroje.json` zapiš ke každé fotce autora a licenci. Web je vypíše pod grafem (u licencí CC BY a CC BY-SA je uvedení autora podmínkou):

```json
{
  "strnad": "Jan Novák, CC BY-SA 4.0, Wikimedia Commons",
  "kretinsky": "Tisková fotografie EPH"
}
```

## Odkud fotky brát

- Wikimedia Commons: fotky s licencí CC BY, CC BY-SA nebo public domain (licence je u každé fotky na stránce souboru).
- Tiskové sekce firem (press kit), pokud jejich podmínky dovolují použití v médiích.
- Ne: fotky z Forbesu, zpravodajských webů nebo fotobank bez licence. Autorská práva fotografa platí i u veřejně známých lidí.

Po přidání fotek stačí web znovu sestavit a nahrát jako obvykle.
