/* ===== Pronóstico de filas por hora =====
   Viene junto con las esperas en vivo y es del día en curso. Lo guardamos para que,
   la noche anterior, sirva de referencia para planificar el día siguiente. No todas las atracciones lo traen. */
var FC=(function(){try{return JSON.parse(localStorage.getItem('pj_fc_v1'))||{}}catch(e){return {}}})();
function fcTake(pid,json){
  var byKey={};
  (json.liveData||[]).forEach(function(e){if(e.entityType==='ATTRACTION'&&e.forecast&&e.forecast.length)byKey[mkey(e.name)]=e.forecast});
  /* Del servidor llega resumido: {d:fecha, e:[{n:nombre, f:[[hora,min],...]}]} */
  (json.e||[]).forEach(function(e){byKey[mkey(e.n)]=(e.f||[]).map(function(x){return {time:json.d+'T'+(x[0]<10?'0':'')+x[0],waitTime:x[1]}})});
  var out={},d='';
  Object.keys(RIDES).forEach(function(id){
    var r=RIDES[id];if(r.park!==pid)return;
    var keys=[mkey(r.name)].concat((ALIAS[r.name]||[]).map(mkey)),f=null;
    for(var i=0;i<keys.length&&!f;i++)f=byKey[keys[i]];
    if(!f)return;
    var p=[];
    f.forEach(function(x){var m=String(x.time||'').match(/^(\d{4}-\d\d-\d\d)T(\d\d)/);if(m&&typeof x.waitTime==='number'){d=d||m[1];p.push([+m[2],x.waitTime])}});
    if(p.length>=3)out[id]=p;
  });
  if(!Object.keys(out).length)return false;
  if(FC[pid]&&FC[pid].d>d)return false;
  /* De noche la fuente va sacando el pronóstico de lo que cierra: del mismo día se conserva lo que ya teníamos */
  var ch=!FC[pid]||FC[pid].d!==d;
  if(!ch){Object.keys(out).forEach(function(k){if(JSON.stringify(out[k])!==JSON.stringify(FC[pid].r[k]))ch=true});Object.keys(FC[pid].r).forEach(function(k){if(!out[k])out[k]=FC[pid].r[k]})}
  if(!ch)return false;
  FC[pid]={d:d,r:out};
  try{localStorage.setItem('pj_fc_v1',JSON.stringify(FC))}catch(e){}
  return true;
}
/* Si la fuente no trajo el pronóstico de hoy (parque cerrado, de noche), se pide el último que guardó el servidor */
var FCASK={};
function fcServer(pid){
  if(FC[pid]&&FC[pid].d===todayOrl())return;
  if(FCASK[pid]&&Date.now()-FCASK[pid]<600000)return;FCASK[pid]=Date.now();
  try{fetch('/api/pron?p='+pid).then(function(r){return r.json()}).then(function(j){if(j&&j.ok&&fcTake(pid,j))renderBody()}).catch(function(){})}catch(e){}
}
/* Horario del parque por fecha (apertura y cierre), para planificar desde que abre */
var SCH=(function(){try{return JSON.parse(localStorage.getItem('pj_sch_v2'))||{}}catch(e){return {}}})();
function schLoad(pid){
  if(SCH[pid]&&Date.now()-SCH[pid].t<12*3600e3)return;
  SCH[pid]={t:Date.now(),d:(SCH[pid]&&SCH[pid].d)||{},ev:(SCH[pid]&&SCH[pid].ev)||{}};
  try{fetch('https://api.themeparks.wiki/v1/entity/'+API[pid]+'/schedule').then(function(r){return r.json()}).then(function(j){
    var d={},ev={},hoy=todayOrl(),ayer=new Date(Date.parse(hoy+'T12:00:00Z')-864e5).toISOString().slice(0,10);
    (j.schedule||[]).forEach(function(x){if(x.type==='OPERATING'&&x.date>=hoy&&hhmm(x.openingTime)&&hhmm(x.closingTime))d[x.date]=[hhmm(x.openingTime),hhmm(x.closingTime)]});
    /* Eventos con entrada aparte (fiestas nocturnas). No cuentan el ingreso temprano ni las horas extra para huéspedes. */
    (j.schedule||[]).forEach(function(x){
      if(x.type!=='TICKETED_EVENT'||x.date<ayer||/early entry|extended evening|extra magic/i.test(x.description||'')||!hhmm(x.openingTime)||!hhmm(x.closingTime))return;
      (ev[x.date]=ev[x.date]||[]).push([hhmm(x.openingTime),hhmm(x.closingTime)]);
    });
    if(!Object.keys(d).length)return;
    SCH[pid]={t:Date.now(),d:d,ev:ev};try{localStorage.setItem('pj_sch_v2',JSON.stringify(SCH))}catch(e){}
    renderBody();
  }).catch(function(){})}catch(e){}
}
function schOf(day,pid){var s=SCH[pid];return (s&&s.d&&s.d[day.date||todayOrl()])||null}
/* Horas del pronóstico que caen con el parque abierto ese día */
function fcPts(r,day){
  var f=fcOf(r);if(!f)return [];
  var s=schOf(day,r.park);if(!s)return f.p;
  var o=toMin(s[0]),c=toMin(s[1]);if(o===null||c===null)return f.p;if(c<=o)c=1440;
  var p=f.p.filter(function(x){return x[0]*60>=o-59&&x[0]*60<c});
  return p.length?p:f.p;
}
function fcOf(r){var f=FC[r.park];return f&&f.r&&f.r[r.id]?{d:f.d,p:f.r[r.id]}:null}
function fcAt(r,t){
  var f=fcOf(r),m=toMin(t);if(!f||m===null)return null;
  var h=Math.floor(m/60),v=null;f.p.forEach(function(x){if(x[0]===h)v=x[1]});return v;
}
function fcSame(day,f){return f.d===(day.date||todayOrl())}
function fcRef(day,f){
  if(fcSame(day,f))return 'Pronóstico de hoy';
  return 'Referencia: el pronóstico del '+(+f.d.slice(8))+'/'+(+f.d.slice(5,7))+'. El de ese día sale esa mañana y se actualiza solo.';
}
/* Horas ya ocupadas del plan (otras atracciones con hora y el arranque de cada Lightning Lane) */
function fcBusy(day,skip){
  var b={};
  planList(day).forEach(function(x){
    if(x.r.id===skip||dn(day,x.r.id))return;
    var s=toMin(x.it.time);if(s!==null)b[Math.floor(s/60)]=1;
  });
  return b;
}
function fcBest(r,day){
  var f=fcOf(r);if(!f)return null;
  var busy=fcBusy(day,r.id),n=isToday(day)?nowMin():null,from=n===null?0:Math.floor(n/60),best=null;
  fcPts(r,day).forEach(function(x){if(x[0]<from||busy[x[0]])return;if(!best||x[1]<best.w)best={h:x[0],w:x[1]}});
  return best;
}
function fcPeak(r,day){var f=fcOf(r),pk=null;if(!f)return null;(day?fcPts(r,day):f.p).forEach(function(x){if(!pk||x[1]>pk.w)pk={h:x[0],w:x[1]}});return pk}
function fcT(h){return (h<10?'0':'')+h+':00'}
function fcStrip(r,day){
  var f=fcOf(r);
  if(!f)return FC[r.park]&&!r.o.closed?'<p class="fine" style="margin:8px 0 0">📈 Esta atracción no trae pronóstico de fila por hora.</p>':'';
  var mx=1,best=fcBest(r,day),pk=fcPeak(r,day),pts=fcPts(r,day),n=isToday(day)&&fcSame(day,f)?nowMin():null,nh=n===null?-1:Math.floor(n/60);
  pts.forEach(function(x){if(x[1]>mx)mx=x[1]});
  var cols=pts.map(function(x){
    var c=x[1]<=20?'g':(x[1]<=45?'y':'r');
    return '<span class="fcc'+(x[0]===nh?' now':'')+(best&&x[0]===best.h?' best':'')+'"><em>'+x[1]+'</em><i class="'+c+'" style="height:'+Math.max(4,Math.round(x[1]/mx*60))+'px"></i><small>'+x[0]+'</small></span>';
  }).join('');
  var it=day.items[r.id];
  return '<div class="fc"><div class="fch"><b>📈 Fila estimada por hora</b></div>'+
    '<div class="fcb" role="img" aria-label="Fila estimada por hora'+(best?': menos fila a las '+best.h+' h, unos '+best.w+' minutos':'')+(pk?'; más fila a las '+pk.h+' h, unos '+pk.w+' minutos':'')+'">'+cols+'</div>'+
    '<p class="fine" style="margin:6px 0 0">'+(best?'Menos fila: <b>'+best.h+' h · ~'+best.w+' min</b>':'Ya no quedan horas libres en el pronóstico')+(pk&&(!best||pk.w>best.w)?' · Más fila: '+pk.h+' h · ~'+pk.w+' min':'')+'. Minutos arriba, hora abajo (hora de Orlando). '+esc(fcRef(day,f))+'</p>'+
    (it&&!it.ll&&best&&it.time!==fcT(best.h)?'<div class="rg"><button class="useb" data-act="fcuse" data-id="'+r.id+'" data-t="'+fcT(best.h)+'">Poner a las '+fcT(best.h)+' (~'+best.w+' min de fila)</button></div>':'')+'</div>';
}
/* Modo planificación: solo para días que todavía no llegaron. En un día con fecha vieja se siguen viendo las esperas de ahora. */
function isFut(day){return !!day.date&&day.date>todayOrl()}
function fcBadge(r,day){
  if(!isFut(day)||r.o.closed)return '';
  var b=fcBest(r,day);return b?'<span class="b b0">📈 Menos fila '+b.h+' h · ~'+b.w+' min</span>':'';
}
/* Atracciones del plan sin hora ni Lightning Lane que tienen pronóstico */
function fcLoose(day){return planList(day).filter(function(x){return !x.it.time&&!x.it.ll&&!dn(day,x.r.id)&&fcOf(x.r)})}
function fcCard(day){
  var L=fcLoose(day);if(!L.length)return '';
  return '<div class="card"><h2 style="margin:0 0 2px;font-size:15px">📈 Acomodar por las filas</h2><p class="fine" style="margin:0 0 8px">Tenés '+L.length+' sin hora y sin Lightning Lane con pronóstico de fila. Le pongo a cada una la hora con menos espera que no se pise con lo que ya tenés. Después podés cambiar cualquiera.</p><button class="btn" data-act="fcauto">Ponerles la mejor hora</button></div>';
}
function fcAuto(day){
  var L=fcLoose(day).map(function(x){var b=fcBest(x.r,day),p=fcPeak(x.r,day);return {x:x,g:(p?p.w:0)-(b?b.w:0)}}).sort(function(a,b){return b.g-a.g}),n=0;
  L.forEach(function(o){var b=fcBest(o.x.r,day);if(b){day.items[o.x.r.id].time=fcT(b.h);delete day.items[o.x.r.id].end;n++}});
  return n;
}
/* Tirita de colores por hora para el listado, cuando se planifica otro día */
function fcMini(r,day){
  if(!isFut(day)||r.o.closed)return '';
  var p=fcPts(r,day);if(!p.length)return '';
  return '<span class="fcm" aria-hidden="true">'+p.map(function(x){return '<i class="'+(x[1]<=20?'g':(x[1]<=45?'y':'r'))+'"></i>'}).join('')+'</span>';
}
/* En otro día no va la espera de ahora (el parque puede estar cerrado): solo si está en refacción */
function wPill(r,day){
  if(!isFut(day))return waitPill(r);
  var x=liveOf(r);return x&&x.status==='REFURBISHMENT'?waitPill(r):'';
}
function fcOpts(sel,r,day){
  var h=timeOpts(sel);if(!fcOf(r))return h;
  return h.replace(/>(\d\d:\d\d)<\/option>/g,function(m,t){var v=fcAt(r,t);return '>'+t+(v!=null?' · ~'+v+' min':'')+'</option>'});
}
/* Cartel de modo planificación: día futuro */
function planBar(day,pid){
  if(isToday(day))return '';
  if(!isFut(day))return '<div class="pnote">Este día tiene fecha del <b>'+esc(fmtDate(day.date))+'</b>, que ya pasó. Las esperas que ves son las de ahora. Si lo estás usando hoy, tocá el ✎ del día y cambiale la fecha para tener «¿Qué hago ahora?» y los avisos.</div>';
  var s=schOf(day,pid),f=FC[pid],n=f?Object.keys(f.r).length:0;
  return '<div class="pnote" style="background:var(--soft);color:var(--pri2)"><b>🗓 Planificando el '+esc(fmtDate(day.date))+'</b>'+(s?' · '+esc(PK[pid].name)+' abre '+s[0]+' y cierra '+s[1]:'')+'.<br>'+
    (n?'En vez de las esperas de ahora te muestro la <b>fila estimada por hora</b> desde que abre: verde poca, amarillo media, rojo mucha. La trae'+(n===1?'':'n')+' '+n+' atracci'+(n===1?'ón':'ones')+'.':'Todavía no hay pronóstico de filas por hora para este parque. Probá en un rato.')+'</div>';
}
/* Respaldo puntual: pronóstico de Hollywood Studios del 16/12/2026 tomado a la mañana, para poder planificar el 17/12
   aunque esa noche la fuente ya lo había retirado. Deja de usarse solo cuando llega uno más nuevo. Se puede borrar después. */
function fcSeed(){
  if(todayOrl()>'2026-12-17'||(FC.hs&&FC.hs.d>'2026-12-16'))return;
  var H=[9,10,11,12,13,14,15,16,17,18,19,20],D={
    'Star Wars: Rise of the Resistance':[60,65,65,70,65,65,55,50,45,40,35,25],
    'Toy Story Mania!':[45,45,50,45,50,45,45,50,50,45,40,25],
    'Millennium Falcon: Smugglers Run':[20,40,45,50,45,45,35,20,20,20,20,15],
    'Star Tours – The Adventures Continue':[15,25,25,25,25,20,15,15,15,15,10,5],
    "Mickey & Minnie's Runaway Railway":[50,55,55,55,55,55,50,50,50,45,35,25],
    'The Twilight Zone™ Tower of Terror':[25,35,40,50,40,45,30,40,40,40,40,40],
    'Alien Swirling Saucers':[30,40,45,40,40,40,30,35,40,25,15,10]};
  try{fcTake('hs',{d:'2026-12-16',e:Object.keys(D).map(function(n){return {n:n,f:D[n].map(function(w,i){return [H[i],w]})}})})}catch(e){}
}
/* ===== Eventos especiales con entrada aparte ===== */
function evOf(day,pid){var s=SCH[pid];return (s&&s.ev&&day.date&&s.ev[day.date])||(s&&s.ev&&!day.date&&s.ev[todayOrl()])||[]}
/* Un evento que termina pasada la medianoche: hasta que termina, ese día sigue contando como «hoy» */
function evLate(day){
  if(!day.date)return false;
  var t=todayOrl(),sig=new Date(Date.parse(day.date+'T12:00:00Z')+864e5).toISOString().slice(0,10);
  if(sig!==t)return false;
  var n=nowMin(),ok=false;
  dps(day).forEach(function(pid){evOf(day,pid).forEach(function(e){var o=toMin(e[0]),c=toMin(e[1]);if(o!==null&&c!==null&&c<o&&n<c)ok=true})});
  return ok;
}
function evBar(day){
  var h='';
  dps(day).forEach(function(pid){
    var s=schOf(day,pid);
    evOf(day,pid).forEach(function(e){
      h+='<div class="pnote" style="background:#fff6dc;color:#5c4300"><b>🎟️ Evento especial en '+esc(PK[pid].name)+' · '+e[0]+' a '+e[1]+'</b><br>'+
        (s?'El parque cierra para el público general a las '+s[1]+'. ':'')+
        'Para quedarse al evento hace falta una <b>entrada aparte</b>, que se compra por separado: la entrada común del día no alcanza. Durante el evento normalmente no hay Lightning Lane y no todas las atracciones abren.</div>';
    });
  });
  return h;
}
