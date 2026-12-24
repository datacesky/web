// Všechny obce od největší: [název, okres, obyvatel]. Hledání obce na /zebricky/nejvetsi-mesta/.
import type { APIRoute } from 'astro';
import { vsechnyObce } from '../../lib/mesta';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(vsechnyObce().map((o) => [o.n, o.okres, o.ob])), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
