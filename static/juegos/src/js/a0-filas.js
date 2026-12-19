function llBadge(r){return r.ll?(r.ll===3?'<span class="b bll3">⚡ Single Pass</span>':'<span class="b bll">⚡ Multi Pass</span>'):''}
var LLX={1:'Multi Pass · Tier 1 (de las más pedidas): cuando elegís tus 3 primeras reservas del día, solo una puede ser de Tier 1. Las otras dos tienen que ser de Tier 2.',2:'Multi Pass · Tier 2: en tus 3 primeras reservas del día podés elegir las que quieras de este grupo.',3:'Single Pass: se compra aparte, solo para esta atracción. No entra en Multi Pass.',4:'Multi Pass: en este parque no hay Tiers, elegís las que quieras.'};
function favBtn(r,day){var fv=isFav(day,r.id);return '<button class="mini rfav'+(fv?' on':'')+'" data-act="fav" data-id="'+r.id+'" aria-pressed="'+fv+'">'+(fv?'★ Imperdible':'☆ Marcar imperdible')+'</button>'}
function doneBtns(r,day){
  var n=dn(day,r.id);
  return n?'<button class="doneb on" data-act="done" data-id="'+r.id+'">✅ Hecha ×'+n+' · sumar otra</button><button class="donem" data-act="undone" data-id="'+r.id+'" aria-label="Restar una vez">−</button>':'<button class="doneb" data-act="done" data-id="'+r.id+'">✓ Ya la hice</button>';
}
function ctl(r,it){
  var day=cur(),x=liveOf(r),h='<div class="rctl">';
  h+='<div class="rg">'+doneBtns(r,day)+(LOC[r.id]?'<a class="gob" href="'+mapsUrl(r)+'" target="_blank" rel="noopener">🧭 Cómo llegar</a>':'')+'<button data-act="info" data-id="'+r.id+'">ℹ️ De qué se trata</button></div>';
  h+=fcStrip(r,day);
  if(it){
    var win=(it.ll&&x&&x.ret&&x.ret.state==='AVAILABLE'&&x.ret.start)?'<button class="useb" data-act="usewin" data-id="'+r.id+'" data-t="'+x.ret.start+'" data-e="'+(x.ret.end||'')+'">Usar ventana '+x.ret.start+'</button>':'';
    h+='<div class="rg"><label class="tsel"><span>🕘 Hora</span><select data-act="time" data-id="'+r.id+'" aria-label="Hora de '+esc(r.name)+' (hora de Orlando)">'+(it.ll?timeOpts(it.time):fcOpts(it.time,r,day))+'</select></label>'+
    (r.ll?'<button class="llb'+(it.ll?' on':'')+'" data-act="llt" data-id="'+r.id+'" aria-pressed="'+(!!it.ll)+'">⚡ Lightning Lane'+(it.ll?' ✓':'')+'</button>':'')+win+'</div>';
  }
  if(r.ll)h+='<p class="fine" style="margin:8px 0 0">'+LLX[r.ll]+'</p>';
  h+='<div class="rg">'+favBtn(r,day)+bellBtn(r,day)+(it?'<button class="mini" data-act="rmitem" data-id="'+r.id+'">✕ Quitar del plan</button>':'<button class="mini" data-act="tog" data-id="'+r.id+'">＋ Agregar a Mi plan</button>')+'</div>';
  return h+'</div>';
}
function icoHtml(r){var t=TY[r.t];return '<span class="ico" data-rid="'+r.id+'" aria-hidden="true">'+(IMG[r.id]?'<img src="'+esc(IMG[r.id])+'" alt="" loading="lazy" referrerpolicy="no-referrer">':t[0])+'</span>'}
function resBadge(it){
  if(!it)return '';
  var w=winTxt(it);
  if(it.ll)return '<span class="b bres">⚡ Lightning Lane reservada'+(w?' · '+w:' · sin horario')+'</span>';
  return w?'<span class="b bplan">🕘 '+w+'</span>':'';
}
function rideRow(r,day,showLand){
  var it=day.items[r.id],sel=!!it,t=TY[r.t],li=liveInfo(r),fv=isFav(day,r.id),ac=day.al&&day.al[r.id],n=dn(day,r.id),off=!!r.o.closed,op=U.open===r.id&&!off;
  return '<div class="ride'+(sel?' sel':'')+(n?' dn':'')+(op?' open':'')+(off?' off':'')+'">'+
  '<div class="rrow"><button class="rhead" data-act="open" data-id="'+r.id+'" aria-expanded="'+op+'"'+(off?' disabled':'')+'>'+
  '<span class="icw">'+icoHtml(r)+(n?'<i class="okm" aria-hidden="true">✓</i>':'')+'</span>'+
  '<span class="rtxt"><b>'+(fv?'<span class="st" title="Imperdible">★</span> ':'')+esc(r.name)+'</b><span class="sub">'+t[1]+(showLand?' · '+esc(r.land):'')+durTxt(r)+(distTxt(r)?' · '+distTxt(r):'')+'</span><span class="tags">'+
  (off?'<span class="b b0">Cerrada</span>':(n?'<span class="b bd">✅ Hecha'+(n>1?' ×'+n:'')+'</span>':'')+wPill(r,day)+resBadge(it)+intBadge(r)+(it&&it.ll?'':llBadge(r))+(hmin(r)?'<span class="b b0">📏 '+hmin(r)+' cm</span>':'')+(ac?'<span class="b b0">🔔 '+ac+' min</span>':'')+fcBadge(r,day))+'</span>'+fcMini(r,day)+'</span></button>'+
  (off?'':'<button class="padd'+(sel?' on':'')+'" data-act="tog" data-id="'+r.id+'" aria-pressed="'+sel+'" aria-label="'+(sel?'Quitar de':'Agregar a')+' Mi plan: '+esc(r.name)+'">'+(sel?'✓ En plan':'＋ Plan')+'</button>')+'</div>'+
  (r.o.note?'<p class="rnote">'+esc(r.o.note)+'</p>':'')+
  (op&&li?'<p class="rlive">'+esc(li)+'</p>':'')+
  (op?ctl(r,it):'')+'</div>';
}

