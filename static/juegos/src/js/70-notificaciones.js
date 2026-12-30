/* ---- Notificaciones al celu (Web Push) ---- */
var PUSH=false,PUSHLAST='',PUSHTM=null,PUSHASK=false;
try{PUSH=localStorage.getItem('pj_push_v1')==='1';PUSHASK=localStorage.getItem('pj_pushask_v1')==='1'}catch(e){}
function pushSupported(){return !DEMO&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&location.protocol==='https:'}
function isIos(){return /iPhone|iPad|iPod/.test(navigator.userAgent)}
function b64bytes(b){b=b.replace(/-/g,'+').replace(/_/g,'/');while(b.length%4)b+='=';var r=atob(b),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
function swReady(){return Promise.race([navigator.serviceWorker.ready,new Promise(function(_,rej){setTimeout(function(){rej(new Error('sw'))},8000)})])}
function pushNoTxt(){return DEMO?'En la app real también podés activar las notificaciones, para que te llegue al celu con la app cerrada.':isIos()?'En iPhone las notificaciones funcionan solo si agregás la app a la pantalla de inicio (botón Compartir → «Agregar a inicio») y la abrís desde ese ícono.':'Este navegador no permite notificaciones. Probá con Chrome.'}
function pushOn(){
  if(!pushSupported()){toast(pushNoTxt());return}
  var perm;try{perm=Notification.requestPermission()}catch(e){perm=Promise.reject(e)}
  Promise.resolve(perm).then(function(p){
    if(p!=='granted'){toast('Falta el permiso de notificaciones. Activalo para este sitio en los ajustes del navegador.');return}
    return api('GET','/api/push/key').then(function(res){
      if(!res.j||!res.j.key)throw new Error('key');
      return swReady().then(function(reg){return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64bytes(res.j.key)})});
    }).then(function(){
      PUSH=true;PUSHLAST='';try{localStorage.setItem('pj_push_v1','1')}catch(e){}
      pushSync(true);renderAlerts();toast('📲 Notificaciones activadas');
      if(!document.getElementById('cmodal').hidden&&U.bell)bellModal(U.bell);
    });
  }).catch(function(){toast('No pude activar las notificaciones. Probá de nuevo con buena señal.')});
}
function pushOff(){
  PUSH=false;PUSHLAST='';try{localStorage.removeItem('pj_push_v1')}catch(e){}
  try{swReady().then(function(reg){return reg.pushManager.getSubscription()}).then(function(s){if(s){api('POST','/api/push/off',{endpoint:s.endpoint}).catch(function(){});s.unsubscribe()}}).catch(function(){})}catch(e){}
  toast('Notificaciones desactivadas');if(!document.getElementById('cmodal').hidden&&U.bell)bellModal(U.bell);
}
function pushPayload(){
  var td=todayOrl(),day=S.days.filter(function(d){return d.date===td})[0]||(isToday(cur())?cur():null),alerts=[],evs=[],reop=[],n=nowMin(),base=Date.now();base-=base%60000;
  if(day&&n!==null){
    var at=function(m){return base+(m-n)*60000};
    Object.keys(day.al||{}).forEach(function(id){var r=RIDES[id],e=r&&liveOf(r);if(!r||dn(day,id)||!e||!e.eid)return;alerts.push({park:API[r.park],eid:e.eid,name:r.name,th:day.al[id]})});
    /* Para avisar cuando reabre una que cerró por falla: las del plan de hoy sin hacer y las imperdibles */
    var seen={};planList(day).map(function(x){return x.r}).concat(Object.keys(day.fav||{}).map(function(id){return RIDES[id]})).forEach(function(r){
      var e=r&&liveOf(r);if(!r||seen[r.id]||dn(day,r.id)||!e||!e.eid)return;seen[r.id]=1;reop.push({park:API[r.park],eid:e.eid,name:r.name});
    });
    planList(day).forEach(function(x){
      if(!x.it.ll||dn(day,x.r.id))return;var s=toMin(x.it.time);if(s===null)return;
      if(s-15>n)evs.push({at:at(s-15),title:'⚡ '+x.r.name+' en 15 min',body:'Tu Lightning Lane empieza a las '+x.it.time+'.',tag:'ll-'+x.r.id});
      if(s>n)evs.push({at:at(s),title:'⚡ '+x.r.name+': ya podés pasar',body:'Tu Lightning Lane está abierta'+(x.it.end?' hasta las '+x.it.end:'')+'.',tag:'ll-'+x.r.id});
    });
    Object.keys(day.xs||{}).forEach(function(k){var x=day.xs[k],s=toMin(x.t);if(!x.d&&s!==null&&s-20>n)evs.push({at:at(s-20),title:'🎆 '+x.n+' en 20 min',body:'Empieza a las '+x.t+'.',tag:'sh-'+k.slice(0,40)})});
  }
  evs.sort(function(a,b){return a.at-b.at});
  return {alerts:alerts.slice(0,20),evs:evs.slice(0,20),reop:reop.slice(0,30)};
}
function pushSync(now){
  if(!PUSH||!pushSupported())return;
  clearTimeout(PUSHTM);
  PUSHTM=setTimeout(function(){
    var p=pushPayload(),sig=JSON.stringify(p);
    if(sig===PUSHLAST)return;
    swReady().then(function(reg){return reg.pushManager.getSubscription()}).then(function(s){
      if(!s){PUSH=false;try{localStorage.removeItem('pj_push_v1')}catch(e){}return}
      return api('POST','/api/push/sub',{endpoint:s.endpoint,alerts:p.alerts,evs:p.evs,reop:p.reop}).then(function(res){
        if(!res.j||!res.j.ok)return;PUSHLAST=sig;
        var f=res.j.fired||[],ch=false;if(!f.length)return;
        S.days.forEach(function(d){Object.keys(d.al||{}).forEach(function(id){var r=RIDES[id],e=r&&liveOf(r);if(e&&e.eid&&f.indexOf(e.eid)>=0){delete d.al[id];ch=true}})});
        if(ch){PUSHLAST='';save();renderBody()}
      });
    }).catch(function(){});
  },now?50:1500);
}
setInterval(function(){PUSHLAST='';pushSync()},30*60000);
function pushNudge(day){
  if(PUSH||PUSHASK||!pushSupported())return '';
  var has=Object.keys(day.al||{}).length>0||llWins(day).some(function(w){return w.st==='soon'});
  if(!has)return '';
  return '<div class="al"><span>📲 ¿Querés que te llegue una notificación al celu, aunque tengas la app cerrada?</span><button data-act="pushon">Activar</button><button data-act="pushno" aria-label="No, gracias">✕</button></div>';
}
function pushLine(){
  if(PUSH)return '<p class="fine">📲 <b>Notificaciones activadas:</b> te llega un aviso al celu aunque tengas la app cerrada (puede tardar un par de minutos). También cuando reabre una atracción de tu plan o imperdible que había cerrado por falla. <button class="lnk" data-act="pushoff" style="margin:0;min-height:36px">Desactivar</button></p>';
  if(!pushSupported())return '<p class="fine">Con la app abierta te aviso arriba de la pantalla. '+pushNoTxt()+'</p>';
  return '<p class="fine">Con la app abierta te aviso arriba de la pantalla. Para que también te llegue al celu con la app cerrada:</p><div class="acts" style="margin-top:0"><button class="btn" data-act="pushon">📲 Activar notificaciones</button></div>';
}
/* ---- Presencia en el plan compartido ---- */
var CID='',NOM='';
try{CID=localStorage.getItem('pj_cid_v1')||'';NOM=localStorage.getItem('pj_nom_v1')||''}catch(e){}
if(!/^[a-z0-9]{8,24}$/.test(CID)){CID=Math.random().toString(36).slice(2,10)+Date.now().toString(36);try{localStorage.setItem('pj_cid_v1',CID)}catch(e){}}
function othersTxt(){
  var o=SYS.others||[];if(!o.length)return 'Ahora estás solo vos viendo el plan.';
  var named=o.filter(Boolean),anon=o.length-named.length,parts=named.slice();
  if(anon)parts.push(anon===1?(named.length?'1 persona más':'1 persona'):anon+' personas'+(named.length?' más':''));
  return '👀 Viendo ahora: vos y '+parts.join(', ')+'.';
}
