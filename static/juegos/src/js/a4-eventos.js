var tt=null;
/* Un poco de magia al marcar algo como hecho: estrellitas que salen del botón y el ícono que se esfuma.
   No se muestra si el celu pide menos animaciones. */
function magia(el,ico){
  try{
    if(!el||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return;
    var b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,f=document.createElement('div'),h='',S=['✨','⭐','🌟','💫','✨','⭐'];
    f.className='fx';f.setAttribute('aria-hidden','true');f.style.left=x+'px';f.style.top=y+'px';
    for(var i=0;i<16;i++){
      var an=(i/16)*Math.PI*2+Math.random()*.5,ds=50+Math.random()*80;
      h+='<i style="--dx:'+Math.round(Math.cos(an)*ds)+'px;--dy:'+Math.round(Math.sin(an)*ds-30)+'px;--r:'+Math.round(Math.random()*360-180)+'deg;animation-delay:'+Math.round(Math.random()*120)+'ms;font-size:'+(12+Math.round(Math.random()*14))+'px">'+S[i%S.length]+'</i>';
    }
    f.innerHTML='<b></b>'+(ico?'<em>'+ico+'</em>':'')+h;
    document.body.appendChild(f);setTimeout(function(){if(f.parentNode)f.parentNode.removeChild(f)},1500);
    if(navigator.vibrate)navigator.vibrate([15,40,25]);
  }catch(e){}
}
function toast(m,act){
  var t=document.getElementById('toast');
  document.getElementById('tmsg').textContent=m;
  document.getElementById('tact').hidden=!act;
  t.hidden=false;clearTimeout(tt);tt=setTimeout(function(){t.hidden=true;U.undo=null},act?6000:2600);
}
function showModal(t){var m=document.getElementById('modal'),x=document.getElementById('mtext');x.value=t;m.hidden=false;x.focus();x.select()}
function copyText(t,msg){
  if(!t){toast('Todavía no hay nada en el plan');return}
  var ok=function(){toast(msg||'Copiado. Pegalo en WhatsApp ✔')};
  try{navigator.clipboard.writeText(t).then(ok,function(){showModal(t)})}catch(e){showModal(t)}
}
function shareText(t){
  if(!t){toast('Todavía no hay nada en el plan');return}
  try{navigator.share({text:t}).catch(function(){})}catch(e){copyText(t)}
}
function removeItem(d,id){
  var it=d.items[id];if(!it)return;
  U.undo={kind:'item',dayId:d.id,id:id,it:it};
  delete d.items[id];save();renderBody();renderTabs();renderDaybar();
  toast('Quitaste «'+RIDES[id].name+'»',true);
}

document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');
  if(!el||el.tagName==='SELECT'||el.tagName==='INPUT')return;
  var a=el.dataset.act,d=cur();
  if(a==='tog'){
    var id=el.dataset.id;
    if(d.items[id]){removeItem(d,id)}
    else if(RIDES[id]){d.items[id]={time:'',ll:false};save();renderBody();renderTabs();renderDaybar();var bc=document.querySelector('.ntab .cnt');if(bc)bc.classList.add('bump');toast('Agregada a «Mi plan» ✔ Tocala para ponerle hora o Lightning Lane')}
  }else if(a==='open'){
    U.open=U.open===el.dataset.id?null:el.dataset.id;renderBody();
  }else if(a==='llt'){
    var it=d.items[el.dataset.id];if(it){it.ll=!it.ll;save();renderBody()}
  }else if(a==='park'){U.pk[d.id]=el.dataset.park;U.q='';U.open=null;renderControls();renderBody();liveIfStale();window.scrollTo(0,0)}
  else if(a==='dpk'){
    var dp=dps(d).slice(),pp=el.dataset.park,ix=dp.indexOf(pp);
    if(ix>=0){
      if(dp.length===1){toast('El día tiene que tener al menos un parque. Sumá el otro primero.');return}
      if(Object.keys(d.items).some(function(id){return RIDES[id]&&RIDES[id].park===pp})){toast('Ese parque tiene atracciones en tu plan. Quitalas primero.');return}
      dp.splice(ix,1);
    }else dp.push(pp);
    d.parks=dp;d.park=dp[0];save();renderAll();liveIfStale();dayModal();
  }
  else if(a==='atyes'){setAt(d,el.dataset.park);delete U.pk[d.id];renderControls();renderBody();toast('Listo: te ubico en '+PK[el.dataset.park].name)}
  else if(a==='atno'){ATNO[d.id+el.dataset.park]=Date.now();renderAlerts()}
  else if(a==='geono'){GEONO=true;try{localStorage.setItem('pj_geono_v1','1')}catch(e){}renderAlerts()}
  else if(a==='obgeo'){geoOn();obStep(4)}
  else if(a==='obnogeo'){obStep(4)}
  else if(a==='day'){if(el.dataset.day===S.cur){dayModal();return}S.cur=el.dataset.day;U.open=null;save();renderAll();liveIfStale()}
  else if(a==='addday'){
    var nd=newDay(d.park,'');
    if(d.date){var p=d.date.split('-').map(Number),x=new Date(p[0],p[1]-1,p[2]+1);nd.date=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
    S.days.push(nd);S.cur=nd.id;U.open=null;save();renderAll();dayModal();
  }else if(a==='rmday'){
    mHide();
    if(S.days.length>1){
      var idx=S.days.indexOf(d);U.undo={kind:'day',day:d,idx:idx};
      S.days=S.days.filter(function(x){return x.id!==d.id});S.cur=S.days[Math.max(0,idx-1)].id;
      save();renderAll();toast('Quitaste el día',true);
    }else if(count(d)){
      U.undo={kind:'clear',dayId:d.id,items:d.items};d.items={};save();renderAll();toast('Vaciaste el día',true);
    }
  }else if(a==='undo'){
    var u=U.undo;U.undo=null;document.getElementById('toast').hidden=true;
    if(u){
      if(u.kind==='item'){var dd=S.days.filter(function(x){return x.id===u.dayId})[0];if(dd){dd.items[u.id]=u.it}}
      else if(u.kind==='day'){S.days.splice(Math.min(u.idx,S.days.length),0,u.day);S.cur=u.day.id}
      else if(u.kind==='snap'){try{S=JSON.parse(u.snap)}catch(e){}}
      else if(u.kind==='clear'){var d2=S.days.filter(function(x){return x.id===u.dayId})[0];if(d2)d2.items=u.items}
      save();renderAll();
    }
  }else if(a==='tab'){U.open=null;U.view=el.dataset.v;renderControls();renderTabs();renderBody();window.scrollTo(0,0)}
  else if(a==='land'){var k=el.dataset.key;U.closed[k]=!U.closed[k];renderBody()}
  else if(a==='jump'){
    var i=el.dataset.i,pk=PK[vpark(d)],key=pk.id+'|'+pk.lands[i].n;
    if(U.closed[key]){U.closed[key]=false;renderBody()}
    var t=document.getElementById('land-'+pk.id+'-'+i);if(t&&t.scrollIntoView)t.scrollIntoView({behavior:'smooth',block:'start'});
  }
  else if(a==='filt'){U[el.dataset.k]=!U[el.dataset.k];renderControls();renderBody();if(U.modal==='filt')filtModal()}
  else if(a==='filters'){filtModal()}
  else if(a==='kind'){U.kind=el.dataset.k||'';renderControls();renderBody();filtModal()}
  else if(a==='filtclr'){U.hideDone=U.onlyFav=U.onlyLL=U.short=U.noClosed=U.calm=false;U.kind='';ALT=0;try{localStorage.removeItem('pj_alt_v1')}catch(e){}renderControls();renderBody();filtModal()}
  else if(a==='alx'){U.alx=!U.alx;renderAlerts()}
  else if(a==='reloadapp'){save();uiSave();location.reload()}
  else if(a==='nowmore'){U.nowOff=(U.nowOff||0)+3;renderAlerts()}
  else if(a==='nowref'){U.nowOff=0;toast('Actualizando esperas…');RT.t=0;loadAllLive().then(function(){routeLoad();toast('Esperas actualizadas ✔')})}
  else if(a==='today'){d.date=todayOrl();save();renderAll();dayModal()}
  else if(a==='sala2'){salaModal()}
  else if(a==='obpark'){d.park=el.dataset.park;d.parks=[d.park];save();renderAll();liveIfStale();obStep(2)}
  else if(a==='obdate'){var od=el.dataset.d||((document.getElementById('obd')||{}).value||'');if(!/^\d{4}-\d\d-\d\d$/.test(od)){toast('Elegí una fecha');return}d.date=od;save();renderAll();obStep(navigator.geolocation&&!GEO?3:4)}
  else if(a==='obcap'){obEnd();mHide();capPick(false)}
  else if(a==='obrides'){obEnd();mHide();U.view='rides';renderControls();renderTabs();renderBody()}
  else if(a==='obskip'){obEnd();mHide()}
  else if(a==='near'){nearToggle(false)}
  else if(a==='done'){magia(el,RIDES[el.dataset.id]&&TY[RIDES[el.dataset.id].t]&&TY[RIDES[el.dataset.id].t][0]);markDone(d,el.dataset.id,1)}
  else if(a==='undone'){markDone(d,el.dataset.id,-1)}
  else if(a==='sugadd'){var sid=el.dataset.id;if(RIDES[sid]&&!d.items[sid]){d.items[sid]={time:'',ll:false};save();renderBody();renderTabs();renderDaybar();var bc2=document.querySelector('.ntab .cnt');if(bc2)bc2.classList.add('bump');toast('Agregada a «Mi plan» ✔')}}
  else if(a==='cap'&&!CAPSEEN){
    capShow('<h2>📷 Cargar tus reservas</h2><ol style="padding-left:20px;margin:8px 0"><li>En la app de Disney abrí <b>«Mis planes»</b> y sacá una captura de pantalla (o varias, si no entran todas).</li><li>Subilas acá: leo las atracciones y los horarios de Lightning Lane y los sumo a tu plan.</li></ol><p class="fine">No se borra nada de lo que ya tenés. Los restaurantes no se cargan. Si una atracción ya estaba con otro horario, te pregunto antes de cambiarla.</p><div class="acts"><button class="btn" data-act="capgo">'+(DEMO?'Usar la captura de ejemplo':'Elegir capturas')+'</button><button class="btn ghost" data-act="mclose">Ahora no</button></div>');
  }
  else if(a==='cap'||a==='capmore'){capPick(a==='capmore')}
  else if(a==='capok'){capApply()}
  else if(a==='capno'){capClose()}
  else if(a==='sort'){var sk=el.getAttribute('data-k')||'wait';U.sort=(sk==='zone'||U.sort===sk)?'zone':sk;renderControls();renderBody()}
  else if(a==='rmitem'){removeItem(d,el.dataset.id)}
  else if(a==='copy'){copyText(dayMsg(d))}
  else if(a==='copyall'){copyText(allMsg())}
  else if(a==='link'){copyText(planLink([d]),'Link copiado. Pegalo en WhatsApp ✔')}
  else if(a==='linkall'){copyText(planLink(S.days),'Link copiado. Pegalo en WhatsApp ✔')}
  else if(a==='doimport'){doImport()}
  else if(a==='noimport'){IMP=null;document.getElementById('imodal').hidden=true}
  else if(a==='share'){shareText(dayMsg(d))}
  else if(a==='closem'){document.getElementById('modal').hidden=true}
  else if(a==='reload'){var rp=vpark(d);delete LIVE[rp];renderBody();loadLive(rp).then(function(){watchLive();renderBody()})}
  else if(a==='info'){infoModal(el.dataset.id)}
  else if(a==='fcuse'){if(d.items[el.dataset.id]){d.items[el.dataset.id].time=el.dataset.t;delete d.items[el.dataset.id].end;save();renderBody()}}
  else if(a==='fcauto'){fcAuto(d);save();renderBody()}
  else if(a==='usewin'){if(d.items[el.dataset.id]){d.items[el.dataset.id].time=el.dataset.t;d.items[el.dataset.id].end=el.dataset.e||'';if(!el.dataset.e)delete d.items[el.dataset.id].end;save();renderBody()}}
  else if(a==='now'){U.now=!U.now;renderAlerts()}
  else if(a==='fav'){var fid=el.dataset.id;if(RIDES[fid]){d.fav=d.fav||{};if(d.fav[fid])delete d.fav[fid];else d.fav[fid]=1;save();renderControls();renderBody()}}
  else if(a==='bell'){bellModal(el.dataset.id)}
  else if(a==='alset'){var am=+el.dataset.m,aid=el.dataset.id;if(RIDES[aid]){d.al=d.al||{};if(am>0)d.al[aid]=am;else delete d.al[aid];delete ALHIT[aid];save();mHide();watchLive();renderBody();toast(am>0?'🔔 Te aviso cuando baje a '+am+' min'+(PUSH?' (también al celu)':''):'Aviso quitado')}}
  else if(a==='mclose'){mHide()}
  else if(a==='evx'){EVTS=EVTS.filter(function(x){return x.id!==el.dataset.id});renderAlerts()}
  else if(a==='alt'){altModal()}
  else if(a==='altok'){var av=+((document.getElementById('altin')||{}).value)||0;if(av<60||av>220){toast('Poné la altura en centímetros, por ejemplo 105');return}ALT=Math.round(av);try{localStorage.setItem('pj_alt_v1',String(ALT))}catch(e){}mHide();renderControls();renderBody()}
  else if(a==='altno'){ALT=0;try{localStorage.removeItem('pj_alt_v1')}catch(e){}mHide();renderControls();renderBody()}
  else if(a==='shows'){U.shows=!U.shows;renderBody()}
  else if(a==='xtog'){d.xs=d.xs||{};var xk=el.dataset.k;if(d.xs[xk])delete d.xs[xk];else{d.xs[xk]={n:el.dataset.n,t:el.dataset.t};if(/^\d\d:\d\d$/.test(el.dataset.e||''))d.xs[xk].e=el.dataset.e}save();renderBody()}
  else if(a==='xdone'){var xd=d.xs&&d.xs[el.dataset.k];if(xd){if(xd.d)delete xd.d;else{xd.d=1;magia(el,'🎆')}save();renderBody();toast(xd.d?'✅ Visto: '+xd.n:'Desmarcado')}}
  else if(a==='xrm'){if(d.xs)delete d.xs[el.dataset.k];save();renderBody()}
  else if(a==='resumen'||a==='demoresu'){if(a==='demoresu')mHide();var rs=resumen(d);if(!rs){toast('Todavía no marcaste ninguna como hecha');return}if(navigator.share)shareText(rs);else copyText(rs,'Resumen copiado. Pegalo en WhatsApp ✔')}
  else if(a==='pushon'){pushOn()}
  else if(a==='pushoff'){pushOff()}
  else if(a==='pushno'){PUSHASK=true;try{localStorage.setItem('pj_pushask_v1','1')}catch(e){}renderAlerts()}
  else if(a==='capgo'){mHide();capPick(false)}
  else if(a==='sala'){shareSheet()}
  else if(a==='synew'){syCreate()}
  else if(a==='syjoin'){syJoin((document.getElementById('syin')||{}).value)}
  else if(a==='syjoinok'){var jc=SYS.pendJoin;SYS.pendJoin='';mHide();syJoin(jc)}
  else if(a==='sycopy'){if(SY)copyText(syInvite(),'Invitación copiada. Pegala en WhatsApp ✔')}
  else if(a==='syleave'){syLeave()}
  else if(a==='guia'){guia(Math.max(0,Math.min(GUIA.length-1,+el.dataset.n||0)))}
  else if(a==='guiafin'){if(OB)mHide();else obStep(1)}
  else if(a==='demomenu'){demoMenu()}
  else if(a==='demoob'){obStep(1)}
  else if(a==='demodia'){dayModal()}
  else if(a==='demores'){capPick(false)}
  else if(a==='demoreset'){location.reload()}
  else if(a==='hintok'){try{localStorage.setItem(HK,'1')}catch(e){}renderHint()}
});
document.addEventListener('change',function(e){
  var el=e.target,a=el.dataset&&el.dataset.act,d=cur();
  if(el.id==='capfile'){var fl=[].slice.call(el.files||[]);if(fl.length)capStart(fl,CAPAPP);CAPAPP=false;return}
  if(el.dataset&&el.dataset.cap){var kk=el.dataset.k;if(el.checked)delete CAPOFF[kk];else CAPOFF[kk]=1;return}
  if(el.id==='date'){d.date=el.value;save();renderDaybar();renderBody();return}
  if(el.id==='sortsel'){var sv=el.value;if(sv==='near'&&!GEO){nearToggle(true);return}U.sort=sv;renderControls();renderBody();return}
  if(a==='time'&&d.items[el.dataset.id]){d.items[el.dataset.id].time=el.value;delete d.items[el.dataset.id].end;save();renderBody()}
});
document.addEventListener('input',function(e){
  var d=cur();
  if(e.target.id==='q'){U.q=e.target.value;renderBody()}
  else if(e.target.id==='synom'){NOM=e.target.value.replace(/[<>"'&]/g,'').slice(0,20);try{localStorage.setItem('pj_nom_v1',NOM)}catch(x){}}
  else if(e.target.id==='ptitle'){
    d.title=e.target.value.slice(0,60);save();
    var m=document.getElementById('msg'),l=document.getElementById('wal'),msg=dayMsg(d);
    if(m)m.textContent=msg;if(l)l.href=waUrl(msg);
  }
});
function tick(){
  try{document.getElementById('clock').textContent='🕑 '+new Intl.DateTimeFormat('es-AR',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date())}catch(e){}
}
tick();setInterval(function(){tick();if(!document.hidden)renderAlerts()},30000);
