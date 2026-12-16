import { json, foreign } from './comun.js';

// ---- Plan compartido en vivo: una "sala" por código, guardada en un Durable Object ----
// El celu manda el plan con la versión que conocía; si otro lo cambió antes, recibe el actual y lo vuelve a fusionar.
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const MAX_DOC = 200_000;
const TTL = 60 * 864e5; // se borra sola a los 60 días sin cambios

function newCode() {
  const a = new Uint8Array(6); crypto.getRandomValues(a);
  return Array.from(a, (x) => ALPH[x % ALPH.length]).join('');
}
function okDoc(d) { return !!d && typeof d === 'object' && Array.isArray(d.days) && d.days.length <= 30; }

export class Sala {
  constructor(state) { this.state = state; }
  async fetch(req) {
    const st = this.state.storage;
    let v = (await st.get('v')) || 0;
    if (req.method === 'GET') {
      if (!v) return json({ ok: false, error: 'nosala' }, 404);
      const q = new URL(req.url).searchParams, c = q.get('c') || '', now = Date.now();
      // Presencia: quién pidió el plan en los últimos 30 s (solo en memoria, no se guarda).
      this.seen = this.seen || {};
      if (c) this.seen[c] = { t: now, n: q.get('n') || '' };
      const others = [];
      for (const k of Object.keys(this.seen)) {
        if (now - this.seen[k].t > 30000) delete this.seen[k];
        else if (k !== c && others.length < 10) others.push(this.seen[k].n);
      }
      if (Number(q.get('v')) === v) return json({ ok: true, v, same: true, others });
      return json({ ok: true, v, others, doc: JSON.parse(await st.get('doc')) });
    }
    const body = await req.json();
    if (req.method === 'POST') {
      if (v) return json({ ok: false, error: 'existe' }, 409);
      await st.put({ v: 1, doc: JSON.stringify(body.doc) });
      await st.setAlarm(Date.now() + TTL);
      return json({ ok: true, v: 1 });
    }
    if (!v) return json({ ok: false, error: 'nosala' }, 404);
    if (body.base !== v) return json({ ok: false, conflict: true, v, doc: JSON.parse(await st.get('doc')) }, 409);
    v++;
    await st.put({ v, doc: JSON.stringify(body.doc) });
    await st.setAlarm(Date.now() + TTL);
    return json({ ok: true, v });
  }
  async alarm() { await this.state.storage.deleteAll(); }
}

export async function salaApi(req, env, url) {
  if (!env.SALA) return json({ ok: false, error: 'El plan compartido no está configurado' }, 503);
  if (foreign(req, url)) return json({ ok: false, error: 'Origen no permitido' }, 403);
  const m = /^\/api\/sala(?:\/([A-Za-z0-9]{6}))?$/.exec(url.pathname);
  if (!m) return json({ ok: false, error: 'nosala' }, 404);
  if (env.SALAS_LIMITER) {
    const key = req.headers.get('cf-connecting-ip') || 'anon';
    const { success } = await env.SALAS_LIMITER.limit({ key });
    if (!success) return json({ ok: false, error: 'Demasiados pedidos, esperá un minuto' }, 429);
  }
  const stub = (code) => env.SALA.get(env.SALA.idFromName(code));
  let body = null;
  if (req.method === 'POST' || req.method === 'PUT') {
    const t = await req.text();
    if (t.length > MAX_DOC) return json({ ok: false, error: 'El plan es demasiado grande' }, 413);
    try { body = JSON.parse(t); } catch { return json({ ok: false, error: 'Pedido inválido' }, 400); }
    if (!body || !okDoc(body.doc)) return json({ ok: false, error: 'Pedido inválido' }, 400);
  }
  if (!m[1]) {
    if (req.method !== 'POST') return json({ ok: false, error: 'Método no permitido' }, 405);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const r = await stub(code).fetch('https://sala/', { method: 'POST', body: JSON.stringify({ doc: body.doc }) });
      if (r.status !== 409) return json({ ...(await r.json()), code }, r.status);
    }
    return json({ ok: false, error: 'No pude crear el plan compartido' }, 500);
  }
  const code = m[1].toUpperCase();
  if (!CODE_RE.test(code)) return json({ ok: false, error: 'nosala' }, 404);
  if (req.method === 'GET') {
    const c = (url.searchParams.get('c') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
    const n = (url.searchParams.get('n') || '').replace(/[<>"'&]/g, '').trim().slice(0, 20);
    return stub(code).fetch('https://sala/?v=' + encodeURIComponent(url.searchParams.get('v') || '') + '&c=' + c + '&n=' + encodeURIComponent(n));
  }
  if (req.method === 'PUT') return stub(code).fetch('https://sala/', { method: 'PUT', body: JSON.stringify({ base: Number(body.base) || 0, doc: body.doc }) });
  return json({ ok: false, error: 'Método no permitido' }, 405);
}
