function estimate(day){
  var L=planList(day).filter(function(x){return !dn(day,x.r.id)}),mins=0,unk=0,ll=0,have=false,fc=false;
  Object.keys(LIVE).forEach(function(k){if(LIVE[k]&&LIVE[k].data)have=true});
  L.forEach(function(x){
    if(x.it.ll){ll++;mins+=5;return}
    /* Otro día: no sirven las esperas de ahora, va el pronóstico de la hora elegida (o de la mejor hora) */
    if(!isToday(day)){var b=fcBest(x.r,day),v=x.it.time?fcAt(x.r,x.it.time):(b?b.w:null);fc=true;if(v!=null){mins+=v;have=true}else unk++;return}
    var e=liveOf(x.r);
    if(e&&e.wait!=null)mins+=e.wait;else unk++;
  });
  return {mins:mins,unk:unk,ll:ll,have:have,n:L.length,fc:fc};
}

function warnings(day){
  var w=[],L=planList(day);
  var multi=L.filter(function(x){return x.it.ll&&(x.r.ll===1||x.r.ll===2||x.r.ll===4)});
  var t1=multi.slice(0,3).filter(function(x){return x.r.ll===1}).length;
  /* Las reglas de las 3 reservas anticipadas dejan de correr cuando ya usaste un Lightning Lane ese día */
  var usada=multi.some(function(x){return dn(day,x.r.id)>0});
  var f3=multi.filter(function(x){return x.it.time}).slice(0,3);
  if(!usada&&f3.some(function(x){return x.r.park!==f3[0].r.park}))w.push('Por adelantado solo se pueden reservar 3 Multi Pass y tienen que ser del mismo parque. Las del otro parque se sacan en el día, después de usar la primera.');
  if(!usada&&t1>1)w.push('Entre las 3 primeras reservas de Multi Pass (las que se hacen por adelantado) solo se puede elegir 1 de Tier 1. Marcaste '+t1+'. Después de usar la primera ya podés elegir cualquiera.');
  var sp=L.filter(function(x){return x.it.ll&&x.r.ll===3}).length;
  if(sp>2)w.push('Por día se pueden comprar como máximo 2 Single Pass. Marcaste '+sp+'.');
  var byT={},Lp=L.filter(function(x){return !dn(day,x.r.id)});
  var run=[],best=[];Lp.filter(function(x){return x.it.time&&inten(x.r)}).forEach(function(x){if(inten(x.r)===3){run.push(x.r.name);if(run.length>best.length)best=run.slice()}else run=[]});
  if(best.length>=3)w.push('Tenés '+best.length+' de intensidad fuerte seguidas ('+best.join(', ')+'). Conviene intercalar algo tranquilo.');
  Lp.forEach(function(x){if(x.it.time){(byT[x.it.time]=byT[x.it.time]||[]).push(x.r.name)}});
  Object.keys(byT).sort().forEach(function(t){if(byT[t].length>1)w.push('A las '+t+' tenés '+byT[t].length+' cosas a la vez: '+byT[t].join(', ')+'.')});
  Lp.forEach(function(x){
    if(x.r.o.from&&day.date&&day.date>=x.r.o.from)w.push(x.r.name+': '+x.r.o.note);
    if(isDown(x.r)&&LIVE[x.r.park]&&LIVE[x.r.park].data&&LIVE[x.r.park].data[x.r.id])w.push(x.r.name+' figura cerrada'+((liveOf(x.r)||{}).status==='DOWN'?' por falla':'')+' en este momento.');
  });
  return w;
}
function dayBody(day){
  var L=planList(day),xs=day.xs||{},xk=Object.keys(xs),rows=[];
  if(!L.length&&!xk.length)return {text:'',ll:false,dn:false};
  var ll=false,anyD=false,ps={done:Object.keys(day.done||{}).filter(function(id){return RIDES[id]&&dn(day,id)>0}).length},pend=L.filter(function(x){return !dn(day,x.r.id)}).length;
  var out=(day.title?'📋 *'+day.title+'*\n':'')+dps(day).map(function(k){return PK[k].emoji+' *'+PK[k].name+'*'}).join(' + ')+(day.date?' · '+fmtDate(day.date):'')+' (hora de Orlando)\n';
  if(ps.done)out+='✅ Hechas: '+ps.done+' · Por hacer del plan: '+pend+'\n';
  L.forEach(function(x){
    var pre=x.it.time?(x.it.end?winTxt(x.it)+' · ':x.it.time+' – '):'• ';
    var other=dps(day).length>1?PK[x.r.park].emoji+' ':'';
    var tag='',n=dn(day,x.r.id);
    if(x.it.ll){tag=' ⚡ '+LLM[x.r.ll];ll=true}
    if(n){tag+=' ✅'+(n>1?'×'+n:'');anyD=true}
    rows.push({k:x.it.time||'99:99',s:pre+other+x.r.name+tag});
  });
  xk.forEach(function(k){rows.push({k:xs[k].t,s:xs[k].t+' – 🎆 '+xs[k].n+(xs[k].d?' ✅':'')})});
  rows.sort(function(a,b){return a.k<b.k?-1:a.k>b.k?1:0});
  out+=rows.map(function(r){return r.s}).join('\n');
  return {text:out.trim(),ll:ll,dn:anyD||ps.done>0};
}
function legend(ll,d){var l=[];if(ll)l.push('⚡ = Lightning Lane');if(d)l.push('✅ = ya hecha');return l.length?'\n\n'+l.join('\n'):''}
function dayMsg(day){var b=dayBody(day);return b.text?b.text+legend(b.ll,b.dn):''}
function allMsg(){
  var parts=[],ll=false,d=false;
  S.days.forEach(function(x){var b=dayBody(x);if(b.text){parts.push(b.text);if(b.ll)ll=true;if(b.dn)d=true}});
  return parts.length?parts.join('\n\n')+legend(ll,d):'';
}

