import { json, foreign } from './comun.js';
import { pronDe } from './pronostico.js';

// ---- Notificaciones al celu (Web Push) ----
// El celu se suscribe y manda qué quiere que le avisen: filas que bajan y horarios (Lightning Lane, shows).
// Un Durable Object revisa cada 2 minutos y manda un push vacío; el service worker pide el texto a /api/push/msg.
// Las claves VAPID se generan solas la primera vez y quedan guardadas en el Durable Object (nunca en el repo).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8 = (t) => new TextEncoder().encode(t);
function okEndpoint(u, env) {
  try {
    const x = new URL(u);
    if (env && env.DEV_PUSH === '1' && x.hostname === '127.0.0.1') return true;
    return x.protocol === 'https:' && PUSH_HOSTS.test(x.hostname);
  } catch { return false; }
}
async function subKey(endpoint) {
  const d = await crypto.subtle.digest('SHA-256', utf8(endpoint));
  return 's:' + Array.from(new Uint8Array(d).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}
const str = (v, n) => String(v == null ? '' : v).slice(0, n);

// Día de parque en Orlando (cambia a las 3 de la madrugada, por si un parque cierra pasada la medianoche).
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
export function diaParque(ms) { return FMT.format(new Date(ms - 3 * 3600e3)); }

export class Avisos {
  constructor(state, env) { this.state = state; this.env = env; }
  async vapid() {
    let v = await this.state.storage.get('vapid');
    if (!v) {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      v = { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) };
      await this.state.storage.put('vapid', v);
    }
    return v;
  }
  async jwt(aud, v) {
    const enc = (o) => b64u(utf8(JSON.stringify(o)));
    const data = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: this.env.PUSH_SUB || 'https://planificador-juegos.marktubetest.workers.dev' });
    const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    return data + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(data)));
  }
  async send(endpoint, v) {
    const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '900', Urgency: 'high', Authorization: 'vapid t=' + (await this.jwt(new URL(endpoint).origin, v)) + ', k=' + v.pub } });
    return r.status;
  }
  async fetch(req) {
    const st = this.state.storage, path = new URL(req.url).pathname;
    if (path === '/pron') return json(await pronDe(st, this.env, new URL(req.url).searchParams.get('p')));
    if (path === '/key') return json({ ok: true, key: (await this.vapid()).pub });
    const body = await req.json(), id = await subKey(body.endpoint);
    if (path === '/off') { await st.delete(id); return json({ ok: true }); }
    if (path === '/msg') {
      // Solo lo reciente: si un aviso no llegó a tiempo (celu sin señal), no se muestra horas después junto con otro.
      const s = await st.get(id), todos = (s && s.pend) || [], msgs = todos.filter((m) => !m.t || Date.now() - m.t < 20 * 60000);
      if (s && todos.length) { s.pend = []; await st.put(id, s); }
      return json({ ok: true, msgs: msgs.map(({ t, ...m }) => m) });
    }
    const old = await st.get(id);
    if (!old && (await st.list({ prefix: 's:', limit: 301 })).size > 300) return json({ ok: false, error: 'Demasiadas suscripciones' }, 429);
    // Los avisos de fila son de una sola vez: los que ya se mandaron no se vuelven a aceptar hasta que el celu
    // confirme que los quitó (deja de mandarlos). Mientras tanto se le devuelven en "fired" para que los borre.
    const got = new Set(body.alerts.map((a) => a.eid));
    const fired = ((old && old.fired) || []).filter((e) => got.has(e));
    const s = {
      endpoint: body.endpoint, upd: Date.now(), pend: (old && old.pend) || [], fired,
      alerts: body.alerts.filter((a) => !fired.includes(a.eid)),
      evs: body.evs,
      // Atracciones a vigilar por si cierran por falla y reabren; se recuerda el último estado visto de cada una.
      reop: body.reop || [], rst: {},
    };
    s.reop.forEach((r) => { if (old && old.rst && old.rst[r.eid]) s.rst[r.eid] = old.rst[r.eid]; });
    await st.put(id, s);
    // Próximo chequeo: enseguida si hay filas para vigilar; si solo hay horarios, justo a esa hora.
    let next = s.alerts.length || s.reop.length ? Date.now() + 45000 : Infinity;
    s.evs.forEach((e) => { next = Math.min(next, e.at + 1000); });
    const cur = await st.getAlarm();
    if (next < Infinity && (!cur || next < cur)) await st.setAlarm(Math.max(next, Date.now() + 3000));
    return json({ ok: true, fired });
  }
  async alarm() {
    const st = this.state.storage, now = Date.now();
    let next = Infinity, sent = 0, lastCode = 0;
    try {
      const subs = await st.list({ prefix: 's:' }), parks = {}, live = {};
      for (const [k, s] of subs) {
        if (now - s.upd > 36 * 3600e3) { await st.delete(k); subs.delete(k); continue; }
        s.alerts.forEach((a) => { parks[a.park] = 1; });
        (s.reop || []).forEach((a) => { parks[a.park] = 1; });
      }
      const base = this.env.LIVE_BASE || 'https://api.themeparks.wiki/v1';
      await Promise.all(Object.keys(parks).map(async (p) => {
        try {
          const r = await fetch(base + '/entity/' + p + '/live');
          if (!r.ok) return;
          const m = {};
          ((await r.json()).liveData || []).forEach((e) => { m[e.id] = e; });
          live[p] = m;
        } catch {}
      }));
      let v = null;
      for (const [k, s] of subs) {
        const msgs = [];
        let dirty = false;
        // Lo que se pidió vigilar vale para ese día de parque: al día siguiente se descarta, aunque nadie abra la app.
        if (diaParque(s.upd) !== diaParque(now) && (s.alerts.length || (s.reop || []).length || Object.keys(s.rst || {}).length)) {
          s.alerts = []; s.reop = []; s.rst = {}; s.fired = []; dirty = true;
        }
        const left = [];
        for (const a of s.alerts) {
          const e = live[a.park] && live[a.park][a.eid];
          const w = e && e.queue && e.queue.STANDBY && e.queue.STANDBY.waitTime;
          if (e && e.status === 'OPERATING' && typeof w === 'number' && w <= a.th) {
            // Avisa una vez y el aviso se quita solo.
            msgs.push({ title: '🔔 ' + a.name + ': ' + w + ' min de fila', body: 'Bajó a ' + w + ' min (pediste aviso con ' + a.th + ' o menos).', tag: 'al-' + a.eid });
            s.fired = (s.fired || []).concat(a.eid).slice(-40); dirty = true;
          } else left.push(a);
        }
        s.alerts = left;
        // Reapertura: si la vimos cerrada por falla y ahora funciona, se avisa (una vez por cada falla).
        for (const a of s.reop || []) {
          const e = live[a.park] && live[a.park][a.eid];
          const cur = !e ? '' : e.status === 'DOWN' ? 'd' : e.status === 'OPERATING' ? 'u' : '';
          s.rst = s.rst || {};
          // Cierre normal (fin del día): se olvida la falla, así no avisa «reabrió» a la mañana siguiente.
          if (e && e.status === 'CLOSED' && s.rst[a.eid]) { delete s.rst[a.eid]; dirty = true; }
          if (!cur) continue;
          if (s.rst[a.eid] === 'd' && cur === 'u') msgs.push({ title: '🟢 Reabrió ' + a.name, body: 'Estaba cerrada por falla y volvió a funcionar.', tag: 're-' + a.eid });
          if (s.rst[a.eid] !== cur) { s.rst[a.eid] = cur; dirty = true; }
        }
        const keep = [];
        for (const ev of s.evs) {
          if (ev.at > now) keep.push(ev);
          else if (now - ev.at < 15 * 60000) msgs.push({ title: ev.title, body: ev.body, tag: ev.tag });
        }
        if (keep.length !== s.evs.length) { s.evs = keep; dirty = true; }
        if (msgs.length) {
          s.pend = (s.pend || []).filter((m) => m.t && now - m.t < 20 * 60000).concat(msgs.map((m) => ({ ...m, t: now }))).slice(-10); dirty = true;
          v = v || (await this.vapid());
          let code = 0;
          try { code = await this.send(s.endpoint, v); } catch {}
          sent++; lastCode = code;
          if (code === 404 || code === 410) { await st.delete(k); continue; }
        }
        if (dirty) await st.put(k, s);
        if (s.alerts.length || (s.reop || []).length) next = Math.min(next, Date.now() + 120000);
        s.evs.forEach((e) => { next = Math.min(next, e.at + 1000); });
      }
      await st.put('tick', { at: now, subs: subs.size, parques: Object.keys(live).length, enviados: sent, codigo: lastCode });
    } catch { next = Math.min(next, Date.now() + 120000); }
    if (next < Infinity) await st.setAlarm(Math.max(next, Date.now() + 3000));
  }
}

export async function pushApi(req, env, url) {
  if (!env.AVISOS) return json({ ok: false, error: 'Las notificaciones no están configuradas' }, 503);
  if (foreign(req, url)) return json({ ok: false, error: 'Origen no permitido' }, 403);
  if (env.SALAS_LIMITER) {
    const { success } = await env.SALAS_LIMITER.limit({ key: 'p:' + (req.headers.get('cf-connecting-ip') || 'anon') });
    if (!success) return json({ ok: false, error: 'Demasiados pedidos, esperá un minuto' }, 429);
  }
  const stub = env.AVISOS.get(env.AVISOS.idFromName('main')), what = url.pathname.slice('/api/push/'.length);
  if (what === 'key' && req.method === 'GET') return stub.fetch('https://avisos/key');
  if (req.method !== 'POST' || !['sub', 'off', 'msg'].includes(what)) return json({ ok: false, error: 'Método no permitido' }, 405);
  let b;
  try { const t = await req.text(); if (t.length > 20000) throw 0; b = JSON.parse(t); } catch { return json({ ok: false, error: 'Pedido inválido' }, 400); }
  if (!b || typeof b.endpoint !== 'string' || b.endpoint.length > 700 || !okEndpoint(b.endpoint, env)) return json({ ok: false, error: 'Suscripción inválida' }, 400);
  const out = { endpoint: b.endpoint };
  if (what === 'sub') {
    const now = Date.now();
    out.alerts = (Array.isArray(b.alerts) ? b.alerts : []).slice(0, 20)
      .filter((a) => a && UUID.test(a.park) && UUID.test(a.eid) && Number(a.th) >= 1 && Number(a.th) <= 180)
      .map((a) => ({ park: a.park, eid: a.eid, name: str(a.name, 80), th: Math.round(Number(a.th)) }));
    out.reop = (Array.isArray(b.reop) ? b.reop : []).slice(0, 30)
      .filter((a) => a && UUID.test(a.park) && UUID.test(a.eid))
      .map((a) => ({ park: a.park, eid: a.eid, name: str(a.name, 80) }));
    out.evs = (Array.isArray(b.evs) ? b.evs : []).slice(0, 20)
      .filter((e) => e && Number(e.at) > now - 60000 && Number(e.at) < now + 24 * 3600e3)
      .map((e) => ({ at: Number(e.at), title: str(e.title, 90), body: str(e.body, 160), tag: str(e.tag, 60) }));
  }
  return stub.fetch('https://avisos/' + what, { method: 'POST', body: JSON.stringify(out) });
}
