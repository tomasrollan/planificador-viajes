/* ---- Plan compartido en vivo (sala con código) ---- */
var SK='pj_sala_v1',SY=null,SYRE=/^[A-HJ-NP-Z2-9]{6}$/;
try{SY=JSON.parse(localStorage.getItem(SK))}catch(e){SY=null}
if(!(SY&&SYRE.test(SY.code||'')&&Array.isArray(SY.base)))SY=null;
var SYS={busy:false,again:false,err:0,last:0,tm:null,dirty:false,applying:false,pendJoin:''};
function syStore(){try{if(SY)localStorage.setItem(SK,JSON.stringify(SY));else localStorage.removeItem(SK)}catch(e){}syCookie()}
/* Cookie con el código: en iPhone, al agregar la app a inicio se copian las cookies de Safari (no lo demás guardado) */
function syCookie(){if(DEMO)return;try{document.cookie='pj_s='+(SY?SY.code:'')+';path=/;max-age='+(SY?31536000:0)+';samesite=lax'+(location.protocol==='https:'?';secure':'')}catch(e){}}
function syCookieCode(){if(DEMO)return '';try{return (document.cookie.match(/(?:^|;\s*)pj_s=([A-Z0-9]{6})(?:;|$)/)||[])[1]||''}catch(e){return ''}}
function cl(o){return JSON.parse(JSON.stringify(o))}
function canon(o){
  if(Array.isArray(o))return '['+o.map(canon).join(',')+']';
  if(o&&typeof o==='object')return '{'+Object.keys(o).sort().map(function(k){return JSON.stringify(k)+':'+canon(o[k])}).join(',')+'}';
  return JSON.stringify(o===undefined?null:o);
}
function cleanDays(a){var o=fixState({days:Array.isArray(a)?cl(a):[],cur:null});return o?o.days:[]}
function mapMerge(b,l,r,add){
  b=b||{};l=l||{};r=r||{};var out={},ks={};
  [b,l,r].forEach(function(o){Object.keys(o).forEach(function(k){ks[k]=1})});
  Object.keys(ks).forEach(function(k){
    var hb=k in b,hl=k in l,hr=k in r,cb=hb?canon(b[k]):'',c1=hl?canon(l[k]):'',c2=hr?canon(r[k]):'';
    var lch=c1!==cb,rch=c2!==cb,v;
    if(lch&&rch&&add&&hl&&hr)v=add(hb?b[k]:null,l[k],r[k]);
    else if(lch)v=hl?l[k]:undefined;
    else v=hr?r[k]:undefined;
    if(v!==undefined)out[k]=v;
  });
  return out;
}
function addDone(b,l,r){
  /* si dos celus marcan la misma a la vez, es la misma subida: no se suma dos veces */
  var n=Math.max(1,Math.min(99,Math.max(l.n,r.n))),o={n:n,t:(l.t||'')>(r.t||'')?(l.t||''):(r.t||'')};
  var w=Math.max(l.w||0,r.w||0);if(w)o.w=w;return o;
}
function dayMerge(b,l,r){
  var o={id:l.id};
  ['park','date','title'].forEach(function(f){o[f]=((l[f]||'')!==(b[f]||''))?l[f]:r[f]});
  o.title=o.title||'';o.date=o.date||'';
  o.parks=(canon(l.parks||null)!==canon(b.parks||null))?l.parks:(r.parks||l.parks);if(o.parks&&o.parks.length)o.park=o.parks[0];
  o.items=mapMerge(b.items,l.items,r.items);o.done=mapMerge(b.done,l.done,r.done,addDone);
  o.fav=mapMerge(b.fav,l.fav,r.fav);o.al=mapMerge(b.al,l.al,r.al);o.xs=mapMerge(b.xs,l.xs,r.xs);
  return o;
}
function merge3(B,L,R){
  var bm={},lm={},out=[],seen={};
  B.forEach(function(d){bm[d.id]=d});L.forEach(function(d){lm[d.id]=d});
  R.forEach(function(r){
    seen[r.id]=1;var b=bm[r.id],l=lm[r.id];
    if(l&&b)out.push(dayMerge(b,l,r));
    else if(l)out.push(dayMerge({park:r.park,date:r.date,title:r.title},l,r));
    else if(!b)out.push(cl(r));
  });
  L.forEach(function(l){if(!seen[l.id]&&!bm[l.id])out.push(cl(l))});
  return out;
}
function dayHas(d){return ['items','done','fav','al','xs'].some(function(k){return Object.keys(d[k]||{}).length>0})}
function joinMerge(local,remote){
  var out=cl(remote);
  local.forEach(function(l){
    if(!dayHas(l))return;
    var t=out.filter(function(r){return (r.date||'')===(l.date||'')&&dps(r).some(function(k){return dps(l).indexOf(k)>=0})})[0];
    if(!t){out.push(cl(l));return}
    ['items','fav','al','xs'].forEach(function(k){t[k]=t[k]||{};Object.keys(l[k]||{}).forEach(function(id){if(!(id in t[k]))t[k][id]=cl(l[k][id])})});
    t.done=t.done||{};Object.keys(l.done||{}).forEach(function(id){var a=t.done[id],b=l.done[id];if(!a||b.n>a.n)t.done[id]=cl(b)});
    if(!t.title&&l.title)t.title=l.title;
    t.parks=dps(t).slice();dps(l).forEach(function(k){if(t.parks.indexOf(k)<0)t.parks.push(k)});
  });
  return out;
}
function api(m,u,b){
  var ctl=new AbortController(),to=setTimeout(function(){ctl.abort()},12000);
  return fetch(u,{method:m,headers:b?{'content-type':'application/json'}:undefined,body:b?JSON.stringify(b):undefined,signal:ctl.signal,cache:'no-store'}).then(function(r){
    clearTimeout(to);
    return r.json().then(function(j){return {status:r.status,j:j}},function(){return {status:r.status,j:null}});
  },function(e){clearTimeout(to);throw e});
}
function syApply(days){
  S.days=days.length?days:[newDay('mk')];
  if(!S.days.some(function(d){return d.id===S.cur}))S.cur=S.days[0].id;
  SYS.applying=true;save();SYS.applying=false;
  var a=document.activeElement;
  if(a&&(a.tagName==='SELECT'||a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&!document.getElementById('cmodal').contains(a)){SYS.dirty=true}
  else{SYS.dirty=false;renderAll()}
}
function syStep(remote,rv,tries){
  var snap=cleanDays(S.days),merged=cleanDays(merge3(SY.base,snap,remote));
  var fin=function(v){
    var next=merge3(snap,cleanDays(S.days),merged);
    SY.base=cl(merged);SY.v=v;syStore();
    if(canon(next)!==canon(S.days))syApply(cleanDays(next));
    if(canon(next)!==canon(merged))SYS.again=true;
  };
  if(canon(merged)===canon(remote)){fin(rv);return Promise.resolve()}
  return api('PUT','/api/sala/'+SY.code,{base:rv,doc:{days:merged}}).then(function(res){
    if(!SY)return;
    if(res.status===409&&res.j&&res.j.conflict&&tries<4)return syStep(cleanDays(res.j.doc&&res.j.doc.days),res.j.v,tries+1);
    if(!res.j||!res.j.ok)throw new Error('put');
    fin(res.j.v);
  });
}
function syncNow(){
  if(!SY)return;
  if(SYS.busy){SYS.again=true;return}
  SYS.busy=true;SYS.again=false;var code=SY.code;
  api('GET','/api/sala/'+code+'?v='+(SY.v||0)+'&c='+CID+'&n='+encodeURIComponent(NOM)).then(function(res){
    if(!SY||SY.code!==code)return;
    if(res.j&&Array.isArray(res.j.others)){var was=(SYS.others||[]).length,ot=res.j.others.map(function(x){return String(x||'').slice(0,20)});SYS.others=ot;if(ot.length>was&&SYS.last)toast('👋 '+(ot.filter(Boolean).slice(-1)[0]||'Alguien más')+' está viendo el plan')}
    if(res.status===404&&res.j&&res.j.error==='nosala'){SY=null;syStore();renderSy();toast('El plan compartido ya no existe. Tu plan sigue guardado en este celu.');return}
    if(!res.j||!res.j.ok)throw new Error('get');
    var remote=res.j.same?cl(SY.base):cleanDays(res.j.doc&&res.j.doc.days);
    return syStep(remote,res.j.v,0);
  }).then(function(){SYS.err=0;SYS.last=Date.now()},function(){SYS.err++}).then(function(){
    SYS.busy=false;renderSy();
    if(SYS.again&&SY){SYS.again=false;setTimeout(syncNow,300)}
  });
}
function syQueue(){if(!SY||SYS.applying)return;clearTimeout(SYS.tm);SYS.tm=setTimeout(syncNow,700)}
function renderSy(){
  syInstall();
  var b=document.getElementById('syb');if(!b)return;
  b.className='syb'+(SY?(SYS.err>1?' err':' on'):'');
  var no=(SY&&SYS.others||[]).length;
  b.innerHTML=SY?(SYS.err>1?'👥 Sin conexión':'👥 En vivo'+(no?' · '+(no+1):'')):'↗ Compartir';
  b.setAttribute('aria-label',SY?'Plan compartido en vivo, código '+SY.code:'Compartir el plan en vivo');
}
function syLink(){return location.origin+location.pathname+(DEMO?'?demo':'')+'#s='+SY.code}
function syInvite(){return '👥 Sumate a nuestro plan de Disney en vivo: lo vemos y lo editamos los dos.\n'+syLink()+'\n(Código: '+SY.code+')'}
function salaModal(msg){
  var h;
  if(SY){
    var ago=SYS.last?Math.max(0,Math.round((Date.now()-SYS.last)/1000)):null;
    h='<h2>👥 Plan compartido en vivo</h2>'+(msg?'<p><b>'+esc(msg)+'</b></p>':'')+
    '<p>Código: <b style="font-family:Montserrat,sans-serif;font-size:22px;letter-spacing:2px">'+SY.code+'</b></p>'+
    '<p class="fine">'+(SYS.err>1?'⚠️ Sin conexión: los cambios quedan en tu celu y se mandan solos cuando vuelva la señal.':'✔ Sincronizado'+(ago!==null?' hace '+(ago<60?ago+' s':Math.round(ago/60)+' min'):'')+'. Lo que cambie uno le aparece al otro en unos segundos.')+'</p>'+
    '<p style="margin:8px 0">'+esc(othersTxt())+'</p>'+
    '<div class="row2" style="margin-top:0"><label style="flex:1">Tu nombre <input type="text" id="synom" maxlength="20" value="'+esc(NOM)+'" placeholder="Para que sepan quién sos" style="flex:1;min-width:0"></label></div>'+
    '<div class="acts"><a class="btn wa" href="'+waUrl(syInvite())+'" target="_blank" rel="noopener">Invitar por WhatsApp</a><button class="btn ghost" data-act="sycopy">Copiar invitación</button></div>'+
    '<p class="fine">Se puede sumar más de una persona: pasales la misma invitación a todos.</p>'+
    ''+(DEMO?'<p class="fine"><b>En la demo el plan compartido es simulado:</b> no sale de esta pantalla. La invitación abre otra demo.</p>':'')+'<p class="fine">Quien tenga el código puede ver y cambiar el plan. Se guarda en Cloudflare y se borra solo a los 60 días sin uso. La altura y tu ubicación no se comparten.</p>'+
    '<div class="acts"><button class="btn ghost" data-act="syleave">Salir del plan compartido</button><button class="btn ghost" data-act="mclose">Cerrar</button></div>';
  }else{
    h='<h2>👥 Plan compartido en vivo</h2>'+(msg?'<p><b>'+esc(msg)+'</b></p>':'')+
    '<p>Para que dos o más celus vean y editen el mismo plan: lo que uno agrega, cambia o marca como hecho le aparece al otro en unos segundos.</p>'+
    '<div class="acts"><button class="btn" data-act="synew">Crear plan compartido</button></div>'+
    '<p style="margin:14px 0 4px"><b>¿Te pasaron un código?</b></p><div class="row2" style="margin-top:0"><input type="text" id="syin" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Ej: K7M2QX" aria-label="Código del plan compartido" style="text-transform:uppercase;letter-spacing:2px;flex:1"><button class="btn ghost" data-act="syjoin">Unirme</button></div>'+
    '<p class="fine">Al unirte no se pierde nada: lo que ya tenías en este celu se suma al plan compartido.</p><div class="acts"><button class="btn ghost" data-act="mclose">Cerrar</button></div>';
  }
  capShow(h);
}
function syCreate(){
  toast('Creando el plan compartido…');
  api('POST','/api/sala',{doc:{days:cleanDays(S.days)}}).then(function(res){
    if(!res.j||!res.j.ok||!SYRE.test(res.j.code||''))throw new Error(res.j&&res.j.error||'');
    SY={code:res.j.code,v:res.j.v,base:cleanDays(S.days)};syStore();SYS.err=0;SYS.last=Date.now();renderSy();
    salaModal('Listo. Pasale la invitación a quien quieras sumar.');
  }).catch(function(e){toast(e&&e.message&&e.message.length>3?e.message:'No pude crear el plan compartido. Revisá la conexión y probá de nuevo.')});
}
function syJoin(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!SYRE.test(code)){toast('El código tiene 6 letras y números. Revisalo.');return}
  if(SY&&SY.code===code){salaModal('Ya estás en este plan compartido.');return}
  toast('Buscando el plan…');
  api('GET','/api/sala/'+code).then(function(res){
    if(res.status===404&&res.j&&res.j.error==='nosala'){toast('No encontré un plan con ese código.');return}
    if(!res.j||!res.j.ok)throw new Error('x');
    var remote=cleanDays(res.j.doc&&res.j.doc.days),snap=JSON.stringify(S);
    SY={code:code,v:res.j.v,base:cl(remote)};syStore();SYS.err=0;SYS.last=Date.now();
    var joined=cleanDays(joinMerge(cleanDays(S.days),remote));
    try{obEnd()}catch(e){}
    S.cur=null;syApply(joined);if(goToday())renderAll();renderSy();
    salaModal('Ya estás en el plan compartido.');
    syncNow();
  }).catch(function(){toast('No pude conectarme. Revisá la conexión y probá de nuevo.')});
}
function syLeave(){try{localStorage.setItem('pj_sno_v1',SY.code)}catch(e){}SYS.others=[];SY=null;syStore();clearTimeout(SYS.tm);renderSy();mHide();toast('Saliste del plan compartido. Tu copia queda en este celu.')}
document.addEventListener('focusout',function(){setTimeout(function(){if(SYS.dirty){var a=document.activeElement;if(!(a&&(a.tagName==='SELECT'||a.tagName==='INPUT'))){SYS.dirty=false;renderAll()}}},50)});
setInterval(function(){if(SY&&!document.hidden)syncNow()},10000);
document.addEventListener('visibilitychange',function(){if(SY&&!document.hidden)syncNow()});
window.addEventListener('online',function(){if(SY)syncNow()});
/* iPhone: la app agregada a inicio guarda aparte del navegador. Mientras estés en un plan compartido, la dirección
   y el manifest llevan el código, así el ícono que se agregue abre ya unido al mismo plan. */
function isStandalone(){try{return !!((window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone)}catch(e){return false}}
function syInstall(){
  try{
    if(DEMO||!isIos()||isStandalone())return;
    var want=location.pathname+(SY?'?s='+SY.code:'');
    if(location.pathname+location.search!==want&&!location.hash)history.replaceState(null,'',want);
  }catch(e){}
}
