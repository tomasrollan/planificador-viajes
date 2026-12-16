// Arma public/index.html a partir de src/ (plantilla + estilos + módulos JS en orden alfabético).
// Uso: node build.mjs          → escribe public/index.html
//      node build.mjs --check  → falla si public/index.html no coincide con src/ (para las pruebas)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
export function armar() {
  const tpl = readFileSync(join(src, 'index.html'), 'utf8');
  const css = readFileSync(join(src, 'estilos.css'), 'utf8');
  const js = readdirSync(join(src, 'js')).filter((f) => f.endsWith('.js')).sort().map((f) => readFileSync(join(src, 'js', f), 'utf8')).join('');
  if (!tpl.includes('/*@@CSS@@*/') || !tpl.includes('/*@@JS@@*/')) throw new Error('La plantilla no tiene los marcadores');
  return tpl.replace('/*@@CSS@@*/', () => css).replace('/*@@JS@@*/', () => js);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(here, 'public', 'index.html');
  const nuevo = armar();
  if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8') !== nuevo) { console.error('public/index.html no coincide con src/. Corré: node static/juegos/build.mjs'); process.exit(1); }
    console.log('ok: public/index.html coincide con src/');
  } else { writeFileSync(out, nuevo); console.log('ok: public/index.html (' + Math.round(nuevo.length / 1024) + ' KB)'); }
}
