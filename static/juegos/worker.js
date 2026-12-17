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
    if (url.pathname === '/api/pron') return pronApi(req, env, url);
    if (url.pathname === '/api/ruta') return rutaApi(req, env, url, ctx);
    if (url.pathname.startsWith('/api/push/')) return pushApi(req, env, url);
    if (url.pathname === '/api/sala' || url.pathname.startsWith('/api/sala/')) return salaApi(req, env, url);
    if (url.pathname === '/api/leer') return leerApi(req, env, url);
    return env.ASSETS.fetch(req);
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(pronTodos(env)); },
};
