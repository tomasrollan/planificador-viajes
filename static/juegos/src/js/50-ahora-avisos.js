/* ---- Qué hago ahora, avisos, imperdibles, altura, shows y resumen ---- */
var HMIN={'The Barnstormer':89,'Big Thunder Mountain Railroad':97,'Seven Dwarfs Mine Train':97,'Space Mountain':112,"Tiana's Bayou Adventure":102,'Tomorrowland Speedway':81,'TRON Lightcycle / Run':122,
 'Guardians of the Galaxy: Cosmic Rewind':107,'Mission: SPACE':102,"Soarin' Around the World":102,'Test Track':102,
 'Alien Swirling Saucers':81,'Millennium Falcon: Smugglers Run':97,"Rock 'n' Roller Coaster Starring The Muppets":122,'Slinky Dog Dash':97,'Star Tours - The Adventure Continues':102,'Star Wars: Rise of the Resistance':102,'The Twilight Zone Tower of Terror':102,
 'Avatar Flight of Passage':112,'Expedition Everest - Legend of the Forbidden Mountain':112,'Kali River Rapids':97};
/* Cuánto lleva cada atracción una vez que entrás: [minutos del recorrido o show, minutos extra de embarque o pre-show].
   Recorridos según la lista de wdwinfo.com (revisada el 16/12/2026); el extra y las que no están en esa lista son estimaciones propias. */
var DUR={'Walt Disney World Railroad':[20,2],'Main Street Vehicles':[5,2],'Jungle Cruise':[9,2],'Pirates of the Caribbean':[9,2],'The Magic Carpets of Aladdin':[2,3],"Walt Disney's Enchanted Tiki Room":[10,3],'Swiss Family Treehouse':[13,0],
 'Big Thunder Mountain Railroad':[4,2],"Tiana's Bayou Adventure":[11,2],'Country Bear Musical Jamboree':[12,3],'Haunted Mansion':[8,3],'The Hall of Presidents':[22,3],"Peter Pan's Flight":[3,2],'Seven Dwarfs Mine Train':[3,2],
 "it's a small world":[11,2],'Dumbo the Flying Elephant':[2,3],'Mad Tea Party':[2,3],"Mickey's PhilharMagic":[12,3],'The Barnstormer':[1,3],'The Many Adventures of Winnie the Pooh':[3,2],'Under the Sea - Journey of The Little Mermaid':[6,2],
 'Prince Charming Regal Carrousel':[2,3],'Enchanted Tales with Belle':[20,3],'Space Mountain':[3,2],'TRON Lightcycle / Run':[2,4],"Buzz Lightyear's Space Ranger Spin":[4,2],'Monsters, Inc. Laugh Floor':[11,4],'Tomorrowland Speedway':[5,2],
 'Astro Orbiter':[2,4],'Tomorrowland Transit Authority PeopleMover':[10,1],"Walt Disney's Carousel of Progress":[21,2],
 'Spaceship Earth':[15,2],'Disney & Pixar Short Film Festival':[18,2],'Journey Into Imagination with Figment':[11,2],'Guardians of the Galaxy: Cosmic Rewind':[4,8],'Test Track':[4,4],'Mission: SPACE':[6,5],"Soarin' Around the World":[5,4],
 'Living with the Land':[14,2],'The Seas with Nemo & Friends':[4,2],'Turtle Talk with Crush':[15,3],'Journey of Water, Inspired by Moana':[10,0],'Awesome Planet':[10,2],'Frozen Ever After':[5,2],"Remy's Ratatouille Adventure":[5,2],
 'Gran Fiesta Tour Starring The Three Caballeros':[8,2],'Beauty and the Beast Sing-Along':[15,2],'Reflections of China':[13,2],'The American Adventure':[29,3],'Canada Far and Wide':[12,2],
 "Mickey & Minnie's Runaway Railway":[5,3],"Rock 'n' Roller Coaster Starring The Muppets":[2,3],'The Twilight Zone Tower of Terror':[5,5],'Beauty and the Beast - Live on Stage':[30,3],'Fantasmic!':[30,5],'Disney Villains: Unfairly Ever After':[20,3],
 'Star Tours - The Adventure Continues':[5,3],'Indiana Jones Epic Stunt Spectacular!':[30,3],'For the First Time in Forever: A Frozen Sing-Along Celebration':[30,3],'Vacation Fun (Mickey Shorts Theater)':[10,2],'Star Wars: Rise of the Resistance':[18,0],
 'Millennium Falcon: Smugglers Run':[5,5],'Slinky Dog Dash':[2,2],'Toy Story Mania!':[8,2],'Alien Swirling Saucers':[2,3],'The Little Mermaid - A Musical Adventure':[17,3],'Disney Jr. Mickey Mouse Clubhouse Live!':[22,3],
 'Zootopia: Better Zoogether!':[10,3],'Kilimanjaro Safaris':[19,3],'Festival of the Lion King':[30,3],'Wildlife Express Train':[7,2],'Expedition Everest - Legend of the Forbidden Mountain':[3,2],'Kali River Rapids':[4,2],
 'Finding Nemo: The Big Blue... and Beyond!':[30,3],'Feathered Friends in Flight!':[25,3],'Avatar Flight of Passage':[5,10],"Na'vi River Journey":[5,2],'The Animation Experience at Conservation Station':[25,2]};
function durOf(r){var x=DUR[r.name];return x?x[0]+x[1]:0}
function durTxt(r){var n=durOf(r);return n?' · dura ~'+n+' min':''}
function hmin(r){return HMIN[r.name]||0}
/* Intensidad orientativa: 3 fuerte, 2 media, 1 baja, 0 no aplica (shows, senderos, personajes) */
var INT3={'The Twilight Zone Tower of Terror':1,'Mission: SPACE':1},INT2={'Mad Tea Party':1,'Astro Orbiter':1,'The Magic Carpets of Aladdin':0,'Dumbo the Flying Elephant':0};
function inten(r){
  if(r.t==='s'||r.t==='w'||r.t==='k')return 0;
  if(INT3[r.name]||hmin(r)>=107)return 3;
  if(r.name==='Tomorrowland Speedway')return 1;
  if(INT2[r.name]||hmin(r)>0)return 2;
  return 1;
}
function intBadge(r){var n=inten(r);return n?'<span class="b bi'+n+'" title="Intensidad orientativa"><i aria-hidden="true">'+(n===3?'▮▮▮':n===2?'▮▮▯':'▮▯▯')+'</i> '+(n===3?'Fuerte':n===2?'Media':'Baja')+'</span>':''}
var ALT=0;try{ALT=+localStorage.getItem('pj_alt_v1')||0}catch(e){}
function toMin(t){return /^\d\d:\d\d$/.test(t||'')?(+t.slice(0,2))*60+(+t.slice(3)):null}
function mm2t(m){m=((m%1440)+1440)%1440;var h=Math.floor(m/60),r=m%60;return (h<10?'0':'')+h+':'+(r<10?'0':'')+r}
function nowMin(){return toMin(nowOrl())}
function todayOrl(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).slice(0,10)}catch(e){return ''}}
function isToday(day){return !day.date||day.date===todayOrl()||evLate(day)}
function isFav(day,id){return !!(day.fav&&day.fav[id])}
function favStats(day,all){var t=0,dd=0;Object.keys(day.fav||{}).forEach(function(id){if(RIDES[id]&&(all?dps(day).indexOf(RIDES[id].park)>=0:RIDES[id].park===day.park)){t++;if(dn(day,id))dd++}});return {t:t,d:dd}}
function walkMin(m){return Math.max(1,Math.round(m*1.25/75))}
function llWins(day){
  var n=nowMin(),out=[];if(n===null||!isToday(day))return out;
  planList(day).forEach(function(x){
    if(!x.it.ll||dn(day,x.r.id))return;
    var s=toMin(x.it.time);if(s===null)return;
    var e=toMin(x.it.end),est=false;if(e===null||e<=s){e=s+60;est=true}
    out.push({r:x.r,it:x.it,s:s,e:e,est:est,st:n<s?'soon':(n<=e?'open':'late'),d:n<s?s-n:(n<=e?e-n:n-e),endTxt:mm2t(e)});
  });
  return out;
}
function cands(day,excl){
  var out=[];
  PK[day.park].lands.forEach(function(l){l.rides.forEach(function(r){
    if(r.o.closed||dn(day,r.id)>0||excl[r.id])return;
    if(ALT&&hmin(r)>ALT)return;
    var e=liveOf(r);if(!e||e.status!=='OPERATING'||e.wait==null)return;
    var walk=walkOf(r);
    out.push({r:r,wait:e.wait,walk:walk,fav:isFav(day,r.id),inPlan:!!day.items[r.id],score:e.wait+(walk||0)});
  })});
  return out;
}
function rank(a,b){
  /* la de menos espera (sumando la caminata) primero; a igualdad, tus imperdibles y lo de tu plan */
  var pa=(a.fav?2:0)+(a.inPlan?1:0),pb=(b.fav?2:0)+(b.inPlan?1:0);
  return a.score-b.score||pb-pa||(a.r.name<b.r.name?-1:1);
}
function whatNow(day){
  var L=LIVE[day.park],wins=llWins(day);
  var open=wins.filter(function(w){return w.st==='open'}).sort(function(a,b){return a.d-b.d})[0];
  var soon=wins.filter(function(w){return w.st==='soon'}).sort(function(a,b){return a.d-b.d})[0];
  var excl={};planList(day).forEach(function(x){if(x.it.ll)excl[x.r.id]=1});
  /* Si la de tu Lightning Lane está cerrada o con falla, no se manda a nadie ahí: se avisa y se sugiere otra cosa */
  var lead=open||null,hop=(soon&&soon.r.park!==day.park)?45:0;
  if(!lead&&soon&&soon.d<=15+hop)lead=soon;
  if(lead&&isDown(lead.r)){var alt=(L&&L.data)?cands(day,excl).sort(rank):[];return {kind:'down',w:lead,list:alt.slice(0,12)}}
  if(open)return {kind:'go',w:open};
  if(soon&&soon.d<=15+hop)return {kind:'head',w:soon,hop:hop};
  if(!(L&&L.data))return {kind:'wait',w:soon};
  var cs=cands(day,excl);
  if(soon){
    var fit=cs.filter(function(c){
      var back=(!hop&&LOC[c.r.id]&&LOC[soon.r.id])?walkMin(dist(LOC[c.r.id],LOC[soon.r.id])):5;
      c.cost=(c.walk||0)+c.wait+(durOf(c.r)||8)+back;return c.cost<=soon.d-hop;
    }).sort(rank);
    return {kind:fit.length?'fit':'nofit',w:soon,list:fit.slice(0,12)};
  }
  cs.sort(rank);
  return {kind:cs.length?'free':'none',list:cs.slice(0,12)};
}
function goBtn(r,txt){return LOC[r.id]?'<a class="mini" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit" href="'+mapsUrl(r)+'" target="_blank" rel="noopener">'+(txt||'🧭 Ir')+'</a>':''}
function candRow(c,day){
  return '<div class="sgr"><div class="t"><b>'+(c.fav?'★ ':'')+esc(c.r.name)+'</b><span class="sub">'+waitPill(c.r)+(distTxt(c.r)?' '+distTxt(c.r):'')+durTxt(c.r)+(c.inPlan?' · en tu plan':'')+'</span></div>'+
  (c.inPlan?'':'<button class="mini" data-act="sugadd" data-id="'+c.r.id+'">＋ Plan</button>')+goBtn(c.r)+'<button class="mini" data-act="done" data-id="'+c.r.id+'">✓ Hecha</button></div>';
}
function whyTxt(c){return 'es la de menos espera'+(POS?' sumando la caminata':'')+(c.fav?' y es una de tus imperdibles':(c.inPlan?' y está en tu plan':''))}
function nowHtml(day){
  var x=whatNow(day),L=LIVE[day.park],w=x.w,tot=(x.list||[]).length;
  if(tot){var off=((U.nowOff||0)%tot+tot)%tot;if(tot<=3)off=0;x.off=off;x.list=x.list.slice(off,off+3).concat(off+3>tot&&tot>3?x.list.slice(0,off+3-tot):[]);}
  var h='<section class="card nowc"><h2 class="h2">🧭 ¿Qué hago ahora?</h2>';
  if(x.kind==='go'){
    h+='<p class="big">⚡ Andá a <b>'+esc(w.r.name)+'</b>: tu Lightning Lane está abierta'+(w.est?' desde las '+w.it.time+'.':' hasta las '+w.endTxt+' (te quedan <b>'+w.d+' min</b>).')+'</p>'+
    '<div class="acts">'+goBtn(w.r,'🧭 Cómo llegar')+'<button class="mini" data-act="done" data-id="'+w.r.id+'">✓ Ya la hice</button></div>'+(distTxt(w.r)?'<p class="fine">'+distTxt(w.r)+'</p>':'');
  }else if(x.kind==='down'){
    h+='<p class="big">⚠️ <b>'+esc(w.r.name)+'</b> está '+((liveOf(w.r)||{}).status==='DOWN'?'cerrada por falla':'cerrada')+' ahora. Tu Lightning Lane es '+(w.st==='open'?(w.est?'desde las '+w.it.time:'hasta las '+w.endTxt+' (te quedan <b>'+w.d+' min</b>)'):'a las '+w.it.time+' (en '+fmtMin(w.d)+')')+'.</p>'+
    '<p class="fine" style="margin-top:0">No vayas todavía. Mirá la app de Disney: cuando una atracción falla durante tu franja, suelen cambiarte la reserva por un pase para volver más tarde o usar en otra. Acá te aviso cuando reabra.</p>'+
    (x.list.length?'<p style="margin:8px 0 2px"><b>Mientras tanto:</b></p>'+x.list.map(function(c){return candRow(c,day)}).join(''):'')+
    '<div class="acts">'+goBtn(w.r,'🧭 Cómo llegar')+'<button class="mini" data-act="done" data-id="'+w.r.id+'">✓ Ya la hice</button></div>';
  }else if(x.kind==='head'){
    h+='<p class="big">⚡ Andá yendo a <b>'+esc(w.r.name)+'</b>: tu Lightning Lane empieza en <b>'+fmtMin(w.d)+'</b> ('+w.it.time+')'+(x.hop?' y es en <b>'+esc(PK[w.r.park].name)+'</b>. Calculá unos 45 min para cambiar de parque':'')+'.</p><div class="acts">'+goBtn(w.r,'🧭 Cómo llegar')+'</div>'+(distTxt(w.r)?'<p class="fine">'+distTxt(w.r)+'</p>':'');
  }else if(x.kind==='wait'){
    h+=(w?'<p class="big">Tu próxima Lightning Lane: <b>'+esc(w.r.name)+'</b> a las '+w.it.time+' (en '+fmtMin(w.d)+').</p>':'')+'<p class="fine">Cuando carguen las esperas en vivo te digo qué conviene hacer.</p>';
  }else if(x.kind==='fit'){
    h+='<p class="big">Tenés <b>'+fmtMin(w.d)+'</b> hasta tu Lightning Lane de <b>'+esc(w.r.name)+'</b> ('+w.it.time+(w.r.park!==day.park?', en '+esc(PK[w.r.park].name)+': ya descuento 45 min del cambio de parque':'')+')'+(x.off?'. También te da para:':'. Te da para <b>'+esc(x.list[0].r.name)+'</b>: '+whyTxt(x.list[0])+'.')+'</p>'+x.list.map(function(c){return candRow(c,day)}).join('')+
    '<p class="fine">Cuento la fila, lo que dura cada atracción y la caminata de vuelta.</p>';
  }else if(x.kind==='nofit'){
    h+='<p class="big">Tenés <b>'+fmtMin(w.d)+'</b> hasta tu Lightning Lane de <b>'+esc(w.r.name)+'</b> ('+w.it.time+'). No te da para otra fila sin apurarte: buen momento para un snack, el baño o ir caminando tranquilos.</p><div class="acts">'+goBtn(w.r,'🧭 Cómo llegar')+'</div>';
  }else if(x.kind==='free'){
    h+=(x.off?'<p class="big">Otras opciones, de menor a mayor espera:</p>':'<p class="big">Ahora te conviene <b>'+esc(x.list[0].r.name)+'</b>: '+whyTxt(x.list[0])+'.</p>')+x.list.map(function(c){return candRow(c,day)}).join('');
  }else{
    h+='<p class="fine">No encontré atracciones abiertas con espera para sugerir ahora (o ya hiciste todas).</p>';
  }
  if(x.kind==='fit'||x.kind==='free'||x.kind==='nofit'||x.kind==='none'||x.kind==='down')h+='<div class="acts">'+(tot>3?'<button class="mini" data-act="nowmore">🔄 Ver otras opciones</button>':'')+'<button class="mini" data-act="nowref">Actualizar esperas</button></div>';
  var foot=[];
  if(L&&L.data)foot.push('Esperas de hace '+Math.max(0,Math.round((Date.now()-L.ts)/60000))+' min.');
  if(!isToday(day))foot.push('Este día tiene otra fecha: uso las esperas de ahora, sin tus franjas.');
  if(ALT)foot.push('Con el filtro de altura ('+ALT+' cm).');
  if(dps(day).length>1)foot.push('📍 Te ubico en '+PK[day.park].name+(POS?'':' (el primero del día, o el que confirmaste)')+'.');
  h+='<p class="fine" style="margin-bottom:0">'+foot.join(' ')+(!POS&&Object.keys(LOC).length?' <button class="lnk" data-act="near" style="margin:0;min-height:36px">📍 Usar mi ubicación</button>':'')+'</p>';
  return h+'</section>';
}
var EVTS=[],PREVST={},ALHIT={};
function watchLive(){
  pushSync();
  var day=cur(),news=[],gone=false;
  Object.keys(RIDES).forEach(function(id){
    var r=RIDES[id],e=liveOf(r);if(!e||!e.status)return;
    var up=e.status==='OPERATING',now=up?'u':'d',pv=PREVST[id];PREVST[id]=now;
    if(dps(day).indexOf(r.park)<0)return;
    var th=day.al&&day.al[id];
    var care=(day.items[id]&&!dn(day,id))||isFav(day,id)||th;
    if(pv&&care&&pv!==now){EVTS=EVTS.filter(function(x){return x.id!==id});EVTS.push({id:id,up:up,t:Date.now()});news.push((up?'🟢 Reabrió ':'⚠️ Se cerró ')+r.name)}
    if(th&&up&&e.wait!=null&&e.wait<=th&&!dn(day,id)){news.push('🔔 '+r.name+' bajó a '+e.wait+' min');EVTS=EVTS.filter(function(x){return x.id!==id});EVTS.push({id:id,q:e.wait,th:th,t:Date.now()});delete day.al[id];gone=true}
  });
  EVTS=EVTS.filter(function(x){return Date.now()-x.t<45*60000});
  if(gone)save();
  if(news.length){toast(news[0]+(news.length>1?' (+'+(news.length-1)+' avisos)':''));try{if(navigator.vibrate)navigator.vibrate([120,80,120])}catch(e){}}
}
function alertsHtml(day){
  var h='',n=nowMin();
  /* En Mi plan, «¿Qué hago ahora?» ya habla de tu próxima Lightning Lane: no se repite acá arriba */
  var wn=(U.view==='plan'&&isToday(day))?whatNow(day):null,dup=wn&&wn.w?wn.w.r.id:'',dwn=wn&&wn.kind==='down'?wn.w.r.id:'';
  llWins(day).forEach(function(w){
    if(w.r.id===dup&&w.st!=='late')return;
    var go=LOC[w.r.id]?'<a href="'+mapsUrl(w.r)+'" target="_blank" rel="noopener">🧭 Ir</a>':'';
    /* Si está cerrada, no se manda a nadie: se avisa la franja y que espere */
    if(isDown(w.r)&&(w.st==='open'||(w.st==='soon'&&w.d<=30))){
      h+='\u0001<div class="al bad"><span>⚠️ <b>'+esc(w.r.name)+'</b> está '+((liveOf(w.r)||{}).status==='DOWN'?'cerrada por falla':'cerrada')+'. Tu Lightning Lane es '+(w.st==='open'?(w.est?'desde las '+w.it.time:'hasta las '+w.endTxt):'a las '+w.it.time)+': no vayas todavía y mirá la app de Disney.</span></div>';
      return;
    }
    if(w.st==='open')h+='\u0001<div class="al go"><span>⚡ <b>'+esc(w.r.name)+'</b>: tu Lightning Lane está abierta'+(w.est?' desde las '+w.it.time:' · te quedan <b>'+w.d+' min</b> (hasta '+w.endTxt+')')+'</span>'+go+'</div>';
    else if(w.st==='soon'&&w.d<=30)h+='\u0001<div class="al"><span>⚡ <b>'+esc(w.r.name)+'</b>: tu Lightning Lane empieza en <b>'+w.d+' min</b> ('+w.it.time+')</span>'+go+'</div>';
    else if(w.st==='late'&&!w.est&&w.d<=45)h+='\u0001<div class="al bad"><span>⚠️ La franja de <b>'+esc(w.r.name)+'</b> terminó hace '+w.d+' min. Fijate en la app de Disney si todavía te dejan pasar.</span></div>';
  });
  if(isToday(day)&&n!==null)Object.keys(day.xs||{}).forEach(function(k){
    var x=day.xs[k],s=toMin(x.t);
    if(!x.d&&s!==null&&s-n>=0&&s-n<=30)h+='\u0001<div class="al"><span>🎆 <b>'+esc(x.n)+'</b> empieza en <b>'+(s-n)+' min</b> ('+x.t+')</span></div>';
  });
  EVTS.forEach(function(x){
    var r=RIDES[x.id];if(!r||dps(day).indexOf(r.park)<0)return;
    if(x.q==null&&!x.up&&x.id===dwn)return;
    if(x.q!=null){h+='\u0001<div class="al ok"><span>🔔 <b>'+esc(r.name)+'</b> bajó a <b>'+x.q+' min</b> (pediste aviso con '+x.th+' o menos).</span>'+(LOC[r.id]?'<a href="'+mapsUrl(r)+'" target="_blank" rel="noopener">🧭 Ir</a>':'')+'<button data-act="evx" data-id="'+x.id+'" aria-label="Cerrar aviso">✕</button></div>';return}
    h+='\u0001<div class="al '+(x.up?'ok':'bad')+'"><span>'+(x.up?'🟢 <b>'+esc(r.name)+'</b> reabrió':'⚠️ <b>'+esc(r.name)+'</b> '+((liveOf(r)||{}).status==='DOWN'?'cerró por una falla':'se cerró'))+'</span><button data-act="evx" data-id="'+x.id+'" aria-label="Cerrar aviso">✕</button></div>';
  });
  return h;
}
function renderAlerts(){
  var d=cur(),el=document.getElementById('alerts');if(!el)return;
  routeLoad();
  var a=alertsHtml(d).split('\u0001').filter(Boolean),nu=pushNudge(d);if(nu)a.push(nu);
  var lim=U.view==='plan'?2:1,x=a.length-lim,now=U.view==='plan'&&S.days.some(dayHas)?nowHtml(dv(d,here(d))):'';
  var ha=hopAsk(d),ga=geoAsk(d);if(ga)a.unshift(ga);if(ha)a.unshift(ha);
  if(U.upd)a.unshift('<div class="al ok"><span>✨ Hay una versión nueva de la app.</span><button data-act="reloadapp">Actualizar</button></div>');
  el.innerHTML=((x>0&&!U.alx)?a.slice(0,lim).join('')+'<button class="lnk alx" data-act="alx" aria-expanded="false">Ver '+x+' aviso'+(x>1?'s':'')+' más</button>':a.join('')+(x>0?'<button class="lnk alx" data-act="alx" aria-expanded="true">Ver menos</button>':''))+now;
}
function mHide(){document.getElementById('cmodal').hidden=true;U.modal=null}
function bellBtn(r,day){var c=day.al&&day.al[r.id];return '<button class="mini'+(c?' on':'')+'" data-act="bell" data-id="'+r.id+'">🔔 '+(c?'Aviso: '+c+' min o menos':'Avisarme si baja la fila')+'</button>'}
function bellModal(id){
  var r=RIDES[id];if(!r)return;U.bell=id;var d=cur(),e=liveOf(r),c=d.al&&d.al[id];
  capShow('<h2>🔔 Avisarme si baja la fila</h2><p><b>'+esc(r.name)+'</b>'+(e&&e.wait!=null?' · ahora '+e.wait+' min':'')+'</p><p class="fine">Te aviso una sola vez, cuando la espera sea igual o menor a esto. Después el aviso se quita solo.</p><div class="opt">'+
  [15,20,30,45,60].map(function(m){return '<button class="tchip'+(c===m?' on':'')+'" data-act="alset" data-id="'+id+'" data-m="'+m+'">'+m+' min</button>'}).join('')+
  '</div>'+pushLine()+'<div class="acts">'+(c?'<button class="btn ghost" data-act="alset" data-id="'+id+'" data-m="0">Quitar aviso</button>':'')+'<button class="btn ghost" data-act="mclose">Cerrar</button></div>');
}
function altModal(){
  capShow('<h2>📏 Filtro por altura</h2><p>¿Cuánto mide la persona más bajita del grupo? Oculto las atracciones que piden más altura.</p><div class="row2"><label>Altura en cm <input type="number" id="altin" inputmode="numeric" min="60" max="220" value="'+(ALT||'')+'" style="width:110px"></label></div>'+
  '<p class="fine">Alturas mínimas de la página oficial de Disney (revisadas el 16/12/2026). En la entrada de cada atracción miden: confirmá ahí.</p><div class="acts"><button class="btn" data-act="altok">Aplicar</button>'+(ALT?'<button class="btn ghost" data-act="altno">Quitar filtro</button>':'')+'<button class="btn ghost" data-act="mclose">Cancelar</button></div>');
}
var SHOWS={};
/* Duración de los shows con horario. La fuente de horarios no la trae (el fin viene igual al inicio), así que va en esta tabla:
   Disney (planDisney y la ficha del desfile) y guías para Starlight y Friendship Faire. Revisada el 16/12/2026. */
var SDUR=[['happily ever after',18],['festival of fantasy',12],['starlight',12],['friendship faire',23],['dapper dans',20],['let the magic begin',5],['fantasmic',29],['unfairly ever after',18]];
function showDur(nm){var k=String(nm).toLowerCase();for(var i=0;i<SDUR.length;i++){if(k.indexOf(SDUR[i][0])>=0)return SDUR[i][1]}return 0}
function isParade(nm){return /parade|starlight|cavalcade/i.test(nm)}
function parseShows(pid,json){
  var td=todayOrl(),out=[];
  (json.liveData||[]).forEach(function(e){
    if(!e||e.entityType!=='SHOW'||!Array.isArray(e.showtimes))return;
    var nm=String(e.name||'');
    if(!nm||/\b(meet|join|pals)\b/i.test(nm))return;
    var ts=[];
    var en={},du=0;
    e.showtimes.forEach(function(s){
      var st=s&&s.startTime;if(typeof st!=='string'||st.slice(0,10)!==td)return;
      var t=hhmm(st);if(!t||ts.indexOf(t)>=0)return;ts.push(t);
      /* la duración sale del horario de fin, cuando la fuente lo trae */
      var a=Date.parse(st),b=Date.parse(s.endTime||''),m=Math.round((b-a)/60000);
      if(m>=3&&m<=120){en[t]=hhmm(s.endTime);if(!du)du=m}
    });
    if(!du)du=showDur(nm);
    if(ts.length)out.push({n:nm.slice(0,80),k:slug(nm).slice(0,60),ts:ts.sort(),en:en,du:du});
  });
  out.sort(function(a,b){return a.ts[0]<b.ts[0]?-1:a.ts[0]>b.ts[0]?1:(a.n<b.n?-1:1)});
  return out;
}
/* Dónde es un show: la zona de la atracción más cercana, y qué tan lejos estás */
function showWhere(park,key){
  var p=SLOC[park+'|'+key];if(!p)return '';
  var best=null,bd=1e9;
  Object.keys(LOC).forEach(function(id){var r=RIDES[id];if(!r||r.park!==park)return;var m=dist(p,LOC[id]);if(m<bd){bd=m;best=r}});
  var h='📍 '+(best?esc(best.land)+(bd<120?' · al lado de '+esc(best.name):(bd<400?' · cerca de '+esc(best.name):'')):'Ver en el mapa');
  if(POS){var m2=dist(POS,p);if(m2<=3000)h+=' · a '+(m2<950?(Math.round(m2/10)*10)+' m':(m2/1000).toFixed(1).replace('.',',')+' km')+' de vos'}
  return '<span class="sub">'+h+' · <a href="https://www.google.com/maps/dir/?api=1&destination='+p[0]+','+p[1]+'&travelmode=walking" target="_blank" rel="noopener">🧭 Ir</a></span>';
}
function showsHtml(day){
  var L=SHOWS[day.park];if(!L||!L.length||!isToday(day))return '';
  var n=nowMin(),xs=day.xs||{},cnt=Object.keys(xs).length;
  var h='<section class="land"><button class="lhead" data-act="shows" aria-expanded="'+(!!U.shows)+'"><span>🎆 Shows y desfiles de hoy'+(cnt?'<span class="cnt">'+cnt+'</span>':'')+'</span><small>'+L.length+' · '+(U.shows?'ocultar':'ver')+'</small></button>';
  if(U.shows){
    var nx=function(s){for(var i=0;i<s.ts.length;i++){if(n===null||toMin(s.ts[i])>=n-10)return s.ts[i]}return '99:99'};
    L=L.slice().sort(function(a,b){var x=nx(a),y=nx(b);return x<y?-1:x>y?1:(a.n<b.n?-1:1)});
    h+='<div class="lbody"><p class="fine" style="margin:0 0 4px">Tocá un horario para sumarlo a tu plan (hora de Orlando). Pueden cambiar por clima: confirmá en la app de Disney.</p>'+L.map(function(s){
      var chips=s.ts.map(function(t){
        var k=s.k+'@'+t,on=!!xs[k],past=n!==null&&toMin(t)<n-10;
        if(past&&!on)return '';
        return '<button class="tchip'+(on?' on':'')+'" data-act="xtog" data-k="'+esc(k)+'" data-n="'+esc(s.n)+'" data-t="'+t+'" data-e="'+(s.en[t]||(s.du&&toMin(t)+s.du<1440?mm2t(toMin(t)+s.du):''))+'" aria-pressed="'+on+'">'+t+(on?' ✓':'')+'</button>';
      }).join('');
      return chips?'<div class="shw"><b>'+esc(s.n)+'</b>'+(s.du?'<span class="sub">'+(isParade(s.n)?'Desfile · tarda ~'+s.du+' min en pasar':'Show · dura ~'+s.du+' min')+'</span>':'')+showWhere(day.park,s.k)+'<div>'+chips+'</div></div>':'';
    }).join('')+'</div>';
  }
  return h+'</section>';
}
/* vistos=false: los que faltan ver (arriba del plan); vistos=true: los ya vistos (van con las hechas) */
function showsCount(day,vistos){var xs=day.xs||{};return Object.keys(xs).filter(function(k){return !!xs[k].d===!!vistos}).length}
function showsPlan(day,vistos){
  var xs=day.xs||{},ks=Object.keys(xs).filter(function(k){return !!xs[k].d===!!vistos}).sort(function(a,b){return xs[a].t<xs[b].t?-1:1});
  if(!ks.length)return '';
  return '<div class="card"><h2 style="margin:0 0 2px;font-size:15px">🎆 Shows y desfiles'+(vistos?' vistos':'')+'</h2>'+ks.map(function(k){
    return '<div class="sgr'+(xs[k].d?' vis':'')+'"><div class="t"><b>'+esc(xs[k].n)+'</b>'+(xs[k].d?'<span class="b bd">✅ Visto</span>':'')+'<span class="sub">'+xs[k].t+(xs[k].e?'–'+xs[k].e+' · dura ~'+(toMin(xs[k].e)-toMin(xs[k].t))+' min':'')+' · hora de Orlando</span>'+(function(){var kk=k.split('@')[0],w='';dps(day).some(function(pk){w=showWhere(pk,kk);return !!w});return w})()+'</div><button class="mini" data-act="xrm" data-k="'+esc(k)+'" aria-label="Quitar '+esc(xs[k].n)+'">✕</button><button class="pdone sm'+(xs[k].d?' on':'')+'" data-act="xdone" data-k="'+esc(k)+'" aria-pressed="'+(!!xs[k].d)+'" aria-label="'+(xs[k].d?'Desmarcar ':'Marcar como visto: ')+esc(xs[k].n)+'">✓</button></div>';
  }).join('')+'</div>';
}
function resumen(day){
  var ids=Object.keys(day.done||{}).filter(function(id){return RIDES[id]&&dn(day,id)>0});
  if(!ids.length&&!Object.keys(day.xs||{}).some(function(k){return day.xs[k].d}))return '';
  var pas=0,ll=0,top=null,lw=null;
  ids.forEach(function(id){
    var x=day.done[id];pas+=x.n;
    if(day.items[id]&&day.items[id].ll)ll++;
    if(x.n>1&&(!top||x.n>day.done[top].n))top=id;
    if(x.w&&(!lw||x.w>day.done[lw].w))lw=id;
  });
  var fs=favStats(day,true),xs=day.xs||{},xk=Object.keys(xs).sort(function(a,b){return xs[a].t<xs[b].t?-1:1});
  var out='🌙 *Resumen del día*'+(day.title?' · '+day.title:'')+'\n'+parkNames(day)+(day.date?' · '+fmtDate(day.date):'')+'\n\n';
  if(ids.length)out+='🎢 Hicimos '+ids.length+' atracci'+(ids.length===1?'ón':'ones')+(pas>ids.length?' ('+pas+' subidas contando las repetidas)':'')+'\n';
  if(ll)out+='⚡ '+ll+' con Lightning Lane\n';
  if(top)out+='🔁 La que más repetimos: '+RIDES[top].name+' ×'+day.done[top].n+'\n';
  if(lw)out+='⏱ La fila más larga: '+RIDES[lw].name+' ('+day.done[lw].w+' min)\n';
  if(fs.t)out+='⭐ Imperdibles: '+fs.d+' de '+fs.t+'\n';
  var xv=xk.filter(function(k){return xs[k].d});
  if(xv.length)out+='🎆 Shows que vimos: '+xv.map(function(k){return xs[k].n}).join(', ')+'\n';
  ids.sort(function(a,b){var ta=doneAt(day,a)||'99',tb=doneAt(day,b)||'99';return ta<tb?-1:ta>tb?1:0});
  out+='\n'+ids.map(function(id){return '✅ '+RIDES[id].name+(day.done[id].n>1?' ×'+day.done[id].n:'')}).join('\n');
  return out;
}
