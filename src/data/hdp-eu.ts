// HDP na obyvatele v paritě kupní síly, průměr EU = 100, rok 2025. Eurostat, tabulka tec00114, vydání 17. 12. 2026.
// Eurostat čísla obnovuje v březnu, v červnu a v prosinci.
export const HDP_EU = {
  rok: 2025,
  zdrojUrl: 'https://ec.europa.eu/eurostat/databrowser/view/tec00114/default/table',
  zeme: {
    LUX: 242, IRL: 219, NLD: 131, DNK: 128, AUT: 118, DEU: 117, BEL: 114, SWE: 111, MLT: 108, CYP: 102, FIN: 102, FRA: 96, ITA: 96, ESP: 93,
    CZE: 92, SVN: 91, LTU: 87, PRT: 82, EST: 81, POL: 80, HRV: 79, ROU: 79, HUN: 75, SVK: 75, GRC: 71, BGR: 70, LVA: 70,
  } as Record<string, number>,
};
