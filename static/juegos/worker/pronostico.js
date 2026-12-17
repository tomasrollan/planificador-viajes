// Pronóstico de filas por hora. La fuente lo publica solo para el día en curso, así que guardamos el último
// de cada parque (en el Durable Object de avisos) para poder planificar la noche anterior aunque el celu no lo haya visto.
import { json, foreign } from './comun.js';

export const PARQUES = {
  mk: '75ea578a-adc8-4116-a54d-dccb60765ef9', ep: '47f90d2c-e191-4239-a466-5892ef59a88b',
  hs: '288747d1-8b4f-4a64-867e-ea7c9b27bad8', ak: '1c84a229-8862-4648-9c71-378ddd2c7693',
};

export function sacarPronostico(liveData) {
  const e = []; let d = '';
  for (const x of liveData || []) {
    if (!x || x.entityType !== 'ATTRACTION' || !Array.isArray(x.forecast)) continue;
    const f = [];
    for (const y of x.forecast) {
      const m = /^(\d{4}-\d\d-\d\d)T(\d\d)/.exec(String((y && y.time) || ''));
      if (m && typeof y.waitTime === 'number') { d = d || m[1]; f.push([+m[2], y.waitTime]); }
    }
    if (f.length >= 3) e.push({ n: String(x.name || '').slice(0, 120), f });
  }
  return e.length ? { d, e } : null;
}

// Corre dentro del Durable Object: devuelve el pronóstico más nuevo que haya, y lo renueva cada media hora como mucho.
export async function pronDe(storage, env, p) {
  if (!PARQUES[p]) return { ok: false };
  const key = 'fc:' + p, now = Date.now();
  let cur = await storage.get(key);
  if (!cur || now - cur.t > 30 * 60e3) {
    try {
      const r = await fetch((env.LIVE_BASE || 'https://api.themeparks.wiki/v1') + '/entity/' + PARQUES[p] + '/live');
      if (r.ok) {
        const n = sacarPronostico((await r.json()).liveData);
        if (n) {
          // De noche la fuente retira el pronóstico de lo que va cerrando: del mismo día se conserva lo ya guardado.
          if (cur && cur.d === n.d) { const hay = new Set(n.e.map((x) => x.n)); cur.e.forEach((x) => { if (!hay.has(x.n)) n.e.push(x); }); }
          cur = { d: n.d, e: n.e, t: now }; await storage.put(key, cur);
        }
        else if (cur) { cur.t = now - 20 * 60e3; await storage.put(key, cur); } // sin pronóstico (parque cerrado): se queda el guardado
      }
    } catch { /* se devuelve lo guardado */ }
  }
  return cur ? { ok: true, d: cur.d, e: cur.e } : { ok: false };
}

export async function pronApi(req, env, url) {
  if (!env.AVISOS) return json({ ok: false }, 503);
  if (req.method !== 'GET') return json({ ok: false, error: 'Método no permitido' }, 405);
  if (foreign(req, url)) return json({ ok: false, error: 'Origen no permitido' }, 403);
  const p = url.searchParams.get('p') || '';
  if (!PARQUES[p]) return json({ ok: false, error: 'Parque inválido' }, 400);
  if (env.SALAS_LIMITER) {
    const { success } = await env.SALAS_LIMITER.limit({ key: 'f:' + (req.headers.get('cf-connecting-ip') || 'anon') });
    if (!success) return json({ ok: false, error: 'Demasiados pedidos, esperá un minuto' }, 429);
  }
  return env.AVISOS.get(env.AVISOS.idFromName('main')).fetch('https://avisos/pron?p=' + p);
}

// Tarea programada: guarda el pronóstico de los cuatro parques aunque nadie abra la app ese día.
export async function pronTodos(env) {
  if (!env.AVISOS) return;
  const stub = env.AVISOS.get(env.AVISOS.idFromName('main'));
  await Promise.all(Object.keys(PARQUES).map((p) => stub.fetch('https://avisos/pron?p=' + p).catch(() => null)));
}
