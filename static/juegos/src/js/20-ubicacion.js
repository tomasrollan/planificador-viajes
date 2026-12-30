/* ---- Ubicación de las atracciones, "Cerca de mí" y "Cómo llegar" ---- */
var LOC={},SLOC={},LK='pj_loc_v3',LOCT=0,POS=null,WID=null,GEO=false,LASTR=0;
try{var lc=JSON.parse(localStorage.getItem(LK));if(lc&&lc.m&&lc.t){LOC=lc.m;SLOC=lc.s||{};LOCT=lc.t}}catch(e){}
function parseLocs(pid,json){
  var byKey={};
  (json.children||[]).forEach(function(e){
    var l=e&&e.location;
    if(!l||typeof l.latitude!=='number'||typeof l.longitude!=='number')return;
    if(e.entityType==='ATTRACTION')byKey[mkey(e.name)]=[l.latitude,l.longitude];
    else if(e.entityType==='SHOW'){SLOC[pid+'|'+slug(String(e.name||'')).slice(0,60)]=[l.latitude,l.longitude];
      /* Varias de nuestro listado (Indiana Jones, Frozen Sing-Along…) la fuente las da como show: también sirven para «Cómo llegar» */
      if(!byKey[mkey(e.name)])byKey['s:'+mkey(e.name)]=[l.latitude,l.longitude]}
  });
  Object.keys(RIDES).forEach(function(id){
    var r=RIDES[id];if(r.park!==pid)return;
    var keys=[mkey(r.name)].concat((ALIAS[r.name]||[]).map(mkey)),pt=null;
    for(var i=0;i<keys.length&&!pt;i++)pt=byKey[keys[i]];
    for(i=0;i<keys.length&&!pt;i++)pt=byKey['s:'+keys[i]];
    if(pt)LOC[id]=pt;
  });
}
function loadLocs(){
  if(LOCT&&Date.now()-LOCT<30*864e5&&Object.keys(LOC).length>40)return Promise.resolve();
  return Promise.all(Object.keys(API).map(function(pid){
    var ctl=new AbortController(),to=setTimeout(function(){ctl.abort()},15000);
    return fetch('https://api.themeparks.wiki/v1/entity/'+API[pid]+'/children',{signal:ctl.signal}).then(function(r){
      if(!r.ok)throw new Error('http '+r.status);return r.json();
    }).then(function(j){parseLocs(pid,j);return 1}).catch(function(){return 0}).then(function(v){clearTimeout(to);return v});
  })).then(function(ok){
    if(ok.some(Boolean)&&Object.keys(LOC).length){LOCT=Date.now();try{localStorage.setItem(LK,JSON.stringify({t:LOCT,m:LOC,s:SLOC}))}catch(e){}}
    renderBody();
  });
}
function dist(a,b){
  var t=Math.PI/180,dA=(b[0]-a[0])*t,dO=(b[1]-a[1])*t;
  var x=Math.sin(dA/2)*Math.sin(dA/2)+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dO/2)*Math.sin(dO/2);
  return 12742000*Math.asin(Math.sqrt(x));
}
/* Caminata real por los senderos (cuando hay): metros y segundos desde donde estás hasta cada atracción */
var RT={o:null,t:0,d:{},busy:false,park:''};
/* La ruta a pie solo vale si es razonable: en algunos parques (Animal Kingdom) el mapa de senderos tiene tramos sin conectar
   y el cálculo da vueltas de kilómetros por afuera. Si se va a más del doble de la línea recta (+250 m), se usa la línea recta. */
function rtOk(x,id){var p=LOC[id];if(!x||!p||!RT.o)return false;return x.m<=dist(RT.o,p)*2.2+250}
function rtOf(r){return (POS&&RT.o&&RT.d[r.id]&&dist(POS,RT.o)<90&&rtOk(RT.d[r.id],r.id))?RT.d[r.id]:null}
function distOf(r){var x=rtOf(r);if(x)return x.m;var p=LOC[r.id];return (POS&&p)?dist(POS,p):null}
function walkOf(r){
  var x=rtOf(r);if(x)return Math.max(1,Math.round(x.s*1.2/60)); /* +20 % por la gente */
  var m=distOf(r);return (m!==null&&m<=3000)?Math.max(1,Math.round(m*1.25/75)):null;
}
function distTxt(r){
  var m=distOf(r);if(m===null)return '';
  if(m>3000)return '📍 a '+(m/1000).toFixed(m>20000?0:1).replace('.',',')+' km';
  if(m<40)return '📍 estás al lado';
  return '📍 '+(m<950?'a '+(Math.round(m/10)*10)+' m':'a '+(m/1000).toFixed(1).replace('.',',')+' km')+' · '+(rtOf(r)?'':'~')+walkOf(r)+' min a pie';
}
function routeLoad(){
  if(!POS||RT.busy||document.hidden)return;
  var d=cur(),pk=U.view==='rides'?vpark(d):here(d);
  if(RT.o&&RT.park===pk&&dist(POS,RT.o)<60&&Date.now()-RT.t<180000)return;
  var ids=Object.keys(RIDES).filter(function(id){return RIDES[id].park===pk&&LOC[id]}).slice(0,45);
  if(!ids.length)return;
  var near=ids.some(function(id){return dist(POS,LOC[id])<3000});if(!near)return;
  RT.busy=true;var o=POS.slice();
  api('GET','/api/ruta?o='+o[0].toFixed(5)+','+o[1].toFixed(5)+'&d='+ids.map(function(id){return LOC[id][0].toFixed(5)+','+LOC[id][1].toFixed(5)}).join('|')).then(function(res){
    var j=res.j;RT.busy=false;RT.t=Date.now();RT.park=pk;
    if(!j||!j.ok||!j.m){RT.o=o;RT.d={};return}
    var dd={};ids.forEach(function(id,i){if(j.m[i]!=null&&j.s[i]!=null)dd[id]={m:j.m[i],s:j.s[i]}});
    RT.o=o;RT.d=dd;
    var a=document.activeElement;if(a&&(a.tagName==='SELECT'||a.tagName==='INPUT'))renderAlerts();else renderBody();
  },function(){RT.busy=false;RT.t=Date.now();RT.o=o;RT.park=pk;RT.d={}});
}
function mapsUrl(r){var p=LOC[r.id];return p?'https://www.google.com/maps/dir/?api=1&destination='+p[0]+','+p[1]+'&travelmode=walking':''}
function byNear(a,b){
  var da=distOf(a),db=distOf(b);if(da===null)da=1e12;if(db===null)db=1e12;
  if(da!==db)return da-db;return a.name<b.name?-1:1;
}
function geoStart(){
  if(DEMO){setTimeout(demoPos,600);return}
  if(WID!=null||!navigator.geolocation)return;
  try{WID=navigator.geolocation.watchPosition(onPos,onPosErr,{enableHighAccuracy:true,maximumAge:20000,timeout:25000})}catch(e){onPosErr(e)}
}
function geoStop(){if(WID!=null){try{navigator.geolocation.clearWatch(WID)}catch(e){}WID=null}}
function onPos(p){
  var first=!POS;POS=[p.coords.latitude,p.coords.longitude];
  setTimeout(routeLoad,first?300:0);
  if(first){LASTR=Date.now();renderControls();renderBody();if(GEOU)toast('Ubicación lista ✔');GEOU=false;return}
  var a=document.activeElement;
  if(Date.now()-LASTR>15000&&!(a&&(a.tagName==='SELECT'||a.tagName==='INPUT'))){LASTR=Date.now();renderBody()}
}
function onPosErr(err){
  var denied=err&&err.code===1;
  if(denied){GEO=false;geoStop();try{localStorage.removeItem('pj_geo_v1')}catch(e){}}
  POS=null;if(U.sort==='near')U.sort='rec';
  renderControls();renderBody();
  if(GEOU)toast(denied?'Sin permiso de ubicación. Activalo para este sitio en los ajustes del navegador.':'No pudimos ubicarte. Probá de nuevo con mejor señal o al aire libre.');
  GEOU=false;
}
var GEOU=false,GEONO=false;try{GEONO=localStorage.getItem('pj_geono_v1')==='1'}catch(e){}
function geoOn(){
  if(!navigator.geolocation){toast('Este navegador no permite usar la ubicación');return false}
  GEO=true;GEOU=true;try{localStorage.setItem('pj_geo_v1','1')}catch(e){}
  if(!POS)toast('Buscando tu ubicación…');geoStart();return true;
}
function nearToggle(sortToo){
  if(!geoOn())return;
  if(sortToo)U.sort='near';
  renderControls();renderBody();
}
document.addEventListener('visibilitychange',function(){if(document.hidden)geoStop();else if(GEO)geoStart()});
function waitPill(r){
  var L=LIVE[r.park],x=L&&L.data&&L.data[r.id];if(!x)return '';
  if(x.status==='CLOSED')return '<span class="w wx">Cerrada ahora</span>';
  if(x.status==='DOWN')return '<span class="w wr">Cerrada por falla</span>';
  if(x.status==='REFURBISHMENT')return '<span class="w wx">Refurbishment</span>';
  if(x.wait==null)return '';
  var c=x.wait<=20?'wg':(x.wait<=45?'wy':'wr');
  return '<span class="w '+c+'">⏱ Fila '+x.wait+' min</span>';
}
function liveInfo(r){
  var L=LIVE[r.park],x=L&&L.data&&L.data[r.id];if(!x)return '';
  var p=[];
  if(x.ret&&x.ret.state==='AVAILABLE'&&x.ret.start)p.push('⚡ Próxima ventana: '+x.ret.start+(x.ret.end?'–'+x.ret.end:'')+' (hora Orlando)');
  if(x.paid&&x.paid.state==='AVAILABLE')p.push('Single Pass '+x.paid.price+(x.paid.start?' · ventana '+x.paid.start:''));
  return p.join(' · ');
}
function liveBar(pid){
  var L=LIVE[pid];
  if(!L)return '<div class="lbar"><span>⏱ Cargando esperas en vivo…</span></div>';
  if(L.err&&!L.data)return '<div class="lbar err"><span>No pude traer las esperas (sin internet o el servicio no responde).</span><button data-act="reload">Reintentar</button></div>';
  var m=Math.round((Date.now()-L.ts)/60000);
  return '<div class="lbar"><span>⏱ '+(DEMO?'Esperas de ejemplo':'Esperas en vivo')+' · '+(m<1?'recién actualizado':'hace '+m+' min')+(L.err?' · no pude refrescar':'')+'</span><button data-act="reload">Actualizar</button></div>';
}
function applyImg(id,url){
  IMG[id]=url;
  var els=document.querySelectorAll('[data-rid="'+id+'"]');
  for(var i=0;i<els.length;i++){els[i].innerHTML='<img src="'+esc(url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">'}
}
function loadImages(){
  var cache=null;
  try{cache=JSON.parse(localStorage.getItem('pj_img_v2'))}catch(e){}
  if(cache&&cache.t&&Date.now()-cache.t<6048e5&&cache.m){
    Object.keys(cache.m).forEach(function(id){if(RIDES[id])IMG[id]=cache.m[id]});
    IMGSTAT.ok=Object.keys(IMG).length;IMGSTAT.done=true;return Promise.resolve();
  }
  var wanted=[];
  Object.keys(RIDES).forEach(function(id){var c=WPT[RIDES[id].name];if(c)wanted.push({id:id,c:c})});
  IMGSTAT.total=wanted.length;
  var titles=[];wanted.forEach(function(w){w.c.forEach(function(t){if(titles.indexOf(t)<0)titles.push(t)})});
  var chunks=[];for(var i=0;i<titles.length;i+=20)chunks.push(titles.slice(i,i+20));
  var thumbs={};
  return chunks.reduce(function(pr,ch){
    return pr.then(function(){
      var u='https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=240&titles='+encodeURIComponent(ch.join('|'));
      return fetch(u).then(function(r){return r.json()}).then(function(j){
        var q=j.query||{},norm={},red={},pages={};
        (q.normalized||[]).forEach(function(n){norm[n.from]=n.to});
        (q.redirects||[]).forEach(function(n){red[n.from]=n.to});
        Object.keys(q.pages||{}).forEach(function(k){var pg=q.pages[k];if(pg.title)pages[pg.title]=pg});
        ch.forEach(function(t){var n=norm[t]||t;n=red[n]||n;var pg=pages[n];if(pg&&pg.thumbnail&&pg.thumbnail.source)thumbs[t]=pg.thumbnail.source});
      }).catch(function(){});
    });
  },Promise.resolve()).then(function(){
    var m={};
    wanted.forEach(function(w){for(var i=0;i<w.c.length;i++){if(thumbs[w.c[i]]){m[w.id]=thumbs[w.c[i]];break}}});
    Object.keys(m).forEach(function(id){applyImg(id,m[id])});
    IMGSTAT.ok=Object.keys(m).length;IMGSTAT.done=true;
    if(IMGSTAT.ok){try{localStorage.setItem('pj_img_v2',JSON.stringify({t:Date.now(),m:m}))}catch(e){}}
  });
}

