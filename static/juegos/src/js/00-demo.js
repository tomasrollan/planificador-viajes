/* ===== Versión demo (?demo en la dirección) =====
   La misma app, siempre como la primera vez, con datos de ejemplo. Nada se guarda en el celu, nada se comparte y
   no se usa el servidor (ni capturas, ni salas, ni avisos). Siempre arranca a las 10:40 de Orlando, para que el parque esté siempre abierto.
   Funciona tapando localStorage, sessionStorage, Date y fetch solo dentro de la app: fuera de la demo son los de siempre. */
var DEMO=/[?&]demo(?:[=&]|$)/.test(location.search);
function demoMem(){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]}}}
function realStore(n){try{return window[n]}catch(e){return demoMem()}}
var localStorage=DEMO?demoMem():realStore('localStorage'),sessionStorage=DEMO?demoMem():realStore('sessionStorage');
var Date=DEMO?demoDate():window.Date;
function fetch(u,o){return DEMO?demoFetch(String(u),o||{}):window.fetch(u,o)}
function demoDate(){
  var R=window.Date,off=0;
  try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(new R()).split(':');off=(640-(+p[0]%24)*60-(+p[1]))*60000}catch(e){}
  class D extends R{constructor(){if(arguments.length)super(...arguments);else super(R.now()+off)}static now(){return R.now()+off}}
  return D;
}
/* Centro de cada parque: ahí «estás» en la demo */
var DPOS={mk:[28.4187,-81.5812],ep:[28.3722,-81.5494],hs:[28.3567,-81.5590],ak:[28.3579,-81.5903]};
function demoPos(){
  if(!DEMO||!GEO)return;
  var p=DPOS[dps(cur())[0]];if(POS&&POS[0]===p[0])return;
  onPos({coords:{latitude:p[0],longitude:p[1]}});
}
/* Filas de ejemplo: [atracción, minutos a media mañana]. Las que no están usan un valor según el tipo. */
var DWAIT={'Space Mountain':55,'TRON Lightcycle / Run':85,'Seven Dwarfs Mine Train':80,"Peter Pan's Flight":60,'Jungle Cruise':50,"Tiana's Bayou Adventure":45,'Haunted Mansion':35,'Pirates of the Caribbean':25,"Buzz Lightyear's Space Ranger Spin":30,'The Many Adventures of Winnie the Pooh':25,'Mad Tea Party':10,'The Barnstormer':20,
 'Guardians of the Galaxy: Cosmic Rewind':75,'Test Track':65,'Frozen Ever After':60,"Remy's Ratatouille Adventure":55,"Soarin' Around the World":35,'Spaceship Earth':15,'Mission: SPACE':20,
 'Star Wars: Rise of the Resistance':80,'Slinky Dog Dash':75,'The Twilight Zone Tower of Terror':50,"Mickey & Minnie's Runaway Railway":50,'Toy Story Mania!':45,'Millennium Falcon: Smugglers Run':40,"Rock 'n' Roller Coaster Starring The Muppets":60,
 'Avatar Flight of Passage':90,"Na'vi River Journey":55,'Kilimanjaro Safaris':40,'Expedition Everest - Legend of the Forbidden Mountain':30,'Kali River Rapids':35};
var DDOWN={mk:'Big Thunder Mountain Railroad',hs:"Rock 'n' Roller Coaster Starring The Muppets"};
var DSHOWS={mk:[['Mickey\'s Magical Friendship Faire',['11:20','13:00','15:45']],['Disney Festival of Fantasy Parade',['12:00','15:00']],['Disney Starlight: Dream the Night Away',['20:15']],['Happily Ever After',['21:00']]],
 ep:[['Luminous The Symphony of Us',['21:00']]],hs:[['Fantasmic!',['20:00']]],ak:[['Tree of Life Awakenings',['18:30']]]};
/* Lo que «se lee» de la captura de ejemplo: [atracción, desde, hasta] */
var DCAP={mk:[['Space Mountain','11:15','12:15'],['Haunted Mansion','13:00','14:00'],["Buzz Lightyear's Space Ranger Spin",'15:30','16:30'],['Mad Tea Party','17:10','18:10']],
 ep:[['Test Track','11:15','12:15'],["Soarin' Around the World",'13:00','14:00'],['Spaceship Earth','15:30','16:30'],['Mission: SPACE','17:10','18:10']],
 hs:[['Slinky Dog Dash','11:15','12:15'],['Toy Story Mania!','13:00','14:00'],['The Twilight Zone Tower of Terror','15:30','16:30'],['Alien Swirling Saucers','17:10','18:10']],
 ak:[['Kilimanjaro Safaris','11:15','12:15'],["Na'vi River Journey",'13:00','14:00'],['Expedition Everest - Legend of the Forbidden Mountain','15:30','16:30'],['Kali River Rapids','17:10','18:10']]};
function demoWait(r){return DWAIT[r.name]||({c:35,t:45,m:30,k:25,d:20,b:20,a:40,f:15,r:10}[r.t]||10)}
function demoLive(pid){
  var hoy=todayOrl(),n=nowMin(),al=cur().al||{},iso=function(t){return hoy+'T'+t+':00-05:00'},q15=function(m){return mm2t(Math.ceil(m/5)*5)};
  var ld=Object.keys(RIDES).filter(function(id){return RIDES[id].park===pid&&!RIDES[id].o.closed}).map(function(id,i){
    var r=RIDES[id],b=demoWait(r),fila=r.t!=='s'&&r.t!=='w',down=DDOWN[pid]===r.name;
    var w=Math.max(5,b+((Math.floor(n/4)+i*3)%3-1)*5);
    if(al[id]&&w>al[id])w=al[id]; /* si pediste un aviso, la fila baja para que veas cómo te llega */
    var e={id:'demo-'+id,name:r.name,entityType:'ATTRACTION',status:down?'DOWN':'OPERATING',queue:{}};
    if(fila)e.queue.STANDBY={waitTime:down?null:w};
    if(r.ll&&!down){
      var s=n+60+(i%5)*35,v={state:'AVAILABLE',returnStart:iso(q15(s)),returnEnd:iso(q15(s+60))};
      if(r.ll===3){v.price={formatted:'$18.00'};e.queue.PAID_RETURN_TIME=v}else e.queue.RETURN_TIME=v;
    }
    if(fila)e.forecast=[.45,.8,1,1.15,1.2,1.2,1.1,1.05,.95,.85,.75,.6,.45,.3].map(function(k,j){return {time:hoy+'T'+String(8+j).padStart(2,'0')+':00:00-05:00',waitTime:Math.max(5,Math.round(b*(k+((i+j)%3-1)*.06)/5)*5)}});
    return e;
  });
  return {liveData:ld.concat((DSHOWS[pid]||[]).map(function(s){return {name:s[0],entityType:'SHOW',showtimes:s[1].map(function(t){return {startTime:iso(t),endTime:iso(t)}})}}))};
}
var DSALA=null,DCAPN=0,DALT=null;
function demoSala(m,path,b){
  var code=path.split('/')[3];code=code?code.split('?')[0]:'';
  if(m==='POST'){DSALA={code:'DEM2QX',v:1,doc:b.doc,t:Date.now()};return {ok:true,code:DSALA.code,v:1}}
  if(!DSALA||DSALA.code!==code){
    /* código recibido en otra demo: se muestra un plan compartido de ejemplo */
    var d=newDay('mk',todayOrl());d.items['mk__haunted-mansion']={time:'13:00',end:'14:00',ll:true};d.items['mk__mad-tea-party']={time:'',ll:false};
    DSALA={code:code,v:1,doc:{days:[d]},t:Date.now()};
  }
  if(m==='PUT'){if(b.base!==DSALA.v)return {conflict:true,v:DSALA.v,doc:DSALA.doc,st:409};DSALA.doc=b.doc;DSALA.v++;return {ok:true,v:DSALA.v}}
  var age=Date.now()-DSALA.t;
  if(age>9000&&!DSALA.hizo){
    var dd=DSALA.doc.days.filter(function(x){return x.id===S.cur})[0]||DSALA.doc.days[0];
    var r=dd&&Object.keys(RIDES).map(function(id){return RIDES[id]}).filter(function(x){return x.park===dd.park&&x.t==='d'&&!x.o.closed&&!(dd.items||{})[x.id]&&!(dd.done||{})[x.id]})[0];
    DSALA.hizo=true;
    if(r){dd.items=dd.items||{};dd.items[r.id]={time:'',ll:false};DSALA.v++;setTimeout(function(){toast('Sofi sumó «'+r.name+'» al plan')},1200)}
  }
  var out={ok:true,v:DSALA.v,others:age>3000?['Sofi']:[]},qv=+((path.match(/[?&]v=(\d+)/)||[])[1]||0);
  if(qv===DSALA.v)out.same=true;else out.doc=DSALA.doc;
  return out;
}
function demoLeer(){
  var d=cur(),L=DCAP[dps(d)[0]],f=(d.date||todayOrl()).split('-').map(Number),n=DCAPN++;
  /* la primera captura trae 3 reservas y un restaurante; la segunda, una nueva y otra que cambió de horario */
  var rs=(n%2===0)?L.slice(0,3):[[L[1][0],'13:35','14:35'],L[3]];
  rs=rs.map(function(x){return {nombre:x[0],tipo:'atraccion',lightning:true,inicio:x[1],fin:x[2]}});
  if(n%2===0)rs.push({nombre:'Almuerzo en restaurante',tipo:'restaurante',lightning:false,inicio:'12:30',fin:null});
  return {ok:true,fecha:{dia:f[2],mes:f[1]},reservas:rs,modelo:'captura de ejemplo'};
}
function demoFetch(u,o){
  var resp=function(j,ms){return new Promise(function(ok){setTimeout(function(){var st=j.st||200;ok({ok:st<400,status:st,json:function(){return Promise.resolve(cl(j))}})},ms||150)})};
  var b=null;try{b=o.body?JSON.parse(o.body):null}catch(e){}
  if(u.indexOf('/api/')===0){
    if(u.indexOf('/api/leer')===0)return resp(demoLeer(),1500);
    if(u.indexOf('/api/sala')===0)return resp(demoSala(o.method||'GET',u,b),250);
    if(u.indexOf('/api/ruta')===0){
      var q=u.match(/o=([^&]+)&d=(.+)$/),a=q[1].split(',').map(Number),m=q[2].split('|').map(function(x){return Math.round(dist(a,x.split(',').map(Number))*1.3)});
      return resp({ok:true,m:m,s:m.map(function(x){return Math.round(x/1.25)})});
    }
    return resp({ok:false});
  }
  if(u.indexOf('themeparks.wiki')>=0){
    var pid=Object.keys(API).filter(function(k){return u.indexOf(API[k])>=0})[0];
    if(/\/live/.test(u))return resp(demoLive(pid));
    if(/\/schedule/.test(u)){var sc=[],t0=Date.parse(todayOrl()+'T12:00:00Z');for(var i=0;i<60;i++){var f=new Date(t0+i*864e5).toISOString().slice(0,10);sc.push({date:f,type:'OPERATING',openingTime:f+'T09:00:00-05:00',closingTime:f+'T22:00:00-05:00'})}return resp({schedule:sc})}
  }
  /* solo salen a internet datos públicos fijos: dónde queda cada atracción y las fotos */
  return window.fetch(u,o);
}
/* Se llama en cada guardado */
function demoSaved(){
  demoPos();
  if(Object.keys(cur().al||{}).length&&!DALT)DALT=setTimeout(function(){DALT=null;loadAllLive()},7000);
}
function demoCap(app){try{capStart([new File(['demo'],'captura.jpg',{type:'image/jpeg'})],app)}catch(e){}}

/* ---- Guía «Cómo funciona» ---- */
var GUIA=[
 ['✦','Tu día en Disney, en un solo lugar','<p>Elegís qué querés hacer, cargás tus reservas de Lightning Lane y, en el parque, la app te dice qué te conviene en cada momento.</p><p class="gnota"><b>Esto es una demo.</b> Las esperas, los horarios y tu ubicación son de ejemplo, y el día arranca siempre a las 10:40 de Orlando. Tocá todo lo que quieras: no se guarda nada.</p>'],
 ['🎢','Elegí tus atracciones','<ul><li>En <b>Atracciones</b> está todo el parque, con la fila de cada una, la altura mínima y la intensidad.</li><li>Tocá <b>＋ Plan</b> para sumarla. Tocá su nombre para ponerle hora, marcarla como imperdible o ver de qué se trata.</li><li>Podés ordenar por fila o por cercanía, y filtrar por altura si van chicos.</li></ul>'],
 ['📷','Cargá tus reservas con una captura','<ul><li>Sacale una captura a «Mis planes» en la app de Disney y subila con el botón <b>📷 Reservas</b>.</li><li>La app lee las atracciones y los horarios, y te los muestra para que confirmes.</li><li>Nunca borra lo que ya tenías. Si un horario cambió, te pregunta antes.</li></ul>'],
 ['🧭','«¿Qué hago ahora?»','<ul><li>Es lo primero que ves en <b>Mi plan</b>. Te recomienda la mejor opción según la fila, lo que dura, cuánto caminás y tu próxima Lightning Lane.</li><li>Si no te da el tiempo para otra fila, te lo dice.</li><li>Si la atracción de tu reserva cierra por una falla, te avisa y te propone otra cosa.</li></ul>'],
 ['🔔','Te avisa cuando importa','<ul><li>Pedí que te avise cuando una fila baje de los minutos que elijas.</li><li>También te avisa antes de cada Lightning Lane, antes de un show y cuando una atracción cierra o reabre.</li><li>En la app real los avisos también llegan al celu con la app cerrada.</li></ul>'],
 ['✅','Marcá lo que ya hicieron','<ul><li>Tocá <b>✓</b> cuando salgan de una atracción. Si la repiten, se cuenta.</li><li>Vas viendo cuánto llevan hecho y qué imperdibles faltan.</li><li>A la noche, en <b>Compartir</b>, tenés un resumen del día para mandar al grupo.</li></ul>'],
 ['🗓','Planificá los otros días','<ul><li>Sumá días con <b>+ Día</b>. Un mismo día puede tener más de un parque.</li><li>Para un día que todavía no llegó, ves la fila estimada hora por hora.</li><li>La app puede acomodar sola tus atracciones en las horas con menos fila.</li></ul>'],
 ['👥','Todo el grupo con el mismo plan','<ul><li>En <b>Compartir</b> creás un plan en vivo y mandás la invitación por WhatsApp.</li><li>Lo que uno agrega o marca les aparece a los demás en segundos.</li><li>En la demo se suma Sofi, una compañera de viaje de ejemplo.</li></ul>']
];
function guia(n){
  var g=GUIA[n],ult=n===GUIA.length-1;U.modal='guia';
  capShow('<div class="guia"><div class="gic" aria-hidden="true">'+g[0]+'</div><p class="fine" style="margin:0">Cómo funciona · '+(n+1)+' de '+GUIA.length+'</p><h2>'+g[1]+'</h2>'+g[2]+
  '<div class="gpts" aria-hidden="true">'+GUIA.map(function(_,i){return '<i'+(i===n?' class="on"':'')+'></i>'}).join('')+'</div>'+
  '<div class="acts">'+(n?'<button class="btn ghost" data-act="guia" data-n="'+(n-1)+'">Atrás</button>':'')+'<button class="btn" style="flex:1" data-act="'+(ult?'guiafin':'guia')+'" data-n="'+(n+1)+'">'+(ult?(OB?'Listo':'Armar mi día'):'Siguiente')+'</button></div>'+
  (ult?'':'<button class="lnk" data-act="guiafin" style="margin:4px 0 0">'+(OB?'Cerrar':'Saltar la explicación')+'</button>')+'</div>');
  document.getElementById('cbox').scrollTop=0;
}
/* Menú para abrir directo cada ventana de la app */
function demoMenu(){
  var d=cur(),pend=planList(d).map(function(x){return x.r}).filter(function(r){return r.t!=='s'})[0]||RIDES[({mk:'mk__space-mountain',ep:'ep__test-track',hs:'hs__slinky-dog-dash',ak:'ak__kilimanjaro-safaris'})[dps(d)[0]]];
  var f=function(a,t,s,x){return '<button class="frow" data-act="'+a+'"'+(x||'')+'><span><b>'+t+'</b><small>'+s+'</small></span><i aria-hidden="true">›</i></button>'};
  U.modal='dmenu';
  capShow('<h2>Probá cada función</h2>'+
   f('guia','❓ Cómo funciona','La explicación completa, paso a paso',' data-n="0"')+
   f('demoob','👋 Primeros pasos','Lo que ve alguien que entra por primera vez')+
   f('demores','📷 Cargar reservas','Con una captura de ejemplo')+
   f('bell','🔔 Aviso de fila','Elegí un tiempo y en unos segundos te llega el aviso',' data-id="'+pend.id+'"')+
   f('info','ℹ️ De qué se trata','La ficha de '+esc(pend.name),' data-id="'+pend.id+'"')+
   f('demodia','🗓 Tu día','Cambiar la fecha o sumar otro parque')+
   f('filters','🔎 Filtros','Qué ver, espera corta, imperdibles, intensidad')+
   f('alt','📏 Altura','Ocultar las que piden más altura')+
   f('sala2','👥 Plan en vivo','Compartirlo con el grupo')+
   f('demoresu','🌙 Resumen del día','Marcá alguna como hecha y miralo')+
   '<div class="acts"><button class="btn ghost" data-act="mclose">Cerrar</button></div>');
}
function demoBar(){return '<div class="demob"><span><b>Versión demo</b> · datos de ejemplo, no se guarda nada</span><button data-act="demomenu">Probar funciones</button><button data-act="demoreset">Reiniciar</button><a href="'+location.pathname+'">App real</a></div>'}
if(DEMO){try{document.title='Demo · '+document.title;var ml=document.querySelector('link[rel=manifest]');if(ml)ml.parentNode.removeChild(ml)}catch(e){}}
