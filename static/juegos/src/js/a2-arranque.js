/* ---- Arranque guiado ---- */
var OB=false;try{OB=localStorage.getItem('pj_ob_v1')==='1'}catch(e){}
function obEnd(){OB=true;try{localStorage.setItem('pj_ob_v1','1')}catch(e){}}
function nextIso(iso){var p=iso.split('-').map(Number),x=new Date(p[0],p[1]-1,p[2]+1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function obStep(n){
  var d=cur(),paso='<p class="fine" style="margin:0 0 4px">Paso '+n+' de 4</p>',skip='<div><button class="lnk" data-act="obskip" style="margin:6px 0 0">Saltar</button></div>';
  U.modal='ob';
  if(n===1)capShow(paso+'<h2>¡Hola! Armemos tu día</h2><p>¿A qué parque vas?</p><div class="parks">'+PARKS.map(function(p){return '<button class="park" data-act="obpark" data-park="'+p.id+'">'+p.emoji+' '+p.name+'</button>'}).join('')+'</div>'+(SY?'':'<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><p style="margin:0 0 6px"><b>👥 ¿Ya te compartieron un plan?</b></p><p class="fine" style="margin:0 0 6px">Poné el código de 6 letras y números y ves lo mismo que el resto del grupo.</p><div class="row2" style="margin-top:0"><input type="text" id="syin" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Ej: K7M2QX" aria-label="Código del plan compartido" style="text-transform:uppercase"><button class="btn" data-act="syjoin">Unirme</button></div></div>')+skip);
  else if(n===2){
    var t=todayOrl(),tm=t?nextIso(t):'';
    capShow(paso+'<h2>¿Qué día vas a '+esc(PK[d.park].name)+'?</h2><div class="acts">'+(t?'<button class="btn" data-act="obdate" data-d="'+t+'">Hoy · '+fmtDate(t)+'</button><button class="btn ghost" data-act="obdate" data-d="'+tm+'">Mañana · '+fmtDate(tm)+'</button>':'')+'</div><div class="row2"><label>Otro día <input type="date" id="obd"></label><button class="btn ghost" data-act="obdate" data-d="">Seguir</button></div>'+skip);
  }else if(n===3){
    capShow(paso+'<h2>📍 Activá tu ubicación</h2><p>Con tu ubicación te digo qué atracción te queda más cerca, cuánto tardás caminando y qué conviene hacer en cada momento. Si un día vas a dos parques, sé en cuál estás.</p><p class="fine">No se guarda. Dentro del parque se usa para calcular el camino a pie. Cuando el celu pregunte, tocá «Permitir».</p><div class="acts"><button class="btn" data-act="obgeo">📍 Activar ubicación</button><button class="btn ghost" data-act="obnogeo">Ahora no</button></div>');
  }else capShow(paso+'<h2>¿Ya reservaste Lightning Lane?</h2><p>Si ya tenés reservas en la app de Disney, abrí <b>«Mis planes»</b>, sacá una captura de pantalla y subila: cargo las atracciones y los horarios por vos.</p><div class="acts"><button class="btn" data-act="obcap">📷 Subir capturas</button><button class="btn ghost" data-act="obrides">Todavía no: elegir atracciones</button></div>');
}
