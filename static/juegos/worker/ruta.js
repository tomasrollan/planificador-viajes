import { json, foreign } from './comun.js';

// ---- Caminata real: distancia y tiempo a pie por los senderos del parque (rutas de OpenStreetMap, servidor de FOSSGIS) ----
// Solo acepta puntos dentro de la zona de Walt Disney World, redondea el origen y guarda la respuesta 2 minutos.
const ZONA = { la0: 28.32, la1: 28.44, lo0: -81.63, lo1: -81.49 };
const enZona = (la, lo) => la > ZONA.la0 && la < ZONA.la1 && lo > ZONA.lo0 && lo < ZONA.lo1;
export async function rutaApi(req, env, url, ctx) {
  if (req.method !== 'GET') return json({ ok: false, error: 'Método no permitido' }, 405);
  if (foreign(req, url)) return json({ ok: false, error: 'Origen no permitido' }, 403);
  const par = (t) => { const a = String(t || '').split(',').map(Number); return a.length === 2 && a.every(Number.isFinite) ? a : null; };
  const o = par(url.searchParams.get('o'));
  const ds = String(url.searchParams.get('d') || '').split('|').map(par);
  if (!o || !ds.length || ds.length > 45 || ds.some((x) => !x) || !enZona(o[0], o[1]) || ds.some((x) => !enZona(x[0], x[1]))) return json({ ok: false, error: 'Fuera de zona' }, 400);
  const r5 = (v) => (Math.round(v * 2000) / 2000).toFixed(4); // ~50 m
  const pts = [[r5(o[0]), r5(o[1])]].concat(ds.map((x) => [x[0].toFixed(5), x[1].toFixed(5)]));
  const api = (env.RUTA_BASE || 'https://routing.openstreetmap.de/routed-foot') + '/table/v1/foot/' + pts.map((x) => x[1] + ',' + x[0]).join(';') + '?sources=0&annotations=duration,distance';
  const key = new Request('https://ruta.cache/' + encodeURIComponent(api));
  const cache = (typeof caches !== 'undefined' && caches.default) || null;
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  if (env.SALAS_LIMITER) {
    const { success } = await env.SALAS_LIMITER.limit({ key: 'r:' + (req.headers.get('cf-connecting-ip') || 'anon') });
    if (!success) return json({ ok: false, error: 'Demasiados pedidos' }, 429);
  }
  let j = null;
  try {
    const r = await fetch(api, { headers: { 'User-Agent': 'planificador-juegos (planificador-juegos.marktubetest.workers.dev)', Referer: url.origin + '/' } });
    if (r.ok) j = await r.json();
  } catch {}
  if (!j || j.code !== 'Ok' || !j.durations || !j.distances) return json({ ok: false, error: 'Sin ruta' }, 502);
  const res = new Response(JSON.stringify({ ok: true, m: j.distances[0].slice(1).map((v) => (v == null ? null : Math.round(v))), s: j.durations[0].slice(1).map((v) => (v == null ? null : Math.round(v))) }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=120' },
  });
  if (cache) { const put = cache.put(key, res.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
  return res;
}
