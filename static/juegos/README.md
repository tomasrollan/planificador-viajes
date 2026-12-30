# Planificador de juegos (prueba)

Página única (sin build) para organizar el día en los parques de Disney World: atracciones por parque y zona,
hora, Lightning Lane, esperas y ventanas en vivo (themeparks.wiki), fotos de Wikipedia y mensaje para WhatsApp.
Se instala como app (PWA) en iOS y Android.

- `public/`: lo que se publica (index.html, manifest, service worker, íconos).
- `wrangler.jsonc`: Worker aparte `planificador-juegos`, pensado para compartir el link sin Cloudflare Access.

## Publicarlo como Worker aparte (una vez)
En el panel de Cloudflare: Workers y Pages → Crear → Importar un repositorio → `planificador-viajes`.
- Nombre del proyecto: `planificador-juegos`
- Directorio raíz: `static/juegos`
- Comando de build: (vacío) · Comando de deploy: `npx wrangler deploy`

Queda en `https://planificador-juegos.marktubetest.workers.dev/`. No activar Cloudflare Access en ese Worker si se
quiere compartir el link.

## Datos
Las atracciones y categorías de Lightning Lane están dentro de `public/index.html` (revisadas el 16/12/2026) y cambian
seguido. Las esperas y ventanas llegan en vivo; las fotos se piden a Wikipedia al abrir (guardadas 7 días en el equipo).


## Cargar reservas desde una captura (Workers AI)

El Worker (`worker.js`) sirve la app y expone `POST /api/leer`: recibe una captura de «Mis planes»
de la app de Disney (data URL, máx. ~1,8 MB), la lee con Workers AI y devuelve las reservas en JSON.

- **Sin claves:** usa el binding `AI` de `wrangler.jsonc` (se factura en la cuenta de Cloudflare). No hay secretos en el repo.
- **Modelo:** `@cf/qwen/qwen3.8-27b` (con 2 reintentos y `@cf/moondream/moondream3.1-9B-A2B` de respaldo). Si falla, la respuesta trae un `detalle` para depurar.
- **Protección:** solo mismo origen, tope de tamaño y límite de 8 pedidos por minuto por IP (binding `LIMITER`).
- **La foto no se guarda:** se lee y se descarta.
- **En la app:** solo se cargan atracciones; restaurantes, shows y otras reservas se ignoran. Suma las nuevas, nunca borra,
  y si una atracción ya cargada vuelve con otro horario pregunta antes de actualizarla (con «Deshacer»).
- Solo anda en el Worker `planificador-juegos`; en el Worker principal (detrás de Access) no existe `/api/leer`.

## Plan compartido en vivo (`/api/sala`)

- Varios celus ven y editan el mismo plan. Cada plan compartido tiene un código de 6 caracteres y vive en un Durable Object (`Sala`, con SQLite, plan gratis). Sin claves ni base de datos aparte: se crea solo con `wrangler deploy` (ver `migrations` en `wrangler.jsonc`).
- `POST /api/sala` crea, `GET /api/sala/CODIGO?v=N` lee (responde `same` si no cambió) y `PUT /api/sala/CODIGO` guarda con control de versión: si otro celu guardó antes, devuelve 409 con el plan actual y el celu vuelve a fusionar.
- La fusión se hace en el celu, dato por dato (atracciones, hechas, imperdibles, avisos, shows), así dos personas pueden tocar cosas distintas a la vez sin pisarse. Sin señal, los cambios quedan en el celu y se mandan al volver.
- Quien tiene el código puede ver y editar. Se borra solo a los 60 días sin cambios. Límite: 90 pedidos por minuto por IP.
- Solo funciona en el Worker `planificador-juegos` (no en la copia dentro de `planificador-viajes`).

## Notificaciones al celu (`/api/push/*`) y presencia

- Web Push sin servicios externos: el Durable Object `Avisos` guarda las suscripciones y genera sus propias claves VAPID la primera vez (quedan en su almacenamiento, no en el repo ni en variables).
- El celu manda qué vigilar: filas con umbral (por id de themeparks.wiki) y horarios (15 min antes y al inicio de cada Lightning Lane, 20 min antes de cada show). `Avisos` revisa cada 2 minutos mientras haya filas que vigilar, o justo a la hora si solo hay horarios, y manda un push vacío; el service worker pide el texto a `/api/push/msg`.
- Las suscripciones sin actividad se borran a las 36 horas; las que el navegador dio de baja (404/410), al instante.
- En iPhone solo funciona con la app agregada a la pantalla de inicio (iOS 16.4 o más).
- Presencia: `GET /api/sala/CODIGO` acepta `c` (id del celu) y `n` (nombre opcional) y devuelve `others`: quiénes pidieron el plan en los últimos 30 segundos. Solo en memoria.

## Caminata real (`/api/ruta`)

- Con la ubicación activada, la app pide la distancia y el tiempo a pie por los senderos desde donde estás hasta las atracciones del parque. El Worker consulta el servicio de rutas de OpenStreetMap que mantiene FOSSGIS (`routing.openstreetmap.de`, perfil a pie): sin clave, con atribución, máximo un pedido por segundo y sin uso intensivo.
- Solo acepta puntos dentro de la zona de Walt Disney World, redondea el origen a unos 50 m y guarda cada respuesta 2 minutos. Si el servicio no responde, la app vuelve a la línea recta.
- A los minutos se les suma un 20 % por la gente. Para producción con muchos usuarios habría que contratar un servicio de rutas propio.

## Versión demo (`/?demo`)

- Link para mostrar la app: siempre arranca como la primera vez, con la guía «Cómo funciona», los 4 pasos de inicio y un menú para abrir cada ventana.
- Esperas, horarios, ubicación, lectura de capturas y plan compartido son de ejemplo. Siempre arranca a las 10:40 de Orlando.
- No lee ni escribe lo guardado en el celu y no llama a `/api/*`. Solo salen a internet las ubicaciones de las atracciones y las fotos.
- Está en `src/js/00-demo.js`: tapa `localStorage`, `sessionStorage`, `Date` y `fetch` dentro de la app cuando la dirección trae `?demo`.

## Cómo está organizado el código

- `src/index.html` es la plantilla; `src/estilos.css`, los estilos; `src/js/*.js`, los módulos de la app en orden (datos del parque, esperas y fotos, ubicación, estado y guardado, hechas, «¿qué hago ahora?» y avisos, plan en vivo, notificaciones, varios parques, texto del plan, filas, día y filtros, arranque, pantallas, eventos, capturas, inicio).
- `node static/juegos/build.mjs` arma `public/index.html`, que es lo que publica Cloudflare. **No editar `public/index.html` a mano**: se edita en `src/` y se arma. `npm run build` ya lo hace.
- `worker.js` reparte los pedidos; la lógica está en `worker/` (`capturas.js`, `sala.js`, `avisos.js`, `ruta.js`, `comun.js`).
- `npm run test:juegos` corre las pruebas de `tests/run.mjs`: armado, Worker y recorridos de la app, incluido el plan en vivo entre dos celus contra el Worker real con almacenamiento en memoria. `npm test` las incluye. Correrlas antes de cada publicación.
