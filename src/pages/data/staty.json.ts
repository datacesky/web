// Všechny státy pro hledání na /zebricky/staty-podle-*/: [kód, kód vlajky, název, obyvatel, km²].
import { staty } from '../../lib/staty';

export const GET = () => {
  const area = new Map(staty('area').map((s) => [s.a3, s.v]));
  return new Response(JSON.stringify(staty('pop').map((s) => [s.a3, s.a2, s.n, s.v, area.get(s.a3)])), { headers: { 'Content-Type': 'application/json' } });
};
