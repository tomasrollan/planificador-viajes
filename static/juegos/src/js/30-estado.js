function fmtDate(iso){
  if(!iso)return '';
  var p=iso.split('-').map(Number);
  var dt=new Date(p[0],p[1]-1,p[2]);
  var wd=['dom','lun','mar','mié','jue','vie','sáb'][dt.getDay()];
  return wd+' '+String(p[2]).padStart(2,'0')+'/'+String(p[1]).padStart(2,'0');
}
function uid(){return 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)}
function newDay(park,date){return {id:uid(),park:park,parks:[park],date:date||'',items:{},done:{},fav:{},al:{},xs:{}}}

var KEY='pj_disney_v1',HK='pj_hint_v4';
var S=null,RAW=null;
try{RAW=localStorage.getItem(KEY);S=JSON.parse(RAW)}catch(e){S=null}
function fixState(o){
  if(!o||!Array.isArray(o.days)||!o.days.length)return null;
  var days=o.days.filter(function(d){return d&&PK[d.park]}).map(function(d){
    var it={};Object.keys(d.items||{}).forEach(function(k){if(RIDES[k]){var tm=d.items[k].time||'',en=d.items[k].end;it[k]={time:tm,ll:!!d.items[k].ll&&RIDES[k].ll>0};if(tm&&/^\d\d:\d\d$/.test(en||''))it[k].end=en}});
    var dn0={};Object.keys(d.done||{}).forEach(function(k){var x=d.done[k];if(RIDES[k]&&x&&x.n>0){dn0[k]={n:Math.min(99,x.n|0),t:/^\d\d:\d\d$/.test(x.t)?x.t:''};if(x.w>0)dn0[k].w=Math.min(600,x.w|0)}});
    var fv={};Object.keys(d.fav||{}).forEach(function(k){if(RIDES[k]&&d.fav[k])fv[k]=1});
    var al={};Object.keys(d.al||{}).forEach(function(k){var m=d.al[k]|0;if(RIDES[k]&&m>0&&m<=180)al[k]=m});
    var xs={};Object.keys(d.xs||{}).slice(0,40).forEach(function(k){var x=d.xs[k];if(x&&x.n&&/^\d\d:\d\d$/.test(x.t||'')){var kx=String(k).slice(0,90);xs[kx]={n:String(x.n).slice(0,80),t:x.t};if(/^\d\d:\d\d$/.test(x.e||'')&&x.e>x.t)xs[kx].e=x.e;if(x.d)xs[kx].d=1}});
    var ps=[];(Array.isArray(d.parks)?d.parks:[]).concat([d.park]).forEach(function(k){if(PK[k]&&ps.indexOf(k)<0)ps.push(k)});
    Object.keys(it).forEach(function(k){var q=RIDES[k].park;if(ps.indexOf(q)<0)ps.push(q)});
    return {id:d.id||uid(),park:ps[0],parks:ps,date:d.date||'',title:String(d.title||'').slice(0,60),items:it,done:dn0,fav:fv,al:al,xs:xs};
  });
  if(!days.length)return null;
  var cur=days.some(function(d){return d.id===o.cur})?o.cur:days[0].id;
  return {days:days,cur:cur};
}
/* si lo guardado existe pero no se pudo leer, lo dejamos aparte para no pisarlo */
if(RAW&&!fixState(S)){try{localStorage.setItem(KEY+'_corrupto',RAW)}catch(e){}}
S=fixState(S)||{days:[newDay('mk')],cur:null};
S.cur=S.days.some(function(d){return d.id===S.cur})?S.cur:S.days[0].id;
function hasItems(o){return !!o&&o.days.some(function(d){return Object.keys(d.items).length>0})}
var U={view:'plan',q:'',shows:false,onlyFav:false,hideDone:false,onlyLL:false,short:false,noClosed:false,sort:'rec',closed:{},undo:null,modal:null,alx:false,pk:{},kind:''};
/* Al refrescar la página se vuelve a la misma pantalla, con el mismo orden y a la misma altura (dura mientras la app siga abierta) */
var UIY=0;
(function(){try{
  var o=JSON.parse(sessionStorage.getItem('pj_ui_v1'));
  if(!o||Date.now()-o.t>30*60000)return;
  if(o.v==='rides'||o.v==='plan')U.view=o.v;
  if(['rec','wait','waitmax','zone','near'].indexOf(o.so)>=0)U.sort=o.so;
  U.shows=!!o.sh;U.kind=(o.k==='ride'||o.k==='show')?o.k:'';
  ['hideDone','onlyFav','onlyLL','short','noClosed','calm'].forEach(function(k){U[k]=!!(o.f&&o.f[k])});
  if(o.pk&&typeof o.pk==='object')U.pk=o.pk;
  if(typeof o.q==='string')U.q=o.q.slice(0,60);
  UIY=+o.y||0;
}catch(e){}})();
function uiSave(){try{
  sessionStorage.setItem('pj_ui_v1',JSON.stringify({t:Date.now(),v:U.view,so:U.sort,sh:U.shows,k:U.kind,q:U.q,pk:U.pk,y:Math.round(window.scrollY||0),
    f:{hideDone:U.hideDone,onlyFav:U.onlyFav,onlyLL:U.onlyLL,short:U.short,noClosed:U.noClosed,calm:U.calm}}));
}catch(e){}}
window.addEventListener('pagehide',uiSave);
document.addEventListener('visibilitychange',function(){if(document.hidden)uiSave()});
/* Guardado en 3 lugares: localStorage, copia espejo (IndexedDB) y pedido de almacenamiento permanente */
function idbOpen(cb){if(DEMO)return cb(null);try{var r=indexedDB.open('pj_juegos',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){cb(r.result)};r.onerror=function(){cb(null)}}catch(e){cb(null)}}
function idbPut(v){idbOpen(function(db){if(!db)return;try{var tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,'plan');tx.oncomplete=function(){db.close()}}catch(e){}})}
function idbGet(cb){idbOpen(function(db){if(!db)return cb(null);try{var q=db.transaction('kv','readonly').objectStore('kv').get('plan');q.onsuccess=function(){db.close();cb(q.result||null)};q.onerror=function(){cb(null)}}catch(e){cb(null)}})}
function save(){
  var j=JSON.stringify(S);
  try{localStorage.setItem(KEY,j)}catch(e){}
  idbPut(j);
  if(typeof syQueue==='function')syQueue();
  if(typeof pushSync==='function')pushSync();
  if(DEMO)demoSaved();
}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
function saveIfAny(){if(hasItems(S))save()}
document.addEventListener('visibilitychange',function(){if(document.hidden)saveIfAny()});
window.addEventListener('pagehide',saveIfAny);
function cur(){return S.days.filter(function(d){return d.id===S.cur})[0]||S.days[0]}

function liveOf(r){var L=LIVE[r.park];return (L&&L.data&&L.data[r.id])||null}
function isDown(r){var e=liveOf(r);return !!(r.o.closed||(e&&(e.status==='CLOSED'||e.status==='DOWN'||e.status==='REFURBISHMENT')))}
function passes(r){
  var q=norm(U.q.trim());
  if(q&&norm(r.name).indexOf(q)<0)return false;
  if(U.onlyLL&&!r.ll)return false;
  if(U.noClosed&&isDown(r))return false;
  if(U.hideDone&&dn(cur(),r.id)>0)return false;
  if(U.onlyFav&&!isFav(cur(),r.id))return false;
  if(U.calm&&inten(r)===3)return false;
  if(U.kind==='ride'&&(r.t==='s'||r.t==='k'))return false;
  if(U.kind==='show'&&r.t!=='s'&&r.t!=='k')return false;
  if(ALT&&hmin(r)>ALT)return false;
  if(U.short){var e=liveOf(r);if(!(e&&e.status==='OPERATING'&&e.wait!=null&&e.wait<=20))return false}
  return true;
}
function byWait(a,b){
  function k(r){if(isDown(r))return 1e6;var e=liveOf(r);return (e&&e.wait!=null)?e.wait:9999}
  var ka=k(a),kb=k(b);if(ka!==kb)return ka-kb;return a.name<b.name?-1:1;
}
function winTxt(it){return it&&it.time?it.time+(it.end?'–'+it.end:''):''}
function byWaitMax(a,b){
  function k(r){if(isDown(r))return -2;var e=liveOf(r);return (e&&e.wait!=null)?e.wait:-1}
  var ka=k(a),kb=k(b);if(ka!==kb)return kb-ka;return a.name<b.name?-1:1;
}
function planList(day){
  return Object.keys(day.items).map(function(id){return {r:RIDES[id],it:day.items[id]}}).filter(function(x){return x.r}).sort(function(a,b){
    var ta=a.it.time||'99:99',tb=b.it.time||'99:99';
    if(ta!==tb)return ta<tb?-1:1;
    return a.r.name<b.r.name?-1:1;
  });
}
function count(day){return Object.keys(day.items).filter(function(k){return RIDES[k]}).length}
function fmtMin(m){var h=Math.floor(m/60),r=m%60;return (h?h+' h ':'')+r+' min'}
