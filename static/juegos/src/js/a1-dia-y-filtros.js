function dayLabel(d,i){return dps(d).map(function(k){return PK[k].emoji}).join('')+' '+(d.date?(d.date===todayOrl()||evLate(d)?'Hoy':fmtDate(d.date)):'Día '+(i+1))}
/* Al abrir la app (o al refrescar) se arranca siempre en el día de hoy, si está cargado */
function goToday(){var t=todayOrl(),d=S.days.filter(function(x){return x.date===t})[0]||S.days.filter(function(x){return evLate(x)})[0];if(d&&S.cur!==d.id){S.cur=d.id;return true}return false}
/* La barra de días se rearma entera cada vez: sin esto volvía siempre al primer día del viaje.
   Se centra el día elegido cuando cambia (o al abrir); si no cambió, se respeta donde la dejó la persona. */
var DAYBAR_LAST=null;
function renderDaybar(){
  var bar=document.getElementById('daybar'),prev=bar.scrollLeft;
  var h=S.days.map(function(d,i){
    var on=d.id===S.cur;
    return '<button class="chip'+(on?' on':'')+'" role="tab" aria-selected="'+on+'" data-act="day" data-day="'+d.id+'"'+(on?' aria-label="'+esc(dps(d).map(function(k){return PK[k].name}).join(' y ')+(d.date?' '+fmtDate(d.date):''))+': cambiar parques o fecha"':'')+'>'+dayLabel(d,i)+(on?' <span aria-hidden="true">✎</span>':'')+'</button>';
  }).join('');
  bar.innerHTML=h+'<button class="chip add" data-act="addday">+ Día</button>';
  if(DAYBAR_LAST===S.cur){bar.scrollLeft=prev;return}
  var act=bar.querySelector('.chip.on');
  if(!act||!bar.clientWidth)return; /* barra oculta (ej. arranque guiado): se reintenta en el próximo render */
  DAYBAR_LAST=S.cur;
  var x=act.getBoundingClientRect().left-bar.getBoundingClientRect().left+bar.scrollLeft;
  bar.scrollLeft=Math.max(0,x-(bar.clientWidth-act.offsetWidth)/2);
}
function dayModal(){
  var d=cur();U.modal='day';
  var ps=dps(d);
  capShow('<h2>Tu día</h2><p class="fine" style="margin-top:0">¿A qué parques vas? Tocá para sumar o quitar. Si ese día cambiás de parque, marcá los dos: el número es el orden.</p><div class="parks">'+PARKS.map(function(p){
    var ix=ps.indexOf(p.id);
    return '<button class="park'+(ix>=0?' on':'')+'" data-act="dpk" data-park="'+p.id+'" aria-pressed="'+(ix>=0)+'">'+(ix>=0&&ps.length>1?'<b class="ord">'+(ix+1)+'</b> ':'')+p.emoji+' '+p.name+'</button>';
  }).join('')+'</div><div class="row2"><label>Fecha <input type="date" id="date" value="'+esc(d.date)+'"></label><button class="lnk" data-act="today" style="margin:0">Poner hoy</button></div>'+
  '<div class="acts"><button class="btn" data-act="mclose">Listo</button><button class="btn ghost" data-act="rmday">'+(S.days.length>1?'Quitar este día':'Vaciar el día')+'</button></div>');
}
function nFilt(){return (U.kind?1:0)+(U.calm?1:0)+(U.hideDone?1:0)+(U.onlyFav?1:0)+(U.onlyLL?1:0)+(U.short?1:0)+(U.noClosed?1:0)+(ALT?1:0)}
function renderControls(){
  var el=document.getElementById('controls'),d=cur();
  if(U.view!=='rides'){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  var n=nFilt();
  var opts=[['rec','Recomendadas'],['wait','Menor espera'],['waitmax','Mayor espera'],['near','Cerca de mí'],['zone','Por zona']];
  var ps=dps(d),vp=vpark(d);
  el.className='card'+(ps.length>1?' multi':'');
  el.innerHTML=(ps.length>1?'<div class="pks" role="group" aria-label="Parque" style="grid-template-columns:repeat('+ps.length+',1fr)">'+ps.map(function(k){
    var p=PK[k],n2=Object.keys(d.items).filter(function(id){return RIDES[id]&&RIDES[id].park===k}).length;
    return '<button class="pk'+(k===vp?' on':'')+'" data-act="park" data-park="'+k+'" aria-pressed="'+(k===vp)+'">'+p.emoji+' '+esc(p.name)+(n2?'<b>'+n2+'</b>':'')+'</button>';
  }).join('')+'</div>':'')+
  '<input type="search" id="q" placeholder="Buscar en '+esc(PK[vp].name)+'…" value="'+esc(U.q)+'" aria-label="Buscar atracción">'+
  '<div class="crow"><label class="tsel"><span>Ordenar</span><select id="sortsel" aria-label="Ordenar atracciones">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(U.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
  '<button class="pill'+(n?' on':'')+'" data-act="filters" aria-haspopup="dialog">Filtros'+(n?' · '+n:'')+'</button></div>'+
  '';
}
function ridesProg(d){var ps=parkStats(d),f=favStats(d);return '<p class="fine" style="margin:0 4px 8px">✅ <b>'+ps.done+'</b> de '+ps.total+' hechas'+(f.t?' · ⭐ <b>'+f.d+'</b> de '+f.t+' imperdibles':'')+'</p>'}
function filtModal(){
  U.modal='filt';
  var row=function(k,t,s){return '<button class="frow'+(U[k]?' on':'')+'" data-act="filt" data-k="'+k+'" role="switch" aria-checked="'+(!!U[k])+'"><span><b>'+t+'</b><small>'+s+'</small></span><i aria-hidden="true">'+(U[k]?'✓':'')+'</i></button>'};
  var kb=function(v,t){return '<button class="tchip'+(U.kind===v?' on':'')+'" data-act="kind" data-k="'+v+'" aria-pressed="'+(U.kind===v)+'">'+t+'</button>'};
  capShow('<h2>Filtros</h2><div class="flab" style="margin-top:4px">Qué ver</div><div class="opt" role="group" aria-label="Qué ver">'+kb('','Todo')+kb('ride','🎢 Solo atracciones')+kb('show','🎭 Solo shows y personajes')+'</div>'+row('hideDone','Sin hacer','Oculta las que ya hiciste')+row('onlyFav','⭐ Imperdibles','Solo las que marcaste con estrella')+row('onlyLL','⚡ Con Lightning Lane','Solo las que lo ofrecen')+row('short','🟢 Espera corta','20 minutos o menos en este momento')+row('noClosed','Abiertas ahora','Oculta las cerradas o con falla')+row('calm','Sin intensidad fuerte','Oculta las más movidas')+
  '<button class="frow'+(ALT?' on':'')+'" data-act="alt"><span><b>📏 Altura</b><small>'+(ALT?'Hasta '+ALT+' cm':'Oculta las que piden más altura')+'</small></span><i aria-hidden="true">'+(ALT?'✓':'›')+'</i></button>'+
  '<div class="acts"><button class="btn" data-act="mclose">Ver atracciones</button>'+(nFilt()?'<button class="btn ghost" data-act="filtclr">Quitar filtros</button>':'')+'</div>');
}
function renderTabs(){
  var n=count(cur());
  var t=function(v,ic,lab){return '<button class="ntab'+(U.view===v?' on':'')+'" data-act="tab" data-v="'+v+'"'+(U.view===v?' aria-current="page"':'')+'><span aria-hidden="true">'+ic+'</span><i style="font-style:normal">'+lab+'</i></button>'};
  document.getElementById('tabs').innerHTML=t('plan','📋','Mi plan'+(n?'<b class="cnt">'+n+'</b>':''))+'<button class="ncap" data-act="cap" aria-label="Cargar reservas desde capturas de la app de Disney"><span class="nci" aria-hidden="true">📷</span><span class="ncl">Reservas</span></button>'+t('rides','🎢','Atracciones');
}
function renderHint(){document.getElementById('hint').innerHTML=DEMO?demoBar():''}
