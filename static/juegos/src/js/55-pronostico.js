/* ===== Pronóstico de filas por hora =====
   Viene junto con las esperas en vivo y es del día en curso. Lo guardamos para que,
   la noche anterior, sirva de referencia para planificar el día siguiente. No todas las atracciones lo traen. */
var FC=(function(){try{return JSON.parse(localStorage.getItem('pj_fc_v1'))||{}}catch(e){return {}}})();
function fcTake(pid,json){
  var byKey={};
  (json.liveData||[]).forEach(function(e){if(e.entityType==='ATTRACTION'&&e.forecast&&e.forecast.length)byKey[mkey(e.name)]=e.forecast});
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
  if(!Object.keys(out).length)return;
  FC[pid]={d:d,r:out};
  try{localStorage.setItem('pj_fc_v1',JSON.stringify(FC))}catch(e){}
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
  f.p.forEach(function(x){if(x[0]<from||busy[x[0]])return;if(!best||x[1]<best.w)best={h:x[0],w:x[1]}});
  return best;
}
function fcPeak(r){var f=fcOf(r),pk=null;if(!f)return null;f.p.forEach(function(x){if(!pk||x[1]>pk.w)pk={h:x[0],w:x[1]}});return pk}
function fcT(h){return (h<10?'0':'')+h+':00'}
function fcStrip(r,day){
  var f=fcOf(r);
  if(!f)return FC[r.park]&&!r.o.closed?'<p class="fine" style="margin:8px 0 0">📈 Esta atracción no trae pronóstico de fila por hora.</p>':'';
  var mx=1,best=fcBest(r,day),pk=fcPeak(r),n=isToday(day)&&fcSame(day,f)?nowMin():null,nh=n===null?-1:Math.floor(n/60);
  f.p.forEach(function(x){if(x[1]>mx)mx=x[1]});
  var cols=f.p.map(function(x){
    var c=x[1]<=20?'g':(x[1]<=45?'y':'r');
    return '<span class="fcc'+(x[0]===nh?' now':'')+(best&&x[0]===best.h?' best':'')+'"><em>'+x[1]+'</em><i class="'+c+'" style="height:'+Math.max(4,Math.round(x[1]/mx*60))+'px"></i><small>'+x[0]+'</small></span>';
  }).join('');
  var it=day.items[r.id];
  return '<div class="fc"><div class="fch"><b>📈 Fila estimada por hora</b></div>'+
    '<div class="fcb" role="img" aria-label="Fila estimada por hora'+(best?': menos fila a las '+best.h+' h, unos '+best.w+' minutos':'')+(pk?'; más fila a las '+pk.h+' h, unos '+pk.w+' minutos':'')+'">'+cols+'</div>'+
    '<p class="fine" style="margin:6px 0 0">'+(best?'Menos fila: <b>'+best.h+' h · ~'+best.w+' min</b>':'Ya no quedan horas libres en el pronóstico')+(pk&&(!best||pk.w>best.w)?' · Más fila: '+pk.h+' h · ~'+pk.w+' min':'')+'. Minutos arriba, hora abajo (hora de Orlando). '+esc(fcRef(day,f))+'</p>'+
    (it&&!it.ll&&best&&it.time!==fcT(best.h)?'<div class="rg"><button class="useb" data-act="fcuse" data-id="'+r.id+'" data-t="'+fcT(best.h)+'">Poner a las '+fcT(best.h)+' (~'+best.w+' min de fila)</button></div>':'')+'</div>';
}
function fcBadge(r,day){
  if(isToday(day)||r.o.closed)return '';
  var b=fcBest(r,day);return b?'<span class="b b0">📈 Menos fila '+b.h+' h · ~'+b.w+' min</span>':'';
}
/* Atracciones del plan sin hora ni Lightning Lane que tienen pronóstico */
function fcLoose(day){return planList(day).filter(function(x){return !x.it.time&&!x.it.ll&&!dn(day,x.r.id)&&fcOf(x.r)})}
function fcCard(day){
  var L=fcLoose(day);if(!L.length)return '';
  return '<div class="card"><h2 style="margin:0 0 2px;font-size:15px">📈 Acomodar por las filas</h2><p class="fine" style="margin:0 0 8px">Tenés '+L.length+' sin hora y sin Lightning Lane con pronóstico de fila. Le pongo a cada una la hora con menos espera que no se pise con lo que ya tenés. Después podés cambiar cualquiera.</p><button class="btn" data-act="fcauto">Ponerles la mejor hora</button></div>';
}
function fcAuto(day){
  var L=fcLoose(day).map(function(x){var b=fcBest(x.r,day),p=fcPeak(x.r);return {x:x,g:(p?p.w:0)-(b?b.w:0)}}).sort(function(a,b){return b.g-a.g}),n=0;
  L.forEach(function(o){var b=fcBest(o.x.r,day);if(b){day.items[o.x.r.id].time=fcT(b.h);delete day.items[o.x.r.id].end;n++}});
  return n;
}
