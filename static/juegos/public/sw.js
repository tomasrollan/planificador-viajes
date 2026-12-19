/* Guarda la app para que abra sin señal o con poca señal. Las esperas en vivo y las fotos siguen necesitando internet. */
var C='pj-juegos-v63';
var SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','badge-96.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(C).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
/* Primero la red (para tener siempre la última versión), pero si tarda más de 3 s se usa la copia guardada. */
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.indexOf('/api/')===0)return;
  e.respondWith(new Promise(function(resolve){
    var done=false,cached=caches.match(e.request).then(function(m){return m||caches.match('./')});
    var t=setTimeout(function(){cached.then(function(m){if(m&&!done){done=true;resolve(m)}})},3000);
    fetch(e.request).then(function(r){
      if(r&&r.ok&&r.type==='basic'){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)})}
      clearTimeout(t);if(!done){done=true;resolve(r)}
    }).catch(function(){
      clearTimeout(t);cached.then(function(m){if(!done){done=true;resolve(m||Response.error())}});
    });
  }));
});
/* Notificaciones: llega un aviso vacío y acá se pide el texto. */
self.addEventListener('push',function(e){
  var show=function(x){return self.registration.showNotification(x.title,{body:x.body,tag:x.tag,icon:'icon-192.png',badge:'badge-96.png',renotify:true})};
  e.waitUntil(self.registration.pushManager.getSubscription().then(function(s){
    if(!s)throw new Error('sin suscripción');
    return fetch('/api/push/msg',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:s.endpoint})}).then(function(r){return r.json()});
  }).then(function(j){
    var m=(j&&j.msgs)||[];
    if(!m.length)m=[{title:'Planificador de juegos',body:'Hay novedades en tu plan.',tag:'pj'}];
    return Promise.all(m.map(show));
  }).catch(function(){return show({title:'Planificador de juegos',body:'Hay novedades en tu plan. Abrí la app para verlas.',tag:'pj'})}));
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if('focus' in cs[i])return cs[i].focus()}
    return self.clients.openWindow('./');
  }));
});
