// Worker del planificador de juegos: sirve la app (assets) y expone POST /api/leer,
// que lee una captura de "Mis planes" con Workers AI (sin claves: va por el binding AI).
// La foto no se guarda en ningún lado: se lee y se descarta.
// También expone /api/sala (plan compartido en vivo entre varios celus), guardado en un Durable Object.
// El código está repartido en worker/: capturas (leer reservas), sala (plan en vivo), avisos (notificaciones), ruta (caminata).
import { leerApi, parseReservas } from './worker/capturas.js';
import { Sala, salaApi } from './worker/sala.js';
import { Avisos, pushApi } from './worker/avisos.js';
import { rutaApi } from './worker/ruta.js';
import { pronApi, pronTodos } from './worker/pronostico.js';

export { Sala, Avisos, parseReservas };
export { sacarPronostico } from './worker/pronostico.js';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/manifest') {
      // Manifest con el código del plan compartido: en iPhone la app del ícono guarda aparte del navegador,
      // así que el ícono tiene que abrir ya con el código para unirse solo.
      // El código llega por la dirección o, en iPhone, por la cookie que deja la app al unirse (el manifest se pide con cookies).
      const ck = /iPhone|iPad|iPod/.test(req.headers.get('user-agent') || '') ? ((req.headers.get('cookie') || '').match(/(?:^|;\s*)pj_s=([A-Za-z0-9]{6})(?:;|$)/) || [])[1] : '';
      const s = (url.searchParams.get('s') || ck || '').toUpperCase();
      const r = await env.ASSETS.fetch(new Request(new URL('/manifest.webmanifest', url)));
      let m; try { m = await r.json(); } catch { return new Response('{}', { status: 502 }); }
      if (/^[A-HJ-NP-Z2-9]{6}$/.test(s)) m.start_url = '/?s=' + s;
      else m.start_url = '/';
      m.scope = '/';
      m.icons = (m.icons || []).map((i) => ({ ...i, src: '/' + String(i.src).replace(/^\.?\//, '') }));
      return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/pron') return pronApi(req, env, url);
    if (url.pathname === '/api/ruta') return rutaApi(req, env, url, ctx);
    if (url.pathname.startsWith('/api/push/')) return pushApi(req, env, url);
    if (url.pathname === '/api/sala' || url.pathname.startsWith('/api/sala/')) return salaApi(req, env, url);
    if (url.pathname === '/api/leer') return leerApi(req, env, url);
    return env.ASSETS.fetch(req);
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(pronTodos(env)); },
};
