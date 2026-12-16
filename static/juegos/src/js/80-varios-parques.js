/* ---- Días con más de un parque ---- */
function dps(d){return (d.parks&&d.parks.length)?d.parks:[d.park]}
function dv(day,park){if(day.park===park)return day;var o=Object.create(day);o.park=park;return o}
var AT=null;try{AT=JSON.parse(localStorage.getItem('pj_at_v1'))}catch(e){AT=null}
function setAt(day,park){AT={d:day.id,p:park,f:todayOrl()};try{localStorage.setItem('pj_at_v1',JSON.stringify(AT))}catch(e){}}
/* En qué parque estás: por ubicación si está activada; si no, el que confirmaste o el primero del día. */
function here(day){
  var ps=dps(day);if(ps.length<2)return ps[0];
  if(POS&&isToday(day)){
    var best=null,bd=2500;
    Object.keys(LOC).forEach(function(id){var r=RIDES[id];if(!r||ps.indexOf(r.park)<0)return;var m=dist(POS,LOC[id]);if(m<bd){bd=m;best=r.park}});
    if(best)return best;
  }
  if(AT&&AT.d===day.id&&AT.f===todayOrl()&&ps.indexOf(AT.p)>=0)return AT.p;
  return ps[0];
}
function vpark(d){var p=U.pk[d.id],ps=dps(d);return (p&&ps.indexOf(p)>=0)?p:here(d)}
function parkNames(day){return dps(day).map(function(k){return PK[k].emoji+' '+PK[k].name}).join(' + ')}
function progAll(day){return dps(day).map(function(p){return progHtml(dv(day,p))}).join('')}
/* Sin ubicación: si tu próxima reserva es en otro parque y falta poco, preguntamos si ya estás ahí. */
var ATNO={};
function hopAsk(day){
  var ps=dps(day),n=nowMin();
  if(ps.length<2||POS||n===null||!isToday(day))return '';
  var h=here(day),nx=null;
  planList(day).forEach(function(x){var s=toMin(x.it.time);if(s===null||dn(day,x.r.id)||s<n-60)return;if(!nx||s<nx.s)nx={s:s,x:x}});
  if(!nx||nx.x.r.park===h||nx.s-n>40)return '';
  var p=nx.x.r.park;if(ATNO[day.id+p]&&Date.now()-ATNO[day.id+p]<10*60000)return '';
  return '<div class="al go"><span>🚌 Tu próxima reserva es en <b>'+esc(PK[p].name)+'</b>: '+esc(nx.x.r.name)+' a las '+nx.x.it.time+'. ¿Ya estás en ese parque?</span><button data-act="atyes" data-park="'+p+'">Sí</button><button data-act="atno" data-park="'+p+'">Todavía no</button></div>';
}
function geoAsk(day){
  if(GEO||GEONO||!navigator.geolocation||dps(day).length<2)return '';
  return '<div class="al"><span>📍 Este día tiene '+dps(day).length+' parques. Activá tu ubicación para que sepa en cuál estás.</span><button data-act="near">Activar</button><button data-act="geono" aria-label="No, gracias">✕</button></div>';
}
