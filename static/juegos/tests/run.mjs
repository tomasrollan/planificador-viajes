// Pruebas del planificador de juegos. Se corren con: npm run test:juegos (o node static/juegos/tests/run.mjs)
// Cubren: armado desde src/, el Worker (capturas, plan en vivo, notificaciones, rutas) y los recorridos principales de la app.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { armar } from '../build.mjs';
import worker, { Sala, parseReservas, sacarPronostico } from '../worker.js';
import { pronDe } from '../worker/pronostico.js';
import { Avisos } from '../worker/avisos.js';

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = require('jsdom');
const here = dirname(fileURLToPath(import.meta.url));
const HTML = readFileSync(join(here, '../public/index.html'), 'utf8').replace(/<link[^>]*fonts[^>]*>\n?/g, '');
const T = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : '');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hhmm = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const N = +hhmm.slice(0, 2) * 60 + +hhmm.slice(3);
const tt = (m) => { m = Math.max(0, Math.min(1439, m)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const HOY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).slice(0, 10);

let ok = 0; const fallas = [];
async function prueba(nombre, fn) {
  try { await fn(); ok++; console.log('  ✓ ' + nombre); } catch (e) { fallas.push(nombre); console.log('  ✗ ' + nombre + '\n      ' + String(e && e.message || e).split('\n')[0]); }
}

// ---------- Servidor de mentira: el Worker real con almacenamiento en memoria ----------
function almacen() {
  const m = new Map(); let alarma = null;
  return {
    async get(k) { return m.get(k); },
    async put(k, v) { if (typeof k === 'object') Object.entries(k).forEach(([a, b]) => m.set(a, b)); else m.set(k, v); },
    async delete(k) { m.delete(k); }, async deleteAll() { m.clear(); },
    async list({ prefix = '' } = {}) { return new Map([...m].filter(([k]) => k.startsWith(prefix))); },
    async setAlarm(t) { alarma = t; }, async getAlarm() { return alarma; },
  };
}
function entorno(extra = {}) {
  const salas = new Map();
  return {
    ASSETS: { fetch: async () => new Response('asset') },
    SALA: { idFromName: (n) => n, get: (id) => { if (!salas.has(id)) salas.set(id, new Sala({ storage: almacen() })); const s = salas.get(id); return { fetch: (u, o) => s.fetch(new Request(u, o)) }; } },
    ...extra,
  };
}
const pedir = (env, path, o = {}) => worker.fetch(new Request('https://app.test' + path, { ...o, headers: { 'content-type': 'application/json', ...(o.headers || {}) }, body: o.body ? JSON.stringify(o.body) : undefined }), env, { waitUntil() {} });
const IMG = 'data:image/jpeg;base64,' + 'A'.repeat(64);
const RESP = '```json\n{"fecha":{"dia":16,"mes":12},"reservas":[{"nombre":"Space Mountain","tipo":"atraccion","lightning":true,"inicio":"12:25","fin":"1:25 p.m."},{"nombre":"Be Our Guest","tipo":"restaurante","lightning":false,"inicio":"12:45","fin":null}]}\n```';

// ---------- App en jsdom ----------
const CAIDAS = new Set(); // atracciones que la fuente de mentira da con falla
const PRON = { 'Mad Tea Party': [10, 15, 5, 30, 40], 'Haunted Mansion': [50, 20, 10, 60, 25] }; // pronóstico por hora desde las 8
const MAN = new Date(Date.parse(HOY + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
const VIVO = () => [['Space Mountain', 55], ['Mad Tea Party', 5], ['Haunted Mansion', 20], ['Jingle Cruise', 25], ['Big Thunder Mountain Railroad', 30], ['TRON Lightcycle / Run', 70]]
  .map(([name, w], i) => ({ id: '00000000-0000-4000-8000-00000000001' + i, name, entityType: 'ATTRACTION', status: CAIDAS.has(name) ? 'DOWN' : 'OPERATING', queue: { STANDBY: { waitTime: CAIDAS.has(name) ? null : w } }, ...(PRON[name] ? { forecast: PRON[name].map((v, k) => ({ time: HOY + 'T' + String(8 + k).padStart(2, '0') + ':00:00-05:00', waitTime: v, percentage: v })) } : {}) }))
  .concat([{ name: 'Happily Ever After', entityType: 'SHOW', showtimes: [{ startTime: HOY + 'T' + tt(N + 60) + ':00-05:00', endTime: HOY + 'T' + tt(N + 60) + ':00-05:00' }] }, { name: 'Meet Ariel at Her Grotto', entityType: 'SHOW', showtimes: [{ startTime: HOY + 'T' + tt(N + 30) + ':00-05:00' }] }]);
function abrir(ls = {}, { env = null, leer = null, hash = '', sesion = null, cookie = '' } = {}) {
  return new Promise((res) => {
    const errs = [];
    const dom = new JSDOM(HTML, { virtualConsole: new VirtualConsole(), runScripts: 'dangerously', url: 'https://app.test/' + hash, pretendToBeVisual: true, beforeParse(w) {
      if (cookie) w.document.cookie = cookie;
      w.fetch = (u, o = {}) => {
        u = String(u);
        if (u.startsWith('/api/leer') && leer) return Promise.resolve({ status: 200, json: () => Promise.resolve(leer) });
        if (u.startsWith('/api/') && env) return pedir(env, u, { method: o.method, body: o.body ? JSON.parse(o.body) : undefined }).then((r) => ({ status: r.status, json: () => r.json() }));
        if (u.includes('/live') && u.includes('75ea578a')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ liveData: VIVO() }) });
        if (u.includes('/children') && u.includes('75ea578a')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ children: [
          { name: 'Mad Tea Party', entityType: 'ATTRACTION', location: { latitude: 28.4195, longitude: -81.58 } },
          { name: 'Space Mountain', entityType: 'ATTRACTION', location: { latitude: 28.4188, longitude: -81.5782 } },
          { name: 'Happily Ever After', entityType: 'SHOW', location: { latitude: 28.41955, longitude: -81.5801 } },
          { name: 'Haunted Mansion', entityType: 'SHOW', location: { latitude: 28.4208, longitude: -81.5829 } }] }) });
        if (u.includes('/schedule') && u.includes('75ea578a')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ schedule: [{ date: MAN, type: 'OPERATING', openingTime: MAN + 'T08:00:00-05:00', closingTime: MAN + 'T22:00:00-05:00' }, { date: MAN, type: 'TICKETED_EVENT', description: 'Early Entry', openingTime: MAN + 'T07:30:00-05:00', closingTime: MAN + 'T08:00:00-05:00' }, { date: MAN, type: 'TICKETED_EVENT', description: 'Special Ticketed Event', openingTime: MAN + 'T19:30:00-05:00', closingTime: MAN + 'T00:30:00-05:00' }] }) });
        if (u.includes('themeparks')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ liveData: [], children: [] }) });
        return Promise.reject(new Error('sin red'));
      };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.indexedDB = undefined; w.__clip = [];
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { w.__clip.push(t); return Promise.resolve(); } }, configurable: true });
      w.addEventListener('error', (e) => errs.push(e.message));
      Object.entries(ls).forEach(([k, v]) => w.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
      if (sesion) Object.entries(sesion).forEach(([k, v]) => w.sessionStorage.setItem(k, v));
    } });
    const w = dom.window, d = w.document;
    setTimeout(() => res({ w, d, errs, $: (s) => d.querySelector(s), $$: (s) => [...d.querySelectorAll(s)],
      click: (e) => { assert.ok(e, 'falta un elemento para tocar'); e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); },
      plan: () => JSON.parse(w.localStorage.getItem('pj_disney_v1')), ver: () => d.dispatchEvent(new w.Event('visibilitychange')) }), 350);
  });
}
const dia = (items, extra = {}) => ({ pj_ob_v1: '1', pj_disney_v1: { days: [{ id: 'd1', park: 'mk', date: HOY, items, ...extra }], cur: 'd1' } });

console.log('Armado');
await prueba('public/index.html coincide con src/', () => assert.equal(readFileSync(join(here, '../public/index.html'), 'utf8'), armar()));

console.log('Worker');
await prueba('interpreta la respuesta del modelo (horas a.m./p.m., restaurante marcado)', () => {
  const p = parseReservas(RESP);
  assert.deepEqual(p.fecha, { dia: 16, mes: 12 });
  assert.equal(p.reservas[0].fin, '13:25'); assert.equal(p.reservas[1].tipo, 'restaurante');
  assert.equal(parseReservas('no veo nada'), null);
});
await prueba('lectura: usa el primer modelo que responde bien y no se cuelga si uno falla', async () => {
  let n = 0; const env = entorno({ AI: { run: async (modelo) => { n++; if (/qwen/.test(modelo)) throw new Error('boom'); return { answer: RESP }; } } });
  const j = await (await pedir(env, '/api/leer', { method: 'POST', body: { imagen: IMG } })).json();
  assert.equal(j.ok, true); assert.equal(j.modelo, 'moondream'); assert.equal(j.reservas.length, 2);
});
await prueba('lectura: rechaza método, origen ajeno, imagen inválida y falta de servicio', async () => {
  const env = entorno();
  assert.equal((await pedir(env, '/api/leer')).status, 405);
  assert.equal((await pedir(env, '/api/leer', { method: 'POST', headers: { origin: 'https://otro.example' }, body: { imagen: IMG } })).status, 403);
  assert.equal((await pedir(env, '/api/leer', { method: 'POST', body: { imagen: 'hola' } })).status, 400);
  assert.equal((await pedir(env, '/api/leer', { method: 'POST', body: { imagen: IMG } })).status, 503);
});
await prueba('plan en vivo: crear, leer, guardar con versión, conflicto y presencia', async () => {
  const env = entorno();
  const c = await (await pedir(env, '/api/sala', { method: 'POST', body: { doc: { days: [] } } })).json();
  assert.match(c.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal((await (await pedir(env, `/api/sala/${c.code}?v=1&c=aaaa1111&n=Ana`)).json()).same, true);
  assert.equal((await (await pedir(env, `/api/sala/${c.code}`, { method: 'PUT', body: { base: 1, doc: { days: [{ id: 'x' }] } } })).json()).v, 2);
  const viejo = await pedir(env, `/api/sala/${c.code}`, { method: 'PUT', body: { base: 1, doc: { days: [] } } });
  assert.equal(viejo.status, 409); assert.equal((await viejo.json()).conflict, true);
  assert.deepEqual((await (await pedir(env, `/api/sala/${c.code}?v=2&c=bbbb2222`)).json()).others, ['Ana']);
  assert.equal((await pedir(env, '/api/sala/ZZZZZZ')).status, 404);
  assert.equal((await pedir(env, '/api/sala', { method: 'POST', body: { doc: { x: 1 } } })).status, 400);
});
await prueba('rutas: solo acepta puntos dentro de la zona de Disney', async () => {
  assert.equal((await pedir(entorno(), '/api/ruta?o=-34.45,-58.91&d=28.4195,-81.58')).status, 400);
  assert.equal((await pedir(entorno(), '/api/ruta?o=x&d=y')).status, 400);
});
await prueba('pronóstico por hora: se guarda el último y se devuelve cuando la fuente ya no lo trae', async () => {
  const ld = [{ name: 'Toy Story Mania!', entityType: 'ATTRACTION', forecast: [9, 10, 11].map((h, i) => ({ time: '2026-12-16T' + String(h).padStart(2, '0') + ':00:00-05:00', waitTime: 30 + i * 10 })) }, { name: 'Slinky Dog Dash', entityType: 'ATTRACTION' }, { name: 'Fantasmic!', entityType: 'SHOW', forecast: [] }];
  assert.deepEqual(sacarPronostico(ld), { d: '2026-12-16', e: [{ n: 'Toy Story Mania!', f: [[9, 30], [10, 40], [11, 50]] }] });
  assert.equal(sacarPronostico([{ name: 'X', entityType: 'ATTRACTION' }]), null);
  const st = almacen(), real = globalThis.fetch; let trae = true, pedidos = 0;
  globalThis.fetch = async () => { pedidos++; return new Response(JSON.stringify({ liveData: trae ? ld : [ld[1]] })); };
  try {
    assert.equal((await pronDe(st, {}, 'hs')).e.length, 1); await pronDe(st, {}, 'hs'); assert.equal(pedidos, 1, 'no vuelve a pedir antes de media hora');
    const g = await st.get('fc:hs'); g.t = 0; await st.put('fc:hs', g); trae = false;
    const r = await pronDe(st, {}, 'hs'); assert.equal(pedidos, 2);
    ld[0].name = 'Otra'; trae = true; g.t = 0; await st.put('fc:hs', g); assert.deepEqual((await pronDe(st, {}, 'hs')).e.map((x) => x.n), ['Otra', 'Toy Story Mania!'], 'del mismo día se conserva lo que ya no viene'); assert.equal(r.d, '2026-12-16'); assert.equal(r.e[0].n, 'Toy Story Mania!');
    assert.equal((await pronDe(st, {}, 'xx')).ok, false);
  } finally { globalThis.fetch = real; }
  assert.equal((await pedir(entorno(), '/api/pron?p=zz')).status, 503);
  assert.equal((await pedir(entorno({ AVISOS: {} }), '/api/pron?p=zz')).status, 400);
});
await prueba('ficha «De qué se trata»: todas las atracciones tienen descripción y se abre desde la fila', async () => {
  const src = readFileSync(join(here, '../src/js/00-datos.js'), 'utf8') , fichas = readFileSync(join(here, '../src/js/05-fichas.js'), 'utf8');
  const INFO = new Function(fichas.slice(fichas.indexOf('var INFO='), fichas.indexOf('function infoModal')) + ';return INFO')();
  const nombres = [...src.matchAll(/^\s+\[(['"])(.+?)\1,'[a-z]',\d/gm)].map((m) => m[2].replace(/\\'/g, "'"));
  assert.ok(nombres.length > 80, 'se leyó el listado (' + nombres.length + ')');
  assert.deepEqual(nombres.filter((n) => !INFO[n] || INFO[n][0].length < 30), [], 'sin descripción');
  assert.deepEqual(Object.keys(INFO).filter((n) => !nombres.includes(n)), [], 'fichas que no corresponden a ninguna atracción');
  const a = await abrir(dia({ 'mk__space-mountain': { time: '12:25', ll: true } }));
  a.click(a.$('.pc [data-act=open]') || a.$('[data-act=open]')); a.click(a.$('[data-act=info]'));
  const m = T(a.$('#cbox')); assert.match(m, /Space Mountain/); assert.match(m, /Montaña rusa a oscuras/); assert.match(m, /Caídas grandes/); assert.match(m, /Ver la ficha oficial/); assert.ok(a.$('#cbox a[href="https://disneyworld.disney.go.com/attractions/magic-kingdom/space-mountain/"]')); assert.match(m, /Altura mínima\s*112 cm/); assert.match(m, /Multi Pass · Tier 1/);
  a.click(a.$('[data-act=mclose]')); assert.deepEqual(a.errs, []);
});
await prueba('un día con fecha vieja sigue mostrando las esperas de ahora (el modo planificación es solo para días futuros)', async () => {
  const AYER = new Date(Date.parse(HOY + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
  const a = await abrir(dia({ 'mk__mad-tea-party': { time: '', ll: false } }, { date: AYER }));
  assert.match(T(a.$('#body')), /Fila 5 min/);
  a.click(a.$('[data-v=rides]'));
  assert.match(T(a.$$('.ride').find((e) => /Mad Tea Party/.test(T(e)))), /Fila 5 min/);
  assert.match(T(a.$('#body')), /ya pasó/); assert.doesNotMatch(T(a.$('#body')), /Planificando/); assert.deepEqual(a.errs, []);
});
await prueba('el día de hoy dice «Hoy» y la app abre siempre en ese día', async () => {
  const a = await abrir({ pj_ob_v1: '1', pj_disney_v1: { days: [{ id: 'd0', park: 'hs', date: MAN, items: { 'hs__toy-story-mania': { time: '', ll: false } } }, { id: 'd1', park: 'mk', date: HOY, items: { 'mk__space-mountain': { time: '12:25', ll: true } } }], cur: 'd0' } });
  const chips = a.$$('[data-act=day]').map(T);
  assert.equal(chips.filter((t) => /Hoy/.test(t)).length, 1); assert.match(T(a.$('[data-act=day].on')), /Hoy/);
  assert.match(T(a.$('#body')), /Space Mountain/); assert.deepEqual(a.errs, []);
});
await prueba('manifest con el código del plan compartido (ícono de iPhone)', async () => {
  const env = { ASSETS: { fetch: async () => new Response(readFileSync(join(here, '../public/manifest.webmanifest'), 'utf8')) } };
  const m = await (await pedir(env, '/api/manifest?s=9t4a6g')).json();
  assert.equal(m.start_url, '/?s=9T4A6G'); assert.equal(m.icons[0].src, '/icon-192.png'); assert.equal(m.display, 'standalone');
  assert.equal((await (await pedir(env, '/api/manifest?s=<x>')).json()).start_url, '/');
  const ck = (ua) => worker.fetch(new Request('https://app.test/api/manifest', { headers: { cookie: 'a=1; pj_s=9T4A6G', 'user-agent': ua } }), env).then((r) => r.json());
  assert.equal((await ck('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0)')).start_url, '/?s=9T4A6G'); assert.equal((await ck('Mozilla/5.0 (Linux; Android 16)')).start_url, '/');
});
await prueba('notificación cuando reabre una atracción que había cerrado por falla (una vez por falla)', async () => {
  const P = '1c84a229-8862-4648-9c71-378ddd2c7693', E = '00000000-0000-4000-8000-000000000001', ep = 'https://fcm.googleapis.com/fcm/send/abc';
  const av = new Avisos({ storage: almacen() }, {}); let envios = 0, estado = 'OPERATING'; av.send = async () => { envios++; return 201; }; av.vapid = async () => ({ pub: 'x' });
  const real = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ liveData: [{ id: E, status: estado }] }));
  const sub = () => av.fetch(new Request('https://avisos/sub', { method: 'POST', body: JSON.stringify({ endpoint: ep, alerts: [], evs: [], reop: [{ park: P, eid: E, name: 'Expedition Everest' }] }) }));
  const msgs = async () => (await (await av.fetch(new Request('https://avisos/msg', { method: 'POST', body: JSON.stringify({ endpoint: ep }) }))).json()).msgs;
  try {
    await sub(); assert.ok(await av.state.storage.getAlarm(), 'queda programado el chequeo');
    await av.alarm(); assert.equal(envios, 0, 'abierta desde el principio: no avisa');
    estado = 'DOWN'; await av.alarm(); assert.equal(envios, 0);
    await sub(); // el celu vuelve a sincronizar: no se pierde que estaba con falla
    estado = 'OPERATING'; await av.alarm(); assert.equal(envios, 1);
    assert.match((await msgs())[0].title, /Reabrió Expedition Everest/);
    await av.alarm(); assert.equal(envios, 1, 'no repite');
    estado = 'DOWN'; await av.alarm(); estado = 'CLOSED'; await av.alarm(); estado = 'OPERATING'; await av.alarm();
    assert.equal(envios, 1, 'si cerró por el fin del día, al abrir a la mañana no avisa');
    // Al día siguiente, sin abrir la app: no sigue vigilando lo de ayer ni muestra avisos viejos que no llegaron.
    estado = 'DOWN'; await av.alarm();
    const k = [...(await av.state.storage.list({ prefix: 's:' })).keys()][0], s = await av.state.storage.get(k);
    s.upd -= 26 * 3600e3; s.alerts = [{ park: P, eid: E, name: 'Expedition Everest', th: 60 }]; s.pend = [{ title: 'viejo', t: Date.now() - 3600e3 }]; await av.state.storage.put(k, s);
    estado = 'OPERATING'; await av.alarm();
    assert.equal(envios, 1, 'ni reapertura ni fila de un plan de ayer');
    const d = await av.state.storage.get(k); assert.deepEqual([d.alerts, d.reop], [[], []]);
    assert.deepEqual(await msgs(), [], 'los pendientes de hace más de 20 minutos no se muestran');
  } finally { globalThis.fetch = real; }
  const r = await pedir(entorno({ AVISOS: { idFromName: (n) => n, get: () => ({ fetch: async (u, o) => new Response(o.body) }) } }), '/api/push/sub', { method: 'POST', body: { endpoint: ep, reop: [{ park: P, eid: E, name: 'X' }, { park: 'malo', eid: E }] } });
  assert.equal((await r.json()).reop.length, 1, 'solo acepta identificadores válidos');
});
await prueba('lo que no es /api va a los archivos de la app', async () => assert.equal(await (await pedir(entorno(), '/')).text(), 'asset'));

console.log('App');
await prueba('usuario nuevo: arranque guiado de parque y día', async () => {
  const a = await abrir();
  assert.match(T(a.$('#cbox')), /Armemos tu día/);
  a.click(a.$$('[data-act=obpark]').find((e) => /EPCOT/.test(T(e))));
  a.click(a.$(`[data-act=obdate][data-d="${HOY}"]`));
  if (a.$('[data-act=obnogeo]')) a.click(a.$('[data-act=obnogeo]'));
  a.click(a.$('[data-act=obrides]'));
  const d = a.plan().days[0]; assert.equal(d.park, 'ep'); assert.equal(d.date, HOY); assert.deepEqual(d.parks, ['ep']);
  assert.deepEqual(a.errs, []);
});
await prueba('sumar al plan, marcar hecha y verla en verde; el plan queda guardado', async () => {
  const a = await abrir(dia({}));
  a.click(a.$('[data-v=rides]'));
  a.click(a.$('.padd[data-id="mk__space-mountain"]'));
  assert.match(T(a.$('.padd[data-id="mk__space-mountain"]')), /En plan/);
  a.click(a.$('.rhead[data-id="mk__space-mountain"]')); a.click(a.$('.ride.open [data-act=done]'));
  const fila = a.$('.rhead[data-id="mk__space-mountain"]').closest('.ride');
  assert.ok(fila.classList.contains('dn')); assert.ok(fila.querySelector('.okm'));
  a.click(a.$('[data-v=plan]'));
  assert.match(T(a.$$('h3').find((e) => /hechas/.test(T(e)))), /\(1\)/);
  assert.equal(a.plan().days[0].done['mk__space-mountain'].n, 1);
  assert.equal(a.$$('.fx i').length, 16, 'estrellitas al marcar como hecha');
  assert.ok(JSON.parse(a.w.localStorage.getItem('pj_loc_v3')).m['mk__haunted-mansion'], 'si la fuente la da como show, igual tiene «Cómo llegar»');
  assert.deepEqual(a.errs, []);
});
await prueba('«¿Qué hago ahora?» no sugiere lo reservado con Lightning Lane y ordena por menor espera', async () => {
  const a = await abrir(dia({ 'mk__mad-tea-party': { time: '', ll: true }, 'mk__haunted-mansion': { time: tt(N + 90), ll: true } }));
  const s = a.$$('.nowc .sgr b').map(T);
  assert.ok(s.length > 0); assert.ok(!s.includes('Mad Tea Party')); assert.ok(!s.includes('Haunted Mansion'));
  assert.equal(s[0], 'Jungle Cruise');
  a.click(a.$('.nowc .sgr [data-act=done]'));
  assert.ok(!a.$$('.nowc .sgr b').map(T).includes('Jungle Cruise'), 'la hecha tiene que salir de las sugerencias');
  assert.match(T(a.$('.pc.dn')), /fuera del plan/);
  assert.deepEqual(a.errs, []);
});
await prueba('«¿Qué hago ahora?» tiene en cuenta cuánto dura cada atracción', async () => {
  // 40 min hasta el Lightning Lane: Jungle Cruise (25 de fila + 11 de paseo + 5 de vuelta) ya no entra; Mad Tea Party sí
  const a = await abrir(dia({ 'mk__haunted-mansion': { time: tt(N + 40), ll: true } }));
  const s = a.$$('.nowc .sgr b').map(T);
  assert.ok(s.includes('Mad Tea Party')); assert.ok(!s.includes('Jungle Cruise'));
  assert.match(T(a.$('.nowc .sgr .sub')), /dura ~5 min/);
});
await prueba('Lightning Lane abierta pero la atracción con falla: un solo mensaje, sin mandarte ahí', async () => {
  const a = await abrir(dia({ 'mk__space-mountain': { time: tt(N - 10), end: tt(N + 30), ll: true } }));
  assert.match(T(a.$('.nowc')), /Andá a Space Mountain/);
  CAIDAS.add('Space Mountain'); let b; try { b = await abrir(dia({ 'mk__space-mountain': { time: tt(N - 10), end: tt(N + 30), ll: true } })); } finally { CAIDAS.clear(); }
  const now = T(b.$('.nowc')); a.$$ = b.$$; a.$ = b.$; a.errs = b.errs;
  assert.doesNotMatch(now, /Andá a/); assert.match(now, /Space Mountain está cerrada por falla ahora/); assert.match(now, /Mientras tanto/); assert.match(now, /Mad Tea Party/);
  assert.equal(a.$$('#alerts .al').filter((e) => /Space Mountain/.test(T(e))).length, 0);
  assert.ok(!a.$('.warn') || !/Space Mountain figura cerrada/.test(T(a.$('.warn'))));
  b.click(b.$('[data-v=rides]'));
  const arriba = b.$$('#alerts .al').map(T).join(' | ');
  assert.match(arriba, /Space Mountain está cerrada por falla\. Tu Lightning Lane es hasta las/); assert.doesNotMatch(arriba, /está abierta/);
  assert.ok(!b.$$('#alerts .al').some((e) => /Space Mountain/.test(T(e)) && e.querySelector('a')), 'sin botón «Ir»');
  assert.deepEqual(a.errs, []);
});
await prueba('avisos de Lightning Lane y regla de Tier 1 solo antes de usar la primera', async () => {
  const items = { 'mk__big-thunder-mountain-railroad': { time: '09:00', ll: true }, 'mk__space-mountain': { time: tt(N + 20), end: tt(N + 80), ll: true } };
  const a = await abrir(dia(items));
  assert.equal(T(a.$('#alerts')).split('Lightning Lane de Space Mountain').length, 2, 'la próxima Lightning Lane se nombra una sola vez');
  assert.equal(a.$$('#alerts .al').filter((e) => /Space Mountain/.test(T(e))).length, 0, 'sin cartel repetido arriba');
  assert.match(T(a.$('.warn')), /Tier 1/);
  const b = await abrir(dia(items, { done: { 'mk__big-thunder-mountain-railroad': { n: 1, t: '09:10' } } }));
  assert.equal(b.$('.warn'), null);
  assert.match(T(b.$('.pc.dn .pt')), /Lightning Lane de las 09:00/);
});
await prueba('día con dos parques: cambio de parque, selector y pregunta de ubicación', async () => {
  const a = await abrir(dia({ 'mk__haunted-mansion': { time: tt(N - 100), ll: true }, 'ep__test-track': { time: tt(N + 30), end: tt(N + 90), ll: true } }));
  assert.match(T(a.$('.chip.on')), /🏰🌐/);
  assert.ok(a.$$('.pdiv').some((e) => /Cambio a .*EPCOT/.test(T(e))));
  assert.match(T(a.$('#alerts')), /¿Ya estás en ese parque\?/);
  a.click(a.$('[data-act=atyes]'));
  a.click(a.$('[data-v=rides]'));
  assert.equal(a.$$('.pk').length, 2); assert.match(T(a.$('.pk.on')), /EPCOT/);
  assert.deepEqual(a.errs, []);
});
await prueba('filtros, orden e intensidad', async () => {
  const a = await abrir(dia({}));
  a.click(a.$('[data-v=rides]'));
  assert.equal(a.$('#sortsel').value, 'rec');
  a.$('#sortsel').value = 'waitmax'; a.$('#sortsel').dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.equal(T(a.$('.ride .rtxt b')), 'TRON Lightcycle / Run');
  assert.match(T(a.$('.ride .sub')), /dura ~6 min/); assert.match(T(a.$('.ride .w')), /Fila 70 min/);
  assert.match(T(a.$('.ride .bi3')), /Fuerte/);
  a.click(a.$('[data-act=filters]')); a.click(a.$('.frow[data-k=calm]')); a.click(a.$('[data-act=mclose]'));
  assert.equal(a.$$('.ride .bi3').length, 0); assert.match(T(a.$('[data-act=filters]')), /1/);
  const nombres = () => a.$$('.ride .rtxt b').map(T);
  a.click(a.$('[data-act=filters]')); a.click(a.$('[data-act=kind][data-k=show]'));
  assert.ok(nombres().includes('The Hall of Presidents')); assert.ok(!nombres().includes('Jungle Cruise'));
  a.click(a.$('[data-act=kind][data-k=ride]'));
  assert.ok(nombres().includes('Jungle Cruise')); assert.ok(!nombres().includes('The Hall of Presidents'));
  a.click(a.$('[data-act=filtclr]')); assert.ok(nombres().includes('The Hall of Presidents') && nombres().includes('Space Mountain'));
});
await prueba('shows del día: horario, dónde es y se suma al plan', async () => {
  if (N + 80 >= 1440) { console.log('      (omitida: a esta hora el show de prueba cruza la medianoche)'); return; }
  const a = await abrir(dia({}));
  a.click(a.$('[data-v=rides]')); a.click(a.$('[data-act=shows]'));
  const s = a.$$('.shw').map(T);
  assert.equal(s.length, 1, 'los encuentros con personajes no van acá');
  assert.match(s[0], /Happily Ever After/); assert.match(s[0], /Fantasyland · al lado de Mad Tea Party/); assert.match(s[0], /Ir/); assert.match(s[0], /dura ~18 min/);
  a.click(a.$('.shw .tchip')); a.click(a.$('[data-v=plan]'));
  assert.match(T(a.$$('.card').find((e) => /Shows y desfiles/.test(T(e)))), /Happily Ever After.*dura ~18 min.*Fantasyland/);
  assert.equal(a.plan().days[0].xs[Object.keys(a.plan().days[0].xs)[0]].e, tt(N + 78));
  a.click(a.$('[data-act=xdone]'));
  assert.equal(a.plan().days[0].xs[Object.keys(a.plan().days[0].xs)[0]].d, 1); assert.match(T(a.$('.sgr.vis')), /Visto/);
  assert.ok(a.$('.sgr.vis .pdone.on'));
  const h3 = a.$$('h3').find((e) => /Ya hechas/.test(T(e)));
  assert.match(T(h3), /\(1\)/, 'el show visto cuenta entre las hechas');
  assert.ok(h3.compareDocumentPosition(a.$('.sgr.vis')) & 4, 'el show visto queda debajo de «Ya hechas»');
  assert.ok(!a.$$('.card h2').some((e) => T(e) === '🎆 Shows y desfiles'), 'ya no queda arriba como pendiente');
  a.click(a.$('#syb')); a.click(a.$('[data-act=resumen]')); await wait(40);
  assert.match(a.w.__clip.at(-1), /Shows que vimos: Happily Ever After/);
  assert.deepEqual(a.errs, []);
});
await prueba('pronóstico por hora: sirve de referencia para mañana y acomoda las horas sin pisar el Lightning Lane', async () => {
  const a = await abrir(dia({ 'mk__mad-tea-party': { time: '', ll: false }, 'mk__haunted-mansion': { time: '', ll: false }, 'mk__space-mountain': { time: '10:00', end: '11:00', ll: true } }, { date: MAN }));
  assert.match(T(a.$$('.card').find((e) => /Acomodar por las filas/.test(T(e)))), /Tenés 2 sin hora/);
  a.click(a.$('[data-act=fcauto]'));
  const it = a.plan().days[0].items;
  assert.equal(it['mk__haunted-mansion'].time, '09:00', 'las 10 están ocupadas por el Lightning Lane');
  assert.equal(it['mk__mad-tea-party'].time, '08:00'); assert.equal(it['mk__space-mountain'].time, '10:00');
  assert.ok(!a.$('[data-act=fcauto]'));
  assert.match(T(a.$('#body')), /~10 min de fila a esa hora/); assert.match(T(a.$('#body')), /~35 min/); assert.match(T(a.$('#body')), /pronóstico por hora/);
  a.click(a.$('[data-v=rides]'));
  const notas = a.$$('.pnote').map(T).join(' | ');
  assert.match(notas, /Planificando el .*abre 08:00 y cierra 22:00.*La traen 2 atracciones/);
  assert.match(notas, /Evento especial en Magic Kingdom · 19:30 a 00:30.*cierra para el público general a las 22:00.*entrada aparte/);
  assert.equal(a.$$('.pnote').filter((e) => /Evento especial/.test(T(e))).length, 1, 'el ingreso temprano no cuenta como evento');
  const fila = a.$$('.ride').find((e) => /Mad Tea Party/.test(T(e)));
  assert.equal(fila.querySelectorAll('.fcm i').length, 5); assert.doesNotMatch(T(fila), /Fila 5 min/, 'no muestra la espera de ahora en otro día');
  assert.match(T(fila), /Menos fila 8 h · ~10 min/);
  a.click(fila.querySelector('[data-act=open]'));
  const fc = a.$('.fc'); assert.equal(fc.querySelectorAll('.fcc').length, 5);
  assert.match(T(a.$('select[data-act=time]')), /09:00 · ~15 min/); assert.match(T(fc), /Más fila: 12 h · ~40 min/); assert.match(T(fc), /Referencia: el pronóstico del/);
  assert.ok(!a.$$('.ride').some((e) => /Space Mountain/.test(T(e)) && /Menos fila/.test(T(e))), 'sin pronóstico no se inventa');
  assert.ok(JSON.parse(a.w.localStorage.getItem('pj_fc_v1')).mk.r['mk__haunted-mansion']);
  if (HOY <= '2026-12-17') assert.equal(Object.keys(JSON.parse(a.w.localStorage.getItem('pj_fc_v1')).hs.r).length, 7, 'respaldo de Hollywood Studios: los 7 nombres se reconocen');
  assert.deepEqual(a.errs, []);
});
await prueba('capturas: reconoce lo que ya estaba aunque la fecha se lea mal e ignora restaurantes', async () => {
  const leer = { ok: true, fecha: { dia: 31, mes: 12 }, reservas: [
    { nombre: 'Under the Sea - Journey of The Little Mermaid', tipo: 'atraccion', lightning: true, inicio: '17:15', fin: '18:15' },
    { nombre: 'Space Mountain', tipo: 'atraccion', lightning: true, inicio: '17:55', fin: '18:55' },
    { nombre: 'Be Our Guest Lunch', tipo: 'restaurante', lightning: false, inicio: '12:45', fin: null }] };
  const a = await abrir({ ...dia({ 'mk__space-mountain': { time: '17:55', end: '18:55', ll: true } }), pj_capok_v1: '1' }, { leer });
  const f = new a.w.File([Buffer.from('/9j/4AAQSkZJRg==', 'base64')], 'c.jpg', { type: 'image/jpeg' });
  Object.defineProperty(a.$('#capfile'), 'files', { value: [f], configurable: true });
  a.$('#capfile').dispatchEvent(new a.w.Event('change', { bubbles: true }));
  await wait(900);
  assert.match(T(a.$('#cbox')), /1 ya estaba en tu plan/); assert.match(T(a.$('#cbox')), /restaurante/i);
  a.click(a.$('[data-act=capok]'));
  const p = a.plan(); assert.equal(p.days.length, 1); assert.equal(Object.keys(p.days[0].items).length, 2);
  assert.deepEqual(a.errs, []);
});
await prueba('ícono de inicio con el código: una app vacía se une sola al plan compartido', async () => {
  const env = entorno();
  const a = await abrir(dia({ 'mk__space-mountain': { time: '12:25', ll: true } }), { env });
  a.click(a.$('#syb')); a.click(a.$('[data-act=sala2]')); a.click(a.$('[data-act=synew]')); await wait(400);
  const code = JSON.parse(a.w.localStorage.getItem('pj_sala_v1')).code;
  const b = await abrir({}, { env, hash: '?s=' + code }); await wait(900);
  assert.equal(JSON.parse(b.w.localStorage.getItem('pj_sala_v1')).code, code);
  assert.ok(b.plan().days.some((d) => d.items['mk__space-mountain']), 've lo mismo que el otro celu');
  assert.ok(!b.$('[data-act=syjoinok]'), 'sin cartel de invitación'); assert.deepEqual(b.errs, []);
  assert.match(a.d.cookie, new RegExp('pj_s=' + code), 'el código queda en una cookie');
  const n = await abrir({}, { env }); assert.match(T(n.$('#cbox')), /Ya te compartieron un plan/);
  n.$('#syin').value = code.toLowerCase(); n.click(n.$('[data-act=syjoin]')); await wait(900);
  assert.equal(JSON.parse(n.w.localStorage.getItem('pj_sala_v1')).code, code, 'app vacía: se une con el código desde la primera pantalla');
  assert.ok(n.plan().days.some((d) => d.items['mk__space-mountain'])); assert.equal(n.w.localStorage.getItem('pj_ob_v1'), '1'); assert.deepEqual(n.errs, []);
  const c = await abrir({}, { env, cookie: 'pj_s=' + code }); await wait(900);
  assert.equal(JSON.parse(c.w.localStorage.getItem('pj_sala_v1')).code, code, 'con solo la cookie también se une');
  c.click(c.$('#syb')); const salir = c.$('[data-act=syleave]') || c.$('[data-act=syleave2]');
  if (salir) { c.click(salir); assert.equal(c.w.localStorage.getItem('pj_sno_v1'), code); }
});
await prueba('plan en vivo entre dos celus: se fusionan cambios hechos a la vez', async () => {
  const env = entorno();
  const a = await abrir(dia({ 'mk__space-mountain': { time: '12:25', ll: true } }), { env });
  a.click(a.$('#syb')); a.click(a.$('[data-act=sala2]')); a.click(a.$('[data-act=synew]')); await wait(400);
  const code = JSON.parse(a.w.localStorage.getItem('pj_sala_v1')).code;
  const b = await abrir(dia({ 'mk__mad-tea-party': { time: '15:00', ll: false } }), { env, hash: '#s=' + code });
  b.click(b.$('[data-act=syjoinok]')); await wait(900); a.ver(); await wait(600);
  a.click(a.$('[data-act=mclose]') || a.$('#syb'));
  a.click(a.$('.pdone[data-id="mk__space-mountain"]'));
  b.click(b.$('[data-v=rides]')); b.click(b.$('.padd[data-id="mk__haunted-mansion"]'));
  await wait(1500); a.ver(); b.ver(); await wait(900); a.ver(); await wait(600);
  const ver = (x) => JSON.stringify(x.plan().days.map((d) => [Object.keys(d.items).sort(), Object.keys(d.done || {}).sort()]));
  assert.equal(ver(a), ver(b));
  assert.equal(Object.keys(a.plan().days[0].items).length, 3); assert.equal(a.plan().days[0].done['mk__space-mountain'].n, 1);
  assert.deepEqual([...a.errs, ...b.errs], []);
});
await prueba('al refrescar se vuelve a la misma pantalla, orden y filtros', async () => {
  const a = await abrir(dia({ 'mk__space-mountain': { time: '', ll: false } }));
  a.click(a.$('[data-v=rides]'));
  a.$('#sortsel').value = 'waitmax'; a.$('#sortsel').dispatchEvent(new a.w.Event('change', { bubbles: true }));
  a.click(a.$('[data-act=filters]')); a.click(a.$('[data-act=kind][data-k=ride]')); a.click(a.$('[data-act=mclose]'));
  a.w.dispatchEvent(new a.w.Event('pagehide'));
  const ui = a.w.sessionStorage.getItem('pj_ui_v1');
  const b = await abrir({ ...dia({ 'mk__space-mountain': { time: '', ll: false } }) }, { sesion: { pj_ui_v1: ui } });
  assert.match(T(b.$('.ntab.on')), /Atracciones/); assert.equal(b.$('#sortsel').value, 'waitmax');
  assert.match(T(b.$('[data-act=filters]')), /1/); assert.equal(T(b.$('.ride .rtxt b')), 'TRON Lightcycle / Run');
  const c = await abrir(dia({}));
  assert.match(T(c.$('.ntab.on')), /Mi plan/, 'sin refresco previo arranca en Mi plan');
});
await prueba('la barra de días se centra en el día elegido y no vuelve al primero al refrescar', async () => {
  const dias = [0, 1, 2, 3, 4].map((i) => ({ id: 'd' + i, park: 'mk', date: new Date(Date.parse(HOY + 'T12:00:00Z') + (i - 3) * 864e5).toISOString().slice(0, 10), items: {} }));
  const a = await abrir({ pj_ob_v1: '1', pj_disney_v1: { days: dias, cur: 'd0' } });
  const bar = a.$('#daybar'), P = a.w.HTMLElement.prototype; // jsdom no calcula layout: se simula (barra de 300 px, botones de 100 px cada 110)
  Object.defineProperty(bar, 'clientWidth', { value: 300, configurable: true });
  Object.defineProperty(P, 'offsetWidth', { value: 100, configurable: true });
  const izq = (el) => { const i = [...bar.children].indexOf(el); return { left: i * 110 - bar.scrollLeft, right: 0, top: 0, bottom: 0, width: 100, height: 44 }; };
  P.getBoundingClientRect = function () { return this === bar ? { left: 0, right: 300, top: 0, bottom: 44, width: 300, height: 44 } : izq(this); };
  a.click(a.$('[data-day=d4]'));
  assert.equal(a.$('[data-act=day].on').dataset.day, 'd4'); assert.equal(bar.scrollLeft, 340, 'el día elegido queda en el medio');
  bar.scrollLeft = 77; a.ver(); assert.equal(bar.scrollLeft, 77, 'si el día no cambió, se respeta dónde dejó la barra');
  a.click(a.$('[data-day=d2]')); assert.equal(bar.scrollLeft, 120); assert.deepEqual(a.errs, []);
});
await prueba('compartir: mensaje para WhatsApp con el plan', async () => {
  const a = await abrir(dia({ 'mk__space-mountain': { time: '12:25', end: '13:25', ll: true } }));
  a.click(a.$('#syb')); a.click(a.$('[data-act=copy]')); await wait(40);
  assert.match(a.w.__clip.at(-1), /Magic Kingdom/); assert.match(a.w.__clip.at(-1), /12:25–13:25 · Space Mountain/);
});

await prueba('demo: guía y arranque desde cero, captura de ejemplo, y no toca lo guardado ni usa el servidor', async () => {
  const a = await abrir(dia({ 'mk__haunted-mansion': { time: '10:00', ll: false } }), { hash: '?demo' });
  const foto = () => JSON.stringify(Object.keys(a.w.localStorage).sort().map((k) => [k, a.w.localStorage.getItem(k)]));
  const antes = foto(), pedidos = [], f = a.w.fetch;
  assert.match(antes, /haunted-mansion/);
  a.w.fetch = (u, o) => { pedidos.push(String(u)); return f(u, o); };
  assert.match(T(a.$('#cbox')), /Cómo funciona · 1 de 8/); assert.match(T(a.$('#clock')), /10:4\d/);
  for (let i = 0; i < 7; i++) a.click(a.$('#cbox .btn:not(.ghost)'));
  a.click(a.$('[data-act=guiafin]')); assert.match(T(a.$('#cbox')), /Paso 1 de 4/);
  a.click(a.$('[data-act=obpark][data-park=mk]')); a.click(a.$('[data-act=obdate]'));
  if (a.$('[data-act=obnogeo]')) a.click(a.$('[data-act=obnogeo]'));
  a.click(a.$('[data-act=obcap]')); await wait(1900);
  assert.match(T(a.$('#cbox')), /Space Mountain/); a.click(a.$('[data-act=capok]')); await wait(300);
  assert.equal(a.$$('.pc').length, 3); assert.match(T(a.$('#alerts')), /hasta tu Lightning Lane de Space Mountain/);
  a.click(a.$('#syb')); a.click(a.$('[data-act=sala2]')); a.click(a.$('[data-act=synew]')); await wait(400);
  assert.match(T(a.$('#cbox')), /DEM2QX/);
  assert.equal(foto(), antes); assert.equal(a.w.document.cookie, '');
  assert.deepEqual(pedidos.filter((u) => u.includes('/api/')), []); assert.deepEqual(a.errs, []);
});
await prueba('sin ?demo no aparece nada de la demo', async () => {
  const a = await abrir({}); assert.equal(a.$('.demob'), null); assert.match(T(a.$('#cbox')), /Paso 1 de 4/);
});

console.log(`\n${ok} pruebas bien` + (fallas.length ? `, ${fallas.length} con problemas: ${fallas.join(' | ')}` : ''));
process.exit(fallas.length ? 1 : 0);
