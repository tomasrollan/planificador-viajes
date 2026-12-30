// Demo pública (npm run build:demo): sin login, sin nube y sin guardar nada.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../../dist-demo/index.html'),'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ok=(c,m)=>{console.log((c?'OK  ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{
const calls=[],errs=[];
const boot=url=>new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url,beforeParse(w){w.CLOUD_FORCE=true;w.fetch=u=>{calls.push(u);return Promise.reject(new Error('red'))};w.scrollTo=()=>{};w.HTMLElement.prototype.scrollBy=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.addEventListener('error',e=>errs.push(e.message))}});
ok(!/supabase\.co|sb_publishable/.test(html),'el archivo no lleva la dirección ni la clave de la nube');
let w=boot('https://demo.test/?notour').window,d=w.document;await sleep(500);
const app=()=>d.querySelector('#app').textContent;
ok(!d.querySelector('#cl-email')&&/Familia Rodríguez/.test(app())&&/Agencia Demo/.test(app()),'abre directo en el panel con datos de ejemplo');
ok(!/Agus Natrone/.test(app()),'no aparece la agencia real');
ok(!d.querySelector('[data-cl-demoexit]')&&!!d.querySelector('[data-cl-demoreset]'),'se puede restablecer y no hay botón para salir');
d.querySelector('[data-settings]').click();await sleep(50);d.querySelector('#st-name').value='Cambiado';d.querySelector('[data-savesettings]').click();await sleep(100);
ok(/Cambiado/.test(app()),'se puede editar');
ok(!/Cambiado/.test(JSON.stringify(Object.assign({},w.localStorage))),'los cambios no se guardan en el navegador');
d.querySelector('[data-cl-demoreset]').click();await sleep(100);ok(!/Cambiado/.test(app())&&/Agencia Demo/.test(app()),'«Restablecer demo» vuelve a los datos iniciales');
w.close();
w=boot('https://demo.test/?notour#portal-rodriguez-7k2m9').window;d=w.document;await sleep(500);
ok(!!d.querySelector('#pin'),'el link del cliente abre su portal y pide el PIN');w.close();
ok(!calls.length,'nunca llama a la red');ok(!errs.length,'sin errores '+errs.join(' | '));
})();
