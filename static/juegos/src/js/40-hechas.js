/* ---- Hechas, progreso del día y sugerencias ---- */
function dn(day,id){return (day&&day.done&&day.done[id]&&day.done[id].n)||0}
function nowOrl(){try{return new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date())}catch(e){return ''}}
function markDone(d,id,delta){
  if(!RIDES[id])return;
  var snap=JSON.stringify(S);
  d.done=d.done||{};
  var x=d.done[id]||{n:0,t:''};
  x.n=Math.max(0,Math.min(99,x.n+delta));
  if(delta>0&&!POS&&dps(d).length>1&&isToday(d))setAt(d,RIDES[id].park);
  if(delta>0){x.t=(d.items[id]&&d.items[id].ll&&d.items[id].time&&x.n===1)?d.items[id].time:nowOrl();var le=liveOf(RIDES[id]),li=d.items[id];if(le&&le.wait!=null&&!(li&&li.ll))x.w=Math.max(x.w||0,le.wait)}
  if(x.n===0)delete d.done[id];else d.done[id]=x;
  save();renderBody();renderTabs();renderControls();
  U.undo={kind:'snap',snap:snap};
  toast(delta>0?'✅ '+RIDES[id].name+' · '+x.n+(x.n>1?' veces':' vez'):'Restaste una vez',true);
}
function parkStats(day){
  var total=0,done=0,passes=0;
  PK[day.park].lands.forEach(function(l){l.rides.forEach(function(r){
    if(r.o.closed)return;total++;
    var n=dn(day,r.id);if(n>0){done++;passes+=n}
  })});
  return {total:total,done:done,passes:passes,left:Math.max(0,total-done)};
}
function progHtml(day){
  var s=parkStats(day),pct=s.total?Math.round(s.done*100/s.total):0;
  return '<div class="prog"><div><b>'+s.done+'</b> hecha'+(s.done===1?'':'s')+' hoy'+(s.passes>s.done?' <span class="fine">('+s.passes+' pasadas contando las repetidas)</span>':'')+'</div>'+
  '<div class="bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+pct+'%"></i></div>'+
  '<div class="fine" style="margin:0">Te faltan <b>'+s.left+'</b> de las '+s.total+' atracciones de '+esc(PK[day.park].name)+' (sin contar las cerradas por obras).</div></div>';
}
function suggestions(day){
  var out=[];
  PK[day.park].lands.forEach(function(l){l.rides.forEach(function(r){
    if(r.o.closed||dn(day,r.id)>0)return;
    var e=liveOf(r);if(!e||e.status!=='OPERATING'||e.wait==null)return;
    var m=distOf(r),walk=(m!==null&&m<=3000)?Math.max(1,Math.round(m*1.25/75)):null;
    out.push({r:r,wait:e.wait,walk:walk,score:e.wait+(walk||0),inPlan:!!day.items[r.id],win:(r.ll&&e.ret&&e.ret.state==='AVAILABLE'&&e.ret.start)?e.ret.start:''});
  })});
  out.sort(function(a,b){return a.score-b.score||(a.r.name<b.r.name?-1:1)});
  return out.slice(0,5);
}
function sugCard(day){
  var L=LIVE[day.park],h='<div class="card"><h2 style="margin:0 0 2px;font-size:15px">💡 Para hacer ahora</h2>';
  if(!(L&&L.data))return h+'<p class="fine" style="margin:4px 0 0">Cuando carguen las esperas en vivo te sugiero qué conviene hacer.</p></div>';
  var list=suggestions(day);
  if(!list.length)return h+'<p class="fine" style="margin:4px 0 0">No encontré atracciones abiertas con espera para sugerir ahora (o ya hiciste todas).</p></div>';
  var ago=Math.max(0,Math.round((Date.now()-L.ts)/60000));
  h+='<p class="fine" style="margin:0 0 4px">Las que menos espera tienen'+(POS?', sumando lo que te queda caminando,':'')+' y que todavía no hiciste. Esperas de hace '+ago+' min.'+(!POS&&Object.keys(LOC).length?' <button class="lnk" data-act="near" style="margin:0;min-height:36px">📍 Usar mi ubicación</button>':'')+'</p>';
  return h+list.map(function(x){
    return '<div class="sgr"><div class="t"><b>'+esc(x.r.name)+'</b><span class="sub">'+waitPill(x.r)+(x.walk!=null?' 📍 ~'+x.walk+' min a pie':'')+(x.win?' ⚡ ventana libre '+x.win:'')+'</span></div>'+
    (x.inPlan?'<span class="b b2">En tu plan</span>':'<button class="mini" data-act="sugadd" data-id="'+x.r.id+'">＋ Plan</button>')+
    '<button class="mini" data-act="done" data-id="'+x.r.id+'">✓ Hecha</button></div>';
  }).join('')+'</div>';
}
