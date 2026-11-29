// Sídla a barvy značek největších firem: sdílí je mapa sídel (FirmyNaMape) a 3D scéna s budovami (Zebricek3D).
// Nová firma v grafu potřebuje řádek tady (název přesně jako v grafu: město, zeměpisná délka, šířka, barva značky)
// a logo v public/loga/ (název bez diakritiky, třeba skoda-auto.png).
export const SIDLA: Record<string, [string, number, number, string]> = {
  'EP Group': ['Praha', 14.4194, 50.0907, '#2A2462'],
  'Škoda Auto': ['Mladá Boleslav', 14.9135, 50.4196, '#0E3A2F'],
  'ČEZ': ['Praha', 14.4554, 50.0489, '#F24F00'],
  'Agrofert': ['Praha', 14.4916, 50.0331, '#5A9A23'],
  'Hyundai': ['Nošovice', 18.4294, 49.6617, '#002C5F'],
  'Foxconn CZ': ['Pardubice', 15.7920, 50.0360, '#0053A5'],
  'Orlen Unipetrol': ['Praha', 14.4440, 50.0440, '#E31E24'],
  'Čepro': ['Praha', 14.4492, 50.1037, '#0F7A4A'],
  'Kaufland': ['Praha', 14.3575, 50.0816, '#E10915'],
  'Moravia Steel': ['Třinec', 18.6635, 49.6727, '#9E0D1E'],
};
