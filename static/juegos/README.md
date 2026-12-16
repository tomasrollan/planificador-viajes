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
