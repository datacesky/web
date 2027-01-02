// Sporné hranice na mapě světa z src/data/svet.json. Jak a proč se kreslí: src/lib/sporne-hranice.ts
import { feature } from 'topojson-client';
import { geoCentroid, geoDistance } from 'd3-geo';
import svet from '../data/svet.json';

export type Sporna = { s: [string, string]; f: any; c: [number, number]; r: number };

export const SPORNE: Sporna[] = (feature(svet.topo as any, (svet.topo as any).objects.sporne) as any).features.map((f: any) => {
  const c = geoCentroid(f) as [number, number];
  return { s: f.properties.s, f, c, r: Math.max(...f.geometry.coordinates.flat().map((b: [number, number]) => geoDistance(c, b))) };
});
