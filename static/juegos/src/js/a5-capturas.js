/* ---- Cargar reservas desde capturas de la app de Disney (1 o varias) ---- */
var CAP=null,CAPRES=[],CAPOFF={},CAPAPP=false,CAPTOK=0,CAPSEEN=false;try{CAPSEEN=localStorage.getItem('pj_capok_v1')==='1'}catch(e){}
function hhmmNorm(t){
  t=String(t||'').trim().toLowerCase();
  var m=/^(\d{1,2}):(\d\d)\s*(a\.?\s?m\.?|p\.?\s?m\.?)?$/.exec(t);
  if(!m)return '';
  var h=+m[1],mi=+m[2],ap=m[3]?m[3].charAt(0):'';
  if(ap==='p'&&h<12)h+=12;if(ap==='a'&&h===12)h=0;
  if(h>23||mi>59)return '';
  return (h<10?'0':'')+h+':'+m[2];
}
var CAPIDX=null;
function capIndex(){
  if(CAPIDX)return CAPIDX;CAPIDX=[];
  Object.keys(RIDES).forEach(function(id){
    var r=RIDES[id],ks=[mkey(r.name)].concat((ALIAS[r.name]||[]).map(mkey));
    ks.forEach(function(k){if(k)CAPIDX.push({k:k,id:id})});
  });
  return CAPIDX;
}
function words(s){return String(s).toLowerCase().replace(/[’‘]/g,"'").normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(function(w){return w&&w!=='the'&&w!=='and'&&w!=='of'})}
function matchRide(name){
  var k=mkey(name),ix=capIndex(),i;
  if(!k)return null;
  for(i=0;i<ix.length;i++)if(ix[i].k===k)return ix[i].id;
  var best=null,bs=0,w=words(name);
  if(w.length<2&&k.length<7)return null;
  for(i=0;i<ix.length;i++){
    var c=ix[i].k,sc=0;
    if(k.length>=8&&c.length>=8&&(c.indexOf(k)>=0||k.indexOf(c)>=0))sc=Math.min(k.length,c.length)/Math.max(k.length,c.length)+0.2;
    else{
      var r=RIDES[ix[i].id],cw=words(r.name),inter=0;
      w.forEach(function(x){if(cw.indexOf(x)>=0)inter++});
      var uni=w.length+cw.length-inter;if(uni)sc=inter/uni;
      if(inter<2)sc=0;
    }
    if(sc>bs){bs=sc;best=ix[i].id}
  }
  return bs>=0.72?best:null;
}
function capDate(f){
  if(!f||!f.dia||!f.mes)return '';
  var today;try{today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date())}catch(e){today=new Date().toISOString().slice(0,10)}
  var p=today.split('-').map(Number),y=p[0];
  var cand=Date.UTC(y,f.mes-1,f.dia),now=Date.UTC(p[0],p[1]-1,p[2]);
  if(cand<now-120*864e5)y++;
  return y+'-'+(f.mes<10?'0':'')+f.mes+'-'+(f.dia<10?'0':'')+f.dia;
}
function count1(d){return Object.keys(d.items||{}).length}
/* junta TODAS las capturas leídas: mismo día+parque = un solo grupo, sin repetir atracciones */
function capAnalyzeAll(results){
  var groups={},order=[],ign=[],ignSeen={},total=0;
  function noLoad(n,why){var k=mkey(n);if(ignSeen[k])return;ignSeen[k]=1;ign.push({n:n,why:why})}
  results.forEach(function(res){
    var items=[],cnt={};
    (res.reservas||[]).forEach(function(x){
      var nm=String(x.nombre||'').trim(),tipo=String(x.tipo||'').toLowerCase();
      if(!nm)return;total++;
      if(/restaur|comida|cena|almuerzo|desayuno|dining|lunch|dinner|breakfast|caf[eé]/.test(tipo)){noLoad(nm,'Es un restaurante');return}
      var id=matchRide(nm);
      if(!id){noLoad(nm,tipo==='otro'?'No es una atracción':'No está en la lista de atracciones');return}
      items.push({id:id,time:hhmmNorm(x.inicio),end:hhmmNorm(x.fin),ll:!!x.lightning&&RIDES[id].ll>0});
      cnt[RIDES[id].park]=(cnt[RIDES[id].park]||0)+1;
    });
    var park=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0];
    if(!park)return;
    var date=capDate(res.fecha),key=date||('sin|'+park),g=groups[key];
    if(!g){g=groups[key]={key:key,park:park,date:date,items:{}};order.push(key)}
    items.forEach(function(i){
      if(!date&&RIDES[i.id].park!==park){noLoad(RIDES[i.id].name,'Es de otro parque');return}
      if(!g.items[i.id])g.items[i.id]=i;
    });
  });
  var used={};
  var out=order.map(function(key){
    var g=groups[key],day=null,c;
    if(g.date)day=S.days.filter(function(d){return d.date===g.date})[0]||null;
    else{c=cur();if(dps(c).indexOf(g.park)>=0&&!used[c.id])day=c}
    if(!day){
      var bestD=null,bestN=0;
      S.days.forEach(function(d){if(used[d.id])return;var k=0;Object.keys(g.items).forEach(function(id){var ex=d.items[id];if(ex&&(!g.items[id].time||!ex.time||ex.time===g.items[id].time))k++});if(k>bestN){bestN=k;bestD=d}});
      if(bestD){day=bestD;g.moved=true}
    }
    if(!day){c=cur();if(count1(c)===0&&!c.date&&!c.title&&!used[c.id])day=c}
    if(day)used[day.id]=1;
    var add=[],chg=[];
    Object.keys(g.items).forEach(function(id){
      var i=g.items[id],ex=day&&day.items[id];
      if(!ex){add.push(i);return}
      var tDiff=i.time&&i.time!==ex.time,lDiff=i.ll&&!ex.ll,eDiff=!!(i.time&&i.end&&!tDiff&&i.end!==(ex.end||''));
      if(tDiff||lDiff||eDiff)chg.push({id:id,from:ex.time||'',to:i.time||ex.time||'',toEnd:i.end||'',llNew:lDiff,ll:i.ll,eOnly:eDiff&&!tDiff&&!lDiff});
    });
    var same=Object.keys(g.items).filter(function(id){return day&&day.items[id]}).length-chg.length;
    return {key:key,park:g.park,date:(g.moved&&day&&day.date)?day.date:g.date,day:day,add:add,chg:chg,same:Math.max(0,same)};
  });
  return {groups:out,ign:ign,total:total,n:results.length,errs:[]};
}
/* Abre el selector de fotos; en la demo usa una captura de ejemplo */
function capPick(app){CAPAPP=app;if(DEMO){demoCap(app);CAPAPP=false;return}var f=document.getElementById('capfile');f.value='';f.click()}
function capClose(){clearInterval(CAPTMR);CAPT0=0;CAPTOK++;CAP=null;CAPRES=[];CAPOFF={};CAPAPP=false;document.getElementById('cmodal').hidden=true}
function capShow(html){document.getElementById('cbox').innerHTML=html;document.getElementById('cmodal').hidden=false}
function capErr(msg,det,keep){
  capShow('<h2>No pude cargar la captura</h2><p>'+esc(msg)+'</p>'+(det?'<p class="fine">Detalle: '+esc(det)+'</p>':'')+'<div class="acts"><button class="btn" data-act="'+(keep?'capmore':'cap')+'">Probar con otra</button><button class="btn ghost" data-act="capno">Cerrar</button></div>');
}
var CAPT0=0,CAPTMR=null;
function capLoading(done,n){
  if(!CAPT0)CAPT0=Date.now();
  capShow('<h2>Leyendo '+(n>1?n+' capturas':'tu captura')+'…</h2><p class="fine" style="font-size:14px">⏱ <b id="capsec">'+Math.round((Date.now()-CAPT0)/1000)+'</b> s'+(n>1?' · van '+done+' de '+n:'')+'</p><p class="fine">'+(DEMO?'Es una captura de ejemplo.':'La foto se manda a Cloudflare solo para leerla y no se guarda.')+'</p><div class="acts"><button class="btn ghost" data-act="capno">Cancelar</button></div>');
  clearInterval(CAPTMR);
  CAPTMR=setInterval(function(){var e=document.getElementById('capsec');if(!e){clearInterval(CAPTMR);return}e.textContent=Math.round((Date.now()-CAPT0)/1000)},1000);
}
function capIgn(a){
  if(!a.ign.length)return '';
  return '<div class="csec">No se cargan</div>'+a.ign.map(function(x){return '<p class="cign">'+esc(x.n)+' · '+esc(x.why)+'</p>'}).join('');
}
function capRender(a){
  var any=a.groups.some(function(g){return g.add.length||g.chg.length});
  var more='<button class="btn ghost" data-act="capmore">＋ Sumar otra captura</button>';
  var warn=a.errs.length?'<p class="fine" style="color:var(--warnink)">'+esc(a.errs.join(' · '))+'</p>':'';
  if(!any){
    var same=a.groups.length>0;
    capShow('<h2>'+(same?'Ya tenés todo cargado ✔':'No encontré atracciones')+'</h2><p>'+(same?'Las reservas de '+(a.n>1?'estas capturas':'esta captura')+' ya estaban en tu plan con el mismo horario.':'No vi reservas de atracciones. Probá con una captura donde se vean las tarjetas completas.')+'</p>'+warn+capIgn(a)+'<div class="acts"><button class="btn" data-act="capno">Listo</button>'+more+'</div>');
    return;
  }
  var h='<h2>Leí '+(a.n>1?a.n+' capturas':'tu captura')+'</h2><p class="fine" style="margin:0 0 4px">No se borra nada de lo que ya tenés. Destildá lo que no quieras cargar.</p>'+warn;
  a.groups.forEach(function(g,gi){
    var gps=[g.park];g.add.concat(g.chg).forEach(function(i){var q=RIDES[i.id].park;if(gps.indexOf(q)<0)gps.push(q)});
    h+='<div class="csec" style="font-size:14px">'+gps.map(function(k){return PK[k].emoji+' '+esc(PK[k].name)}).join(' + ')+(g.date?' · '+fmtDate(g.date):(g.day&&g.day.date?' · se suma al día '+fmtDate(g.day.date):(g.day?' · se suma al día abierto':'')))+(g.day?'':' · día nuevo')+'</div>';
    if(g.same)h+='<p class="fine" style="margin:4px 0 0">✔ '+g.same+' ya '+(g.same===1?'estaba':'estaban')+' en tu plan con el mismo horario: no se '+(g.same===1?'toca':'tocan')+'.</p>';
    if(g.add.length)h+='<div class="csec">Atracciones nuevas</div>'+g.add.map(function(i,n){
      var r=RIDES[i.id],k=g.key+'|add|'+i.id;
      return '<label class="ci"><input type="checkbox" data-cap="1" data-k="'+esc(k)+'" data-g="'+gi+'" data-t="add" data-i="'+n+'"'+(CAPOFF[k]?'':' checked')+'><span><b>'+esc(r.name)+'</b><small>'+(i.time?i.time+(i.end?' a '+i.end:''):'Sin hora')+(i.ll?' · ⚡ Lightning Lane':'')+'</small></span></label>';
    }).join('');
    if(g.chg.length)h+='<div class="csec">Ya estaban, con otro horario</div>'+g.chg.map(function(c,n){
      var r=RIDES[c.id],k=g.key+'|chg|'+c.id;
      return '<label class="ci"><input type="checkbox" data-cap="1" data-k="'+esc(k)+'" data-g="'+gi+'" data-t="chg" data-i="'+n+'"'+(CAPOFF[k]?'':' checked')+'><span><b>'+esc(r.name)+'</b><small>'+(c.eOnly?'Ahora con la franja '+c.to+'–'+c.toEnd:c.from&&c.to!==c.from?'Antes '+c.from+' → ahora '+c.to:(c.to&&!c.from?'Ahora '+c.to:'Ahora con ⚡ Lightning Lane'))+(c.llNew&&c.to!==c.from?' · ahora con ⚡ Lightning Lane':'')+'. Tildado = actualizar.</small></span></label>';
    }).join('');
  });
  h+=capIgn(a)+'<div class="acts"><button class="btn" style="flex:1 1 100%" data-act="capok">Agregar al plan</button>'+more+'<button class="btn ghost" data-act="capno">Cancelar</button></div>';
  h+='<p class="fine" style="margin:10px 0 0;font-size:11px">⏱ Se leyó en '+a.secs+' s'+(a.info?' · '+esc(a.info):'')+'</p>';
  capShow(h);
}
function capApply(){
  var a=CAP;if(!a)return;
  var snap=JSON.stringify(S),nAdd=0,nChg=0,box=document.getElementById('cbox'),first=null;
  a.groups.forEach(function(g,gi){
    var sel=function(t){return [].filter.call(box.querySelectorAll('input[data-cap][data-g="'+gi+'"][data-t="'+t+'"]'),function(c){return c.checked}).map(function(c){return +c.dataset.i})};
    var ia=sel('add'),ic=sel('chg');
    if(!ia.length&&!ic.length)return;
    var day=g.day;
    if(!day){day=newDay(g.park,g.date);S.days.push(day)}
    else if(count1(day)===0&&dps(day).length<2){day.park=g.park;day.parks=[g.park];if(g.date&&!day.date)day.date=g.date}
    if(g.date&&!day.date)day.date=g.date;
    ia.forEach(function(n){var i=g.add[n];if(i&&!day.items[i.id]){day.items[i.id]={time:i.time,ll:i.ll};if(i.time&&i.end)day.items[i.id].end=i.end;nAdd++}});
    day.parks=dps(day).slice();Object.keys(day.items).forEach(function(id){var q=RIDES[id]&&RIDES[id].park;if(q&&day.parks.indexOf(q)<0)day.parks.push(q)});day.park=day.parks[0];
    ic.forEach(function(n){var x=g.chg[n],it=x&&day.items[x.id];if(it){var te=x.toEnd||'';if(x.to&&x.to!==it.time){it.time=x.to;if(te)it.end=te;else delete it.end}else if(te&&it.time)it.end=te;if(x.ll)it.ll=true;nChg++}});
    if(!first)first=day;
  });
  if(first)S.cur=first.id;
  save();capClose();U.view='plan';renderAll();window.scrollTo(0,0);
  if(!nAdd&&!nChg){toast('No se cargó nada');return}
  CAPSEEN=true;try{localStorage.setItem('pj_capok_v1','1')}catch(e){}
  U.undo={kind:'snap',snap:snap};
  toast('Listo: '+nAdd+' nueva'+(nAdd===1?'':'s')+(nChg?' · '+nChg+' actualizada'+(nChg===1?'':'s'):''),true);
}
function capPrepare(file){
  return new Promise(function(resolve){
    var fr=new FileReader();
    fr.onerror=function(){resolve(null)};
    fr.onload=function(){
      var raw=String(fr.result||'');
      try{
        var cv=document.createElement('canvas'),ctx=cv.getContext&&cv.getContext('2d');
        if(!ctx){resolve(raw);return}
        var im=new Image(),done=false;
        var to=setTimeout(function(){if(!done){done=true;resolve(raw)}},6000);
        im.onload=function(){
          if(done)return;done=true;clearTimeout(to);
          var w=im.naturalWidth,h=im.naturalHeight,m=1000,k=Math.min(1,m/Math.max(w,h));
          cv.width=Math.round(w*k);cv.height=Math.round(h*k);
          ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);
          try{resolve(cv.toDataURL('image/jpeg',0.75))}catch(e){resolve(raw)}
        };
        im.onerror=function(){if(!done){done=true;clearTimeout(to);resolve(raw)}};
        im.src=raw;
      }catch(e){resolve(raw)}
    };
    fr.readAsDataURL(file);
  });
}
function capOne(file){
  return capPrepare(file).then(function(img){
    if(!img||!/^data:image\//.test(img))return {err:'No pude abrir la imagen'};
    var ctl=new AbortController(),to=setTimeout(function(){ctl.abort()},70000);
    return fetch('/api/leer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({imagen:img}),signal:ctl.signal}).then(function(r){
      clearTimeout(to);
      return r.json().catch(function(){return {ok:false,error:'Respuesta inválida'}}).then(function(j){return {st:r.status,j:j}});
    }).then(function(o){
      if(o.st===404||o.st===405)return {fatal:'Esta función solo anda desde el link directo de la app (planificador-juegos).'};
      if(!o.j||!o.j.ok)return {err:(o.j&&o.j.error)||'No pude leer la captura',det:o.j&&o.j.detalle};
      return {res:o.j};
    }).catch(function(e){
      clearTimeout(to);
      return {err:e&&e.name==='AbortError'?'Tardó demasiado':'Sin conexión con el servicio'};
    });
  });
}
function capStart(files,append){
  var tok=++CAPTOK,list=files.slice(0,6);CAPT0=Date.now();
  if(!append||!CAP){CAPRES=[];CAPOFF={};CAP=null}
  var prev=CAP;
  var results=new Array(list.length),pos=0,fin=0;
  capLoading(0,list.length);
  function lap(){
    if(pos>=list.length)return Promise.resolve();
    var i=pos++;
    return capOne(list[i]).then(function(r){results[i]=r;fin++;if(tok===CAPTOK)capLoading(fin,list.length);return lap()});
  }
  Promise.all([lap(),lap(),lap()]).then(function(){
    if(tok!==CAPTOK)return;
    var fatal=results.filter(function(r){return r&&r.fatal})[0];
    if(fatal){capErr(fatal.fatal,'',!!prev);if(prev)CAP=prev;return}
    var ok=results.filter(function(r){return r&&r.res}),bad=[];
    results.forEach(function(r,i){if(r&&r.err)bad.push((list.length>1?'Foto '+(i+1)+': ':'')+r.err)});
    if(!ok.length){
      var d=results.filter(function(r){return r&&r.det})[0];
      if(prev)CAP=prev;
      capErr(bad[0]||'Probá con otra captura, más nítida.',d&&d.det,!!prev);return;
    }
    ok.forEach(function(r){CAPRES.push(r.res)});
    CAP=capAnalyzeAll(CAPRES);CAP.errs=bad;CAP.n=CAPRES.length;CAP.secs=((Date.now()-CAPT0)/1000).toFixed(1).replace('.',',');
    CAP.info=ok.map(function(r){return (r.res.modelo||'?')+(r.res.intento>1?' (intento '+r.res.intento+')':'')+(r.res.ms?' '+(r.res.ms/1000).toFixed(1).replace('.',',')+' s':'')}).join(' · ');
    clearInterval(CAPTMR);CAPT0=0;
    capRender(CAP);
  });
}
var IMP=null;
function doImport(){
  if(!IMP)return;
  IMP.forEach(function(d){S.days.push(d)});S.cur=IMP[0].id;IMP=null;
  save();document.getElementById('imodal').hidden=true;U.view='plan';renderAll();window.scrollTo(0,0);toast('Plan agregado a tus días ✔');
}
/* si abrieron un link de plan: se pregunta antes de sumarlo, nunca pisa lo que ya hay */
