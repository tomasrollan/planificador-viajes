// POST /api/leer: lee una captura de «Mis planes» con Workers AI (binding AI, sin claves). La foto no se guarda.
import { json } from './comun.js';

const MODEL = '@cf/qwen/qwen3.8-27b';
const MODEL_OCR = '@cf/moondream/moondream3.1-9B-A2B';
export const MAX_B64 = 2_500_000; // ~1,8 MB de imagen

const PROMPT = `Esta es una captura de la app de Disney (pantalla "Mis planes" u otra similar). Extraé SOLO las reservas que se ven completas y respondé ÚNICAMENTE con JSON válido, sin texto extra ni markdown, con este formato:
{"fecha":{"dia":16,"mes":12},"reservas":[{"nombre":"nombre tal como aparece","tipo":"atraccion","lightning":true,"inicio":"12:25","fin":"13:25"}]}
Reglas:
- "fecha": el día al que pertenecen las reservas, si aparece ARRIBA de ellas (por ejemplo "mié, dic 16" o "diciembre 16, 2026" => dia 16, mes 12). Si no se ve, null. Una fecha que aparece como título DEBAJO de las reservas es de la sección siguiente: no la uses.\n- Si hay reservas debajo de un título con otra fecha, no las incluyas.
- "tipo": "atraccion" para juegos y atracciones (incluye las de Lightning Lane Multi Pass, Single Pass o Premier Pass); "restaurante" para restaurantes, comidas, almuerzos, cenas, desayunos, cafés y reservas con servicio de mesa; "otro" para shows, personajes, eventos, tours o cualquier otra cosa.
- "lightning": true si la tarjeta dice Lightning Lane, si no false.
- Horas en 24 h con formato HH:MM (6:35 p.m. = 18:35, 12:25 p.m. = 12:25, 12:10 a.m. = 00:10).
- Si es Lightning Lane, "inicio" y "fin" son la ventana "Canjear entre". Si no, "inicio" es el horario de la reserva y "fin" es null.
- No inventes nada ni agregues tarjetas cortadas o sin nombre completo.`;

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

export async function leer(env, img) {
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

export async function leerApi(req, env, url) {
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
}
