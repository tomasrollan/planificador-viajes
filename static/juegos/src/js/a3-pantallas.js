function renderRides(day){
  var p=PK[day.park],q=U.q.trim(),h=ridesProg(day)+evBar(day)+(isFut(day)?planBar(day,p.id):planBar(day,p.id)+liveBar(p.id));
  if(p.notes.length)h+='<details class="pnote"><summary>ℹ️ Cierres y obras en este parque ('+p.notes.length+')</summary>'+p.notes.map(function(n){return '<p>• '+esc(n)+'</p>'}).join('')+'</details>';
  h+=showsHtml(day);
  if(U.sort==='rec'){
    var rc=[];p.lands.forEach(function(l){l.rides.forEach(function(r){if(passes(r))rc.push(r)})});
    rc.sort(function(a,b){return recKey(a,day)-recKey(b,day)||(a.name<b.name?-1:1)});
    if(!rc.length)return h+'<div class="empty">No hay atracciones con ese filtro.</div>'+infoBlock();
    return h+'<section class="land"><div class="lhead" style="cursor:default"><span>Recomendadas para vos</span><small>'+rc.length+'</small></div><p class="fine" style="margin:0;padding:8px 14px 0">Primero lo de tu plan y tus imperdibles; después, de menor a mayor espera.</p><div class="lbody">'+rc.map(function(r){return rideRow(r,day,true)}).join('')+'</div></section>'+infoBlock();
  }
  if(U.sort==='near'){
    var nr=[];p.lands.forEach(function(l){l.rides.forEach(function(r){if(passes(r))nr.push(r)})});
    nr.sort(byNear);
    if(!Object.keys(LOC).length)h+='<div class="lbar">Todavía no tenemos las ubicaciones de las atracciones (se cargan con internet).</div>';
    else if(!POS)h+='<div class="lbar">Buscando tu ubicación… Si te pide permiso, tocá «Permitir».</div>';
    else{var nd=distOf(nr[0]);if(nd!==null&&nd>3000)h+='<div class="lbar err">Parece que no estás en el parque: estás a unos '+Math.round(nd/1000)+' km. Las distancias son desde donde estás ahora.</div>'}
    if(!nr.length)return h+'<div class="empty">No hay atracciones con ese filtro.</div>'+infoBlock();
    return h+'<section class="land"><div class="lhead" style="cursor:default"><span>De más cerca a más lejos</span><small>'+nr.length+'</small></div><div class="lbody">'+nr.map(function(r){return rideRow(r,day,true)}).join('')+'</div></section>'+infoBlock();
  }
  if(U.sort==='wait'){
    var all=[];p.lands.forEach(function(l){l.rides.forEach(function(r){if(passes(r))all.push(r)})});
    all.sort(byWait);
    if(!all.length)return h+'<div class="empty">No hay atracciones con ese filtro.</div>'+infoBlock();
    return h+'<section class="land"><div class="lhead" style="cursor:default"><span>De menor a mayor espera</span><small>'+all.length+'</small></div><div class="lbody">'+all.map(function(r){return rideRow(r,day,true)}).join('')+'</div></section>'+infoBlock();
  }
  if(U.sort==='waitmax'){
    var mx=[];p.lands.forEach(function(l){l.rides.forEach(function(r){if(passes(r))mx.push(r)})});
    mx.sort(byWaitMax);
    if(!mx.length)return h+'<div class="empty">No hay atracciones con ese filtro.</div>'+infoBlock();
    return h+'<section class="land"><div class="lhead" style="cursor:default"><span>De mayor a menor espera</span><small>'+mx.length+'</small></div><p class="fine" style="margin:0;padding:8px 14px 0">Las de más fila son las que más ahorran con ⚡ Lightning Lane.</p><div class="lbody">'+mx.map(function(r){return rideRow(r,day,true)}).join('')+'</div></section>'+infoBlock();
  }
  var vis=[];
  p.lands.forEach(function(l,i){var rs=l.rides.filter(passes);if(rs.length)vis.push({l:l,i:i,rs:rs})});
  if(!vis.length)return h+'<div class="empty">No hay atracciones con ese filtro.</div>'+infoBlock();
  h+='<nav class="jump" aria-label="Ir a una zona">'+vis.map(function(x){return '<button class="jchip" data-act="jump" data-i="'+x.i+'">'+esc(x.l.n)+'</button>'}).join('')+'</nav>';
  vis.forEach(function(x){
    var key=p.id+'|'+x.l.n,open=!!q||!U.closed[key];
    var sel=x.l.rides.filter(function(r){return day.items[r.id]}).length;
    h+='<section class="land" id="land-'+p.id+'-'+x.i+'"><button class="lhead" data-act="land" data-key="'+esc(key)+'" aria-expanded="'+open+'"><span>'+esc(x.l.n)+(sel?'<span class="cnt">'+sel+'</span>':'')+'</span><small>'+x.rs.length+' · '+(open?'ocultar':'ver')+'</small></button>'+
    (open?'<div class="lbody">'+x.rs.map(function(r){return rideRow(r,day,false)}).join('')+'</div>':'')+'</section>';
  });
  return h+infoBlock();
}
function infoBlock(){
  return '<details class="info"><summary>Cómo funciona Lightning Lane</summary><ul>'+
  '<li><b>Multi Pass:</b> un pase pago por día. Reservás hasta 3 atracciones por adelantado, cada una con su franja horaria, y después de usar una podés sumar otra.</li><li><b>Tier 1 y Tier 2:</b> en Magic Kingdom, EPCOT y Hollywood Studios las atracciones de Multi Pass están en dos grupos. Tier 1 son las más pedidas: de tus 3 primeras reservas, solo una puede ser de Tier 1. Las de Tier 2 las elegís libremente.</li>'+
  '<li><b>Single Pass:</b> se compra aparte para las atracciones más pedidas (Seven Dwarfs, TRON, Cosmic Rewind, Rise of the Resistance, Flight of Passage). Máximo 2 por día.</li>'+
  '<li>La hora que pongas es la que querés ir (o el inicio de tu ventana), siempre en hora de Orlando. La reserva real se hace en la app oficial.</li>'+
  '<li>Fotos de Wikipedia / Wikimedia Commons, cada una con su licencia. Es una prueba: para producción se usarían las del proveedor oficial.</li></ul></details>';
}
function doneAt(day,id){var it=day.items[id],x=day.done&&day.done[id];return (it&&it.ll&&it.time)?it.time:((x&&x.t)||'')}
function planCard(x){
  var r=x.r,it=x.it,day=cur(),n=dn(day,r.id),op=U.open===r.id;
  return '<div class="pc'+(n?' dn':'')+(op?' open':'')+'">'+
  '<button class="phead" data-act="open" data-id="'+r.id+'" aria-expanded="'+op+'">'+icoHtml(r)+
  '<span class="pb"><span class="pt">'+(n?('Hecha'+(it.ll&&it.time?' en tu Lightning Lane de las '+winTxt(it):(doneAt(day,r.id)?' a las '+doneAt(day,r.id):''))):(winTxt(it)||'Sin hora')+(it.ll?' · ⚡ Lightning Lane':''))+'</span><b>'+(isFav(day,r.id)?'<span class="st">★</span> ':'')+esc(r.name)+'</b><small>'+PK[r.park].emoji+' '+esc(r.land)+(n?'':durTxt(r))+(!n&&distTxt(r)?' · '+distTxt(r):'')+(!n&&!it.ll&&isFut(day)&&fcAt(r,it.time)!=null?' · 📈 ~'+fcAt(r,it.time)+' min de fila a esa hora':'')+'</small> '+(n?'<span class="b bd">✅ Hecha'+(n>1?' ×'+n:'')+'</span>'+(isDown(r)?waitPill(r):''):wPill(r,day))+intBadge(r)+'</span></button>'+
  '<button class="pdone'+(n?' on':'')+'" data-act="'+(n?'open':'done')+'" data-id="'+r.id+'" aria-label="'+(n?'Ver opciones de ':'Marcar como hecha: ')+esc(r.name)+'">'+(n>1?'×'+n:'✓')+'</button>'+
  (op?ctl(r,it):'')+'</div>';
}
function b64e(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(t){t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';return JSON.parse(decodeURIComponent(escape(atob(t))))}
function planLink(days){
  var o={v:1,d:days.filter(function(d){return count(d)>0}).map(function(d){
    return {p:d.park,t:d.title||'',dt:d.date||'',i:planList(d).map(function(x){return [x.r.id,x.it.time||'',x.it.ll?1:0,x.it.end||'']})};
  })};
  return o.d.length?location.origin+location.pathname+(DEMO?'?demo':'')+'#p='+b64e(o):'';
}
function readImport(t){
  var o;try{o=b64d(t)}catch(e){return null}
  if(!o||o.v!==1||!Array.isArray(o.d))return null;
  var days=o.d.slice(0,14).map(function(d){
    if(!d||!PK[d.p])return null;
    var it={};(Array.isArray(d.i)?d.i.slice(0,80):[]).forEach(function(x){
      if(!Array.isArray(x)||!RIDES[x[0]])return;
      it[x[0]]={time:/^\d\d:\d\d$/.test(x[1])?x[1]:'',ll:!!x[2]&&RIDES[x[0]].ll>0};if(it[x[0]].time&&/^\d\d:\d\d$/.test(x[3]||''))it[x[0]].end=x[3];
    });
    return {id:uid(),park:d.p,date:/^\d{4}-\d\d-\d\d$/.test(d.dt)?d.dt:'',title:String(d.t||'').slice(0,60),items:it};
  }).filter(function(d){return d&&Object.keys(d.items).length});
  return days.length?days:null;
}
function waUrl(msg){return 'https://wa.me/?text='+encodeURIComponent(msg)}
function recKey(r,day){
  var e=liveOf(r),w=(e&&e.wait!=null)?e.wait:999,it=day.items[r.id];
  if(isFut(day)){var fb=fcBest(r,day);w=fb?fb.w:999;if(it){var fm=toMin(it.time);return fm===null?2000:fm}return (isFav(day,r.id)?100000:200000)+w}
  if(isDown(r))return 400000+w;
  if(dn(day,r.id))return 300000+w;
  if(it){var m=toMin(it.time);return m===null?2000:m}
  if(isFav(day,r.id))return 100000+w;
  return 200000+w;
}
function shareSheet(){
  var d=cur(),msg=dayMsg(d),multi=S.days.filter(function(x){return count(x)>0}).length>1;
  U.modal='share';
  capShow('<h2>Compartir</h2>'+
  (SY?'<button class="frow on" data-act="sala2"><span><b>👥 Plan en vivo · '+SY.code+'</b><small>'+esc(othersTxt())+' Tocá para invitar a alguien más.</small></span><i aria-hidden="true">›</i></button>'
     :'<button class="frow" data-act="sala2"><span><b>👥 En vivo con mi grupo</b><small>Recomendado: todos ven y editan el mismo plan al instante</small></span><i aria-hidden="true">›</i></button>')+
  (msg?'<a class="frow" href="'+waUrl(msg)+'" target="_blank" rel="noopener"><span><b>💬 Mandar el plan por WhatsApp</b><small>Un mensaje con las atracciones y los horarios</small></span><i aria-hidden="true">›</i></a>'+
  '<button class="frow" data-act="copy"><span><b>📋 Copiar el plan como texto</b><small>Para pegarlo donde quieras</small></span><i aria-hidden="true">›</i></button>':'<p class="fine">Cuando sumes atracciones a tu plan vas a poder mandarlo por WhatsApp.</p>')+
  (multi?'<button class="frow" data-act="copyall"><span><b>📋 Copiar todos los días</b><small>El plan completo del viaje</small></span><i aria-hidden="true">›</i></button>':'')+
  ((Object.keys(d.done||{}).length||Object.keys(d.xs||{}).some(function(k){return d.xs[k].d}))?'<button class="frow" data-act="resumen"><span><b>🌙 Resumen del día</b><small>Lo que hicieron hoy, para el grupo</small></span><i aria-hidden="true">›</i></button>':'')+
  '<div class="acts"><button class="btn ghost" data-act="mclose">Cerrar</button></div>');
}
function doneExtra(day){
  var ids=Object.keys(day.done||{}).filter(function(id){return RIDES[id]&&dn(day,id)>0&&!day.items[id]});
  ids.sort(function(a,b){var x=day.done[a].t||'',y=day.done[b].t||'';return x<y?-1:x>y?1:0});
  return {n:ids.length,h:ids.map(function(id){
    var r=RIDES[id],n=dn(day,id);
    return '<div class="pc dn"><div class="phead">'+icoHtml(r)+'<span class="pb"><span class="pt">'+(day.done[id].t?'Hecha a las '+day.done[id].t:'Hecha')+' · fuera del plan</span><b>'+esc(r.name)+'</b><small>'+PK[r.park].emoji+' '+esc(r.land)+'</small> <span class="b bd">✅ Hecha'+(n>1?' ×'+n:'')+'</span>'+(isDown(r)?waitPill(r):'')+intBadge(r)+'<button class="lnk" data-act="undone" data-id="'+id+'" style="display:block;margin:2px 0 0;min-height:32px">Desmarcar</button></span></div>'+
    '<span class="pdone on" role="img" aria-label="Hecha" style="display:grid;place-items:center">'+(n>1?'×'+n:'✓')+'</span></div>';
  }).join('')};
}
function renderPlan(day){
  var L=planList(day),prog=progAll(day),hasX=Object.keys(day.xs||{}).length>0;
  var top='';
  if(!L.length&&!hasX){
    var standalone=DEMO||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone;
    return '<section class="card"><h2 class="h2">Empezá tu día en '+esc(dps(day).map(function(k){return PK[k].name}).join(' y '))+'</h2><p style="margin:6px 0 0">Elegí lo que querés hacer o cargá tus reservas de Lightning Lane con el botón 📷. Acá vas a ver tu plan y qué conviene hacer en cada momento.</p>'+(SY?'':'<p style="margin:8px 0 0"><button class="lnk" data-act="sala2" style="margin:0">👥 ¿Te compartieron un plan? Unite con el código</button></p>')+'<div class="acts"><button class="btn" data-act="tab" data-v="rides">🎢 Elegir atracciones</button><button class="btn ghost" data-act="cap">📷 Cargar mis reservas</button></div></section>'+
    (function(){var dx=doneExtra(day),sv=showsCount(day,true),tot=dx.n+sv;return tot?'<h3>✅ Ya hechas ('+tot+')</h3><div>'+dx.h+'</div>'+showsPlan(day,true):''})()+
    (Object.keys(day.done||{}).length?'<div class="card sum">'+prog+'</div>':'')+
    (standalone?'':'<p class="fine" style="margin:0 4px"><b>Tenerla como app:</b> '+(isIos()?'tocá el botón Compartir del navegador y elegí «Agregar a inicio».'+(SY?' El ícono va a abrir ya unido al plan compartido '+SY.code+'.':''):'en Chrome tocá el menú ⋮ y elegí «Instalar app» o «Agregar a la pantalla principal».')+'</p>');
  }
  var w=warnings(day),e=estimate(day);
  /* La falla de tu Lightning Lane ya la cuenta «¿Qué hago ahora?»: no se repite en «Ojo con esto» */
  var wn0=isToday(day)?whatNow(day):null;if(wn0&&wn0.kind==='down')w=w.filter(function(t){return t.indexOf(wn0.w.r.name+' figura cerrada')!==0});
  var pend=L.filter(function(x){return !dn(day,x.r.id)}),dne=L.filter(function(x){return dn(day,x.r.id)});
  return top+'<div class="ch" style="margin:2px 2px 6px"><h2 class="h2">Tu plan</h2><button class="lnk" data-act="sala" style="margin:0">'+(SY?'👥 En vivo · '+SY.code:'↗ Compartir')+'</button></div><p class="fine" style="margin:0 2px 8px">Por orden de hora (hora de Orlando). Tocá <b>✓</b> cuando la hagas, o la tarjeta para cambiar la hora, el Lightning Lane o quitarla.'+(!POS&&Object.keys(LOC).length?' <button class="lnk" data-act="near" style="margin:0;min-height:36px">📍 Ver distancias</button>':'')+'</p>'+
  (w.length?'<div class="warn"><b>Ojo con esto</b><ul>'+w.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>':'')+
  evBar(day)+showsPlan(day,false)+fcCard(day)+
  '<div>'+(function(){
    var ord=dps(day);if(ord.length<2)return pend.map(planCard).join('');
    var timed=pend.filter(function(x){return x.it.time}),un=pend.filter(function(x){return !x.it.time}).sort(function(a,b){return ord.indexOf(a.r.park)-ord.indexOf(b.r.park)}),out='',last=null,sec='';
    timed.forEach(function(x){if(x.r.park!==last){out+='<div class="pdiv">'+(last===null?'':'🚌 Cambio a ')+PK[x.r.park].emoji+' '+esc(PK[x.r.park].name)+'</div>';last=x.r.park}out+=planCard(x)});
    last=null;un.forEach(function(x){if(x.r.park!==last){out+='<div class="pdiv">'+PK[x.r.park].emoji+' '+esc(PK[x.r.park].name)+' · sin hora</div>';last=x.r.park}out+=planCard(x)});
    return out;
  })()+'</div>'+
  (!pend.length&&L.length?'<div class="empty" style="padding:14px">🎉 ¡Hiciste todo lo del plan!</div>':'')+
  (function(){var dx=doneExtra(day),tot=dne.length+dx.n+showsCount(day,true);return tot?'<h3>✅ Ya hechas ('+tot+')</h3><div>'+dne.map(planCard).join('')+dx.h+'</div>'+showsPlan(day,true):''})()+
  '<div class="card sum" style="margin-top:14px">'+prog+'<div class="stats"><div><b>'+e.n+'</b><span>por hacer</span></div><div><b>⚡ '+e.ll+'</b><span>con Lightning Lane</span></div><div><b>'+(e.have?'~'+fmtMin(e.mins):'—')+'</b><span>de filas</span></div></div>'+
  '<p class="fine" style="margin-bottom:0">'+(e.have?(e.fc?'Filas estimadas con el pronóstico por hora, que es una referencia':'Filas estimadas con las esperas de ahora')+' (con Lightning Lane contamos ~5 min). '+(e.unk?'Sin dato en '+e.unk+'. ':''):'Cuando carguen las esperas en vivo vas a ver el tiempo estimado de filas.')+'</p></div>'+
  '<details class="more"><summary>Ponerle nombre al plan</summary><input type="text" id="ptitle" maxlength="60" placeholder="Ej: Familia Pérez" value="'+esc(day.title||'')+'" aria-label="Nombre del plan"><p class="fine">Aparece arriba del mensaje cuando lo compartís.</p></details>';
}
function renderBody(){
  var d=cur();
  document.getElementById('body').innerHTML=U.view==='rides'?renderRides(dv(d,vpark(d))):renderPlan(d);
  renderAlerts();
}
function renderAll(){renderDaybar();renderHint();renderControls();renderTabs();renderBody()}

