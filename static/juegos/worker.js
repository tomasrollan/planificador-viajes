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
- "fecha": el día marcado arriba (por ejemplo "mié, dic 16" => dia 16, mes 12). Si no se ve, null.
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

async function leer(env, img) {
  const t0 = Date.now();
  const errores = [];
  const msgs = [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: img } }] }];
  // Orden pensado para velocidad: primero Qwen sin "pensar" (lo que más tarda), después con razonamiento mínimo,
  // después el modelo chico, y recién al final Qwen con sus valores por defecto (el más lento).
  const intentos = [
    ['qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 1000, temperature: 0, reasoning_effort: 'low', chat_template_kwargs: { enable_thinking: false } })],
    ['qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 1200, temperature: 0, reasoning_effort: 'low' })],
    ['moondream', () => env.AI.run(MODEL_OCR, { task: 'query', image: img, question: PROMPT })],
    ['qwen', () => env.AI.run(MODEL, { messages: msgs, max_tokens: 1500 })],
  ];
  for (let i = 0; i < intentos.length; i++) {
    const [modelo, run] = intentos[i];
    try {
      const r = await run();
      const t = textOf(r);
      const p = parseReservas(t);
      if (p) return { ok: true, ...p, ms: Date.now() - t0, modelo, intento: i + 1 };
      errores.push(`intento ${i + 1}: sin JSON (${t.slice(0, 120).replace(/\s+/g, ' ')})`);
    } catch (e) {
      errores.push(`intento ${i + 1}: ${String(e && e.message || e).slice(0, 160)}`);
    }
  }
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
      if (Number(new URL(req.url).searchParams.get('v')) === v) return json({ ok: true, v, same: true });
      return json({ ok: true, v, doc: JSON.parse(await st.get('doc')) });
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
  if (req.method === 'GET') return stub(code).fetch('https://sala/?v=' + encodeURIComponent(url.searchParams.get('v') || ''));
  if (req.method === 'PUT') return stub(code).fetch('https://sala/', { method: 'PUT', body: JSON.stringify({ base: Number(body.base) || 0, doc: body.doc }) });
  return json({ ok: false, error: 'Método no permitido' }, 405);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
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
