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
