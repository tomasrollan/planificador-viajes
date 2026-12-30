if(/^#p=/.test(location.hash)){
  var imp=readImport(location.hash.slice(3));
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(imp){
    IMP=imp;var n=0;imp.forEach(function(d){n+=Object.keys(d.items).length});
    document.getElementById('imsg').innerHTML='Te mandaron un plan con <b>'+n+' atracciones</b> en '+imp.length+(imp.length>1?' días':' día')+'. ¿Lo agregamos a tus días? <span class="fine">No borra lo que ya tenés.</span>';
    document.getElementById('imodal').hidden=false;
  }
}
var AUTOJ=false,QS=(location.search.match(/[?&]s=([A-Za-z0-9]{6})(?:&|$)/)||[])[1]||(!SY?syCookieCode():'');
if(SY)syCookie();
/* Si saliste de ese plan a propósito (o ya te preguntamos), el código del ícono no vuelve a insistir */
try{if(QS&&!/^#s=/.test(location.hash)&&localStorage.getItem('pj_sno_v1')===QS.toUpperCase())QS=''}catch(e){}
if(/^#s=/.test(location.hash)||QS){
  var viaQ=!/^#s=/.test(location.hash),jc0=(viaQ?QS:location.hash.slice(3)).toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!viaQ){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  if(SYRE.test(jc0)){
    if(SY&&SY.code===jc0){if(!viaQ)setTimeout(function(){toast('Ya estás en este plan compartido ✔')},400)}
    /* Abierta desde el ícono con el código y sin nada cargado: se une sola */
    else if(viaQ&&!SY&&!hasItems(S)){AUTOJ=true;setTimeout(function(){syJoin(jc0)},50)}
    else{if(viaQ){try{localStorage.setItem('pj_sno_v1',jc0)}catch(e){}}SYS.pendJoin=jc0;capShow('<h2>👥 Te invitaron a un plan compartido</h2><p>Código <b>'+jc0+'</b>. Si te unís, este celu va a ver y editar el mismo plan en vivo.</p><p class="fine">No se pierde nada: lo que ya tenías acá se suma al plan compartido.'+(SY?' Vas a salir del plan compartido en el que estás ahora ('+SY.code+').':'')+'</p><div class="acts"><button class="btn" data-act="syjoinok">Unirme</button><button class="btn ghost" data-act="mclose">Ahora no</button></div>')}
  }
}
try{if(localStorage.getItem('pj_geo_v1')==='1'&&navigator.geolocation){GEO=true;geoStart()}}catch(e){}
goToday();renderAll();renderSy();syInstall();if(SY)syncNow();pushSync();
if(UIY>0){setTimeout(function(){window.scrollTo(0,UIY)},60);setTimeout(function(){window.scrollTo(0,UIY);UIY=0},700)}
if(S.days.some(dayHas)||SY||AUTOJ)obEnd();
else if(!OB&&document.getElementById('cmodal').hidden&&document.getElementById('imodal').hidden){if(DEMO)guia(0);else obStep(1)}
/* si el navegador perdió lo guardado, se recupera de la copia espejo */
if(!hasItems(S)){idbGet(function(v){
  var o=null;try{o=fixState(JSON.parse(v))}catch(e){}
  if(o&&hasItems(o)&&!hasItems(S)){S=o;save();renderAll();toast('Recuperamos tu plan guardado ✔')}
})}
fcSeed();loadAllLive();
loadLocs();
setInterval(function(){if(!document.hidden)liveIfStale(110000)},120000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)liveIfStale()});
loadImages();
if(!DEMO&&'serviceWorker' in navigator&&location.protocol==='https:'){try{
  var hadSW=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(function(){});
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(hadSW){U.upd=true;renderAlerts()}hadSW=true});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)navigator.serviceWorker.getRegistration().then(function(r){if(r)r.update()}).catch(function(){})});
}catch(e){}}
})();
