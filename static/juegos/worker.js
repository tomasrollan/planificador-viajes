// Worker del planificador de juegos: sirve la app (assets) y expone POST /api/leer,
// que lee una captura de "Mis planes" con Workers AI (sin claves: va por el binding AI).
// La foto no se guarda en ningún lado: se lee y se descarta.
// También expone /api/sala (plan compartido en vivo entre varios celus), guardado en un Durable Object.

const MODEL = '@cf/qwen/qwen3.8-27b';
const MODEL_OCR = '@cf/moondream/moondream3.1-9B-A2B';
const MAX_B64 = 2_500_000; // ~1,8 MB de imagen

const PROMPT = `Esta es una captura de la app de Disney (pantalla "Mis planes" u otra similar). Extraé SOLO las reservas que se ven completas y respondé ÚNICAMENTE con JSON válido, sin texto extra ni markdown, con este formato:
{"fecha":{"dia":16,"mes":12},"reservas":[{"nombre":"nombre tal como aparece","tipo":"atraccion","lightning":true,"inicio":"12:25","fin":"13:25"}]}
Reglas:
- "fecha": el día al que pertenecen las reservas, si aparece ARRIBA de ellas (por ejemplo "mié, dic 16" o "diciembre 16, 2026" => dia 16, mes 12). Si no se ve, null. Una fecha que aparece como título DEBAJO de las reservas es de la sección siguiente: no la uses.\n- Si hay reservas debajo de un título con otra fecha, no las incluyas.
- "tipo": "atraccion" para juegos y atracciones (incluye las de Lightning Lane Multi Pass, Single Pass o Premier Pass); "restaurante" para restaurantes, comidas, almuerzos, cenas, desayunos, cafés y reservas con servicio de mesa; "otro" para shows, personajes, eventos, tours o cualquier otra cosa.
- "lightning": true si la tarjeta dice Lightning Lane, si no false.
- Horas en 24 h con formato HH:MM (6:35 p.m. = 18:35, 12:25 p.m. = 12:25, 12:10 a.m. = 00:10).
- Si es Lightning Lane, "inicio" y "fin" son la ventana "Canjear entre". Si no, "inicio" es el horario de la reserva y "fin" es null.
- No inventes nada ni agregues tarjetas cortadas o sin nombre completo.`;

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function textOf(r) {
  if (r == null) return '';
  if (typeof r === 'string') return r;
  const direct = r.response ?? r.answer ?? r.text ?? r.output_text ?? r.result?.response;
  if (typeof direct === 'string') return direct;
  const c = r.choices?.[0]?.message?.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((p) => (typeof p === 'string' ? p : p?.text || '')).join('');
  if (Array.isArray(r.output)) {
    return r.output
      .map((o) => (Array.isArray(o?.content) ? o.content.map((p) => p?.text || '').join('') : o?.text || ''))
      .join('');
  }
  return '';
}

export function parseReservas(raw) {
  const s = String(raw || '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let o;
  try { o = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
  if (!o || !Array.isArray(o.reservas)) return null;
  const f = o.fecha && Number.isInteger(o.fecha.dia) && Number.isInteger(o.fecha.mes) &&
    o.fecha.dia >= 1 && o.fecha.dia <= 31 && o.fecha.mes >= 1 && o.fecha.mes <= 12
    ? { dia: o.fecha.dia, mes: o.fecha.mes } : null;
  const hh = (t) => {
    const m = /^(\d{1,2}):(\d\d)\s*(?:([ap])\.?\s?m\.?)?$/i.exec(String(t || '').trim());
    if (!m) return '';
    let h = +m[1];
    const ap = (m[3] || '').toLowerCase();
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    return h < 24 && +m[2] < 60 ? String(h).padStart(2, '0') + ':' + m[2] : '';
  };
  const reservas = o.reservas.slice(0, 40).map((x) => ({
    nombre: String(x?.nombre || '').slice(0, 120),
    tipo: String(x?.tipo || '').toLowerCase().slice(0, 20),
    lightning: !!x?.lightning,
    inicio: hh(x?.inicio),
    fin: hh(x?.fin),
  })).filter((x) => x.nombre);
  return { fecha: f, reservas };
}

// Espera como mucho `ms`: si el modelo tarda más, se sigue con lo que haya.
const limite = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('tardó más de ' + ms / 1000 + ' s')), ms))]);

async function leer(env, img) {
  const t0 = Date.now();
  const errores = [];
  const msgs = [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: img } }] }];
  const probar = async (n, modelo, run, ms) => {
    try {
      const t = textOf(await limite(run(), ms));
      const p = parseReservas(t);
      if (p) return { p, modelo, intento: n };
      errores.push(`intento ${n}: sin JSON (${t.slice(0, 120).replace(/\s+/g, ' ')})`);
    } catch (e) {
      errores.push(`intento ${n}: ${String(e && e.message || e).slice(0, 160)}`);
    }
    return null;
  };
  // Para que no tarde: se lanzan a la vez el modelo grande (sin "pensar") y el chico, que es más rápido.
  // Se prefiere el grande: si el chico llega primero, se espera al grande unos segundos más y, si no llega, se usa el chico.
  const A = probar(1, 'qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 700, temperature: 0, reasoning_effort: 'low', chat_template_kwargs: { enable_thinking: false } }), 22000);
  const B = probar(2, 'moondream', () => env.AI.run(MODEL_OCR, { task: 'query', image: img, question: PROMPT }), 22000);
  const first = await Promise.race([A.then((r) => ({ k: 'A', r })), B.then((r) => ({ k: 'B', r }))]);
  let res = null;
  if (first.k === 'A') res = first.r || (await B);
  else if (first.r) res = (await Promise.race([A, new Promise((ok) => setTimeout(() => ok(null), 5000))])) || first.r;
  else res = await A;
  // Último recurso, uno por vez: el modelo grande con razonamiento mínimo y después con sus valores por defecto.
  if (!res) res = await probar(3, 'qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 1200, temperature: 0, reasoning_effort: 'low' }), 25000);
  if (!res) res = await probar(4, 'qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 1500 }), 30000);
  if (res) return { ok: true, ...res.p, ms: Date.now() - t0, modelo: res.modelo, intento: res.intento };
  return { ok: false, error: 'No pude leer la captura', detalle: errores.join(' | ').slice(0, 600), ms: Date.now() - t0 };
}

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

function foreign(req, url) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let h = ''; try { h = new URL(origin).host; } catch {}
  return h !== url.host;
}

async function salaApi(req, env, url) {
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
    if (path === '/key') return json({ ok: true, key: (await this.vapid()).pub });
    const body = await req.json(), id = await subKey(body.endpoint);
    if (path === '/off') { await st.delete(id); return json({ ok: true }); }
    if (path === '/msg') {
      const s = await st.get(id), msgs = (s && s.pend) || [];
      if (s && msgs.length) { s.pend = []; await st.put(id, s); }
      return json({ ok: true, msgs });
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
    };
    await st.put(id, s);
    // Próximo chequeo: enseguida si hay filas para vigilar; si solo hay horarios, justo a esa hora.
    let next = s.alerts.length ? Date.now() + 45000 : Infinity;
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
        const keep = [];
        for (const ev of s.evs) {
          if (ev.at > now) keep.push(ev);
          else if (now - ev.at < 15 * 60000) msgs.push({ title: ev.title, body: ev.body, tag: ev.tag });
        }
        if (keep.length !== s.evs.length) { s.evs = keep; dirty = true; }
        if (msgs.length) {
          s.pend = (s.pend || []).concat(msgs).slice(-10); dirty = true;
          v = v || (await this.vapid());
          let code = 0;
          try { code = await this.send(s.endpoint, v); } catch {}
          sent++; lastCode = code;
          if (code === 404 || code === 410) { await st.delete(k); continue; }
        }
        if (dirty) await st.put(k, s);
        if (s.alerts.length) next = Math.min(next, Date.now() + 120000);
        s.evs.forEach((e) => { next = Math.min(next, e.at + 1000); });
      }
      await st.put('tick', { at: now, subs: subs.size, parques: Object.keys(live).length, enviados: sent, codigo: lastCode });
    } catch { next = Math.min(next, Date.now() + 120000); }
    if (next < Infinity) await st.setAlarm(Math.max(next, Date.now() + 3000));
  }
}

async function pushApi(req, env, url) {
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
    out.evs = (Array.isArray(b.evs) ? b.evs : []).slice(0, 20)
      .filter((e) => e && Number(e.at) > now - 60000 && Number(e.at) < now + 24 * 3600e3)
      .map((e) => ({ at: Number(e.at), title: str(e.title, 90), body: str(e.body, 160), tag: str(e.tag, 60) }));
  }
  return stub.fetch('https://avisos/' + what, { method: 'POST', body: JSON.stringify(out) });
}

// ---- Caminata real: distancia y tiempo a pie por los senderos del parque (rutas de OpenStreetMap, servidor de FOSSGIS) ----
// Solo acepta puntos dentro de la zona de Walt Disney World, redondea el origen y guarda la respuesta 2 minutos.
const ZONA = { la0: 28.32, la1: 28.44, lo0: -81.63, lo1: -81.49 };
const enZona = (la, lo) => la > ZONA.la0 && la < ZONA.la1 && lo > ZONA.lo0 && lo < ZONA.lo1;
async function rutaApi(req, env, url, ctx) {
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

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/ruta') return rutaApi(req, env, url, ctx);
    if (url.pathname.startsWith('/api/push/')) return pushApi(req, env, url);
    if (url.pathname === '/api/sala' || url.pathname.startsWith('/api/sala/')) return salaApi(req, env, url);
    if (url.pathname !== '/api/leer') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ ok: false, error: 'Método no permitido' }, 405);
    const origin = req.headers.get('origin');
    if (origin) {
      let h = ''; try { h = new URL(origin).host; } catch {}
      if (h !== url.host) return json({ ok: false, error: 'Origen no permitido' }, 403);
    }
    let body;
    try { body = await req.json(); } catch { return json({ ok: false, error: 'Pedido inválido' }, 400); }
    const img = body && body.imagen;
    if (typeof img !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) {
      return json({ ok: false, error: 'Imagen inválida' }, 400);
    }
    if (img.length > MAX_B64) return json({ ok: false, error: 'La imagen es muy grande' }, 413);
    if (!env.AI) return json({ ok: false, error: 'El servicio de lectura no está configurado' }, 503);
    if (env.LIMITER) {
      const key = req.headers.get('cf-connecting-ip') || 'anon';
      const { success } = await env.LIMITER.limit({ key });
      if (!success) return json({ ok: false, error: 'Demasiados intentos, esperá un minuto' }, 429);
    }
    return json(await leer(env, img));
  },
};
