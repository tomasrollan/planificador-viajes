
(function(){
'use strict';
var TY={c:['🎢','Montaña rusa'],t:['🔥','Emoción fuerte'],d:['🚋','Recorrido temático'],b:['🚣','Paseo en bote'],s:['🎭','Show'],f:['🎠','Familiar'],m:['🚀','Simulador'],w:['🥾','Recorrido a pie'],k:['🤝','Personajes'],r:['🚂','Tren'],a:['🦁','Safari']};
var LLN={1:'Multi Pass · Tier 1',2:'Multi Pass · Tier 2',3:'Single Pass (se paga aparte)',4:'Multi Pass'};
var LLM={1:'LL Multi Pass T1',2:'LL Multi Pass T2',3:'LL Single Pass',4:'LL Multi Pass'};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
function slug(s){return norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}

/* ll: 0 sin Lightning Lane · 1 Multi Pass Tier 1 · 2 Multi Pass Tier 2 · 3 Single Pass · 4 Multi Pass sin tiers */
var PARKS=[
{id:'mk',name:'Magic Kingdom',emoji:'🏰',notes:[
 'Pirates of the Caribbean cierra por refurbishment extenso desde el 11/01/2027 (último día: 10/01/2027).',
 "Walt Disney's Carousel of Progress está cerrado; reabriría a fines de la primavera de 2027."],
 lands:[
 {n:'Main Street, U.S.A.',r:[
  ['Walt Disney World Railroad','r',0,{note:'Opera en modo shuttle; la estación de Frontierland está cerrada.'}],
  ['Main Street Vehicles','f',0,{note:'Solo por la mañana.'}]]},
 {n:'Adventureland',r:[
  ['Jungle Cruise','b',1],
  ['Pirates of the Caribbean','d',2,{from:'2027-01-11',note:'Cierra por refurbishment desde el 11/01/2027.'}],
  ['The Magic Carpets of Aladdin','f',1],
  ["Walt Disney's Enchanted Tiki Room",'s',0],
  ['Swiss Family Treehouse','w',0]]},
 {n:'Frontierland',r:[
  ['Big Thunder Mountain Railroad','c',1],
  ["Tiana's Bayou Adventure",'b',1,{note:'Verificá el estado: una guía la marca en refurbishment con reapertura el 18/12/2026.'}],
  ['Country Bear Musical Jamboree','s',0]]},
 {n:'Liberty Square',r:[
  ['Haunted Mansion','d',2],
  ['The Hall of Presidents','s',0]]},
 {n:'Fantasyland',r:[
  ["Peter Pan's Flight",'d',1],
  ['Seven Dwarfs Mine Train','c',3],
  ["it's a small world",'b',2],
  ['Dumbo the Flying Elephant','f',2],
  ['Mad Tea Party','f',2],
  ["Mickey's PhilharMagic",'s',2],
  ['The Barnstormer','c',2],
  ['The Many Adventures of Winnie the Pooh','d',2],
  ['Under the Sea - Journey of The Little Mermaid','d',2],
  ['Prince Charming Regal Carrousel','f',0],
  ['Enchanted Tales with Belle','s',0]]},
 {n:'Tomorrowland',r:[
  ['Space Mountain','c',1],
  ['TRON Lightcycle / Run','c',3],
  ["Buzz Lightyear's Space Ranger Spin",'d',2],
  ['Monsters, Inc. Laugh Floor','s',2],
  ['Tomorrowland Speedway','f',2],
  ['Astro Orbiter','f',0],
  ['Tomorrowland Transit Authority PeopleMover','f',0],
  ["Walt Disney's Carousel of Progress",'s',0,{closed:true,note:'Cerrado por renovación (reabriría a fines de la primavera de 2027).'}]]}
 ]},
{id:'ep',name:'EPCOT',emoji:'🌐',notes:[
 'Soarin\' puede estar funcionando como "Soarin\' Across America" según la versión en cartel.',
 'La cantidad de atracciones con Multi Pass varía según la guía (11 a 13): confirmá en la app oficial.'],
 lands:[
 {n:'World Celebration',r:[
  ['Spaceship Earth','d',2],
  ['Disney & Pixar Short Film Festival','s',2],
  ['Journey Into Imagination with Figment','d',2],
  ['Meet Mickey and Friends','k',0]]},
 {n:'World Discovery',r:[
  ['Guardians of the Galaxy: Cosmic Rewind','c',3],
  ['Test Track','t',1],
  ['Mission: SPACE','m',2]]},
 {n:'World Nature',r:[
  ["Soarin' Around the World",'m',2],
  ['Living with the Land','b',2],
  ['The Seas with Nemo & Friends','d',2],
  ['Turtle Talk with Crush','s',2],
  ['Journey of Water, Inspired by Moana','w',0],
  ['Awesome Planet','s',0]]},
 {n:'World Showcase',r:[
  ['Frozen Ever After','b',1,{note:'Noruega.'}],
  ["Remy's Ratatouille Adventure",'d',1,{note:'Francia.'}],
  ['Gran Fiesta Tour Starring The Three Caballeros','b',0,{note:'México.'}],
  ['Meet Anna and Elsa at the Royal Sommerhus','k',0,{note:'Noruega.'}],
  ['Beauty and the Beast Sing-Along','s',0,{note:'Francia.'}],
  ['Reflections of China','s',0],
  ['The American Adventure','s',0],
  ['Canada Far and Wide','s',0]]}
 ]},
{id:'hs',name:'Hollywood Studios',emoji:'🎬',notes:[
 'Monstropolis (la nueva zona de Monsters, Inc.) todavía no abrió: se inaugura por etapas desde 2027.'],
 lands:[
 {n:'Hollywood Boulevard',r:[
  ["Mickey & Minnie's Runaway Railway",'d',1]]},
 {n:'Sunset Boulevard',r:[
  ["Rock 'n' Roller Coaster Starring The Muppets",'c',1],
  ['The Twilight Zone Tower of Terror','t',2],
  ['Beauty and the Beast - Live on Stage','s',2],
  ['Fantasmic!','s',0],
  ['Disney Villains: Unfairly Ever After','s',0]]},
 {n:'Echo Lake',r:[
  ['Star Tours - The Adventure Continues','m',2],
  ['Indiana Jones Epic Stunt Spectacular!','s',2],
  ['For the First Time in Forever: A Frozen Sing-Along Celebration','s',2],
  ['Vacation Fun (Mickey Shorts Theater)','s',0]]},
 {n:"Star Wars: Galaxy's Edge",r:[
  ['Star Wars: Rise of the Resistance','d',3],
  ['Millennium Falcon: Smugglers Run','m',1]]},
 {n:'Toy Story Land',r:[
  ['Slinky Dog Dash','c',1],
  ['Toy Story Mania!','d',2],
  ['Alien Swirling Saucers','f',2]]},
 {n:'Animation Courtyard',r:[
  ['The Little Mermaid - A Musical Adventure','s',2],
  ['Disney Jr. Mickey Mouse Clubhouse Live!','s',2],
  ['Walt Disney Presents','s',0],
  ['The Magic of Disney Animation','s',0]]}
 ]},
{id:'ak',name:'Animal Kingdom',emoji:'🦁',notes:[
 'Animal Kingdom no tiene Tier 1 / Tier 2 por ahora: el Multi Pass es uno solo.',
 'Dinoland U.S.A. cerró (DINOSAUR cerró el 02/02/2026). Pueblo Esperanza, la zona nueva, abre en 2027.'],
 lands:[
 {n:'Discovery Island',r:[
  ['Zootopia: Better Zoogether!','s',4,{note:'Dentro del Tree of Life.'}],
  ['Discovery Island Trails','w',0],
  ['Adventurers Outpost (Mickey y Minnie)','k',0]]},
 {n:'Africa',r:[
  ['Kilimanjaro Safaris','a',4,{note:'Suele cerrar más temprano que el resto del parque.'}],
  ['Festival of the Lion King','s',4],
  ['Gorilla Falls Exploration Trail','w',0],
  ['Wildlife Express Train','r',0]]},
 {n:'Asia',r:[
  ['Expedition Everest - Legend of the Forbidden Mountain','c',4],
  ['Kali River Rapids','b',4],
  ['Finding Nemo: The Big Blue... and Beyond!','s',4],
  ['Feathered Friends in Flight!','s',4],
  ['Maharajah Jungle Trek','w',0]]},
 {n:'Pandora - The World of Avatar',r:[
  ['Avatar Flight of Passage','m',3],
  ["Na'vi River Journey",'b',4]]},
 {n:'Conservation Station',r:[
  ["Bluey's Wild World at Conservation Station",'f',0,{note:'Nuevo (mayo 2026). Sin dato confirmado de Lightning Lane.'}],
  ['The Animation Experience at Conservation Station','s',0]]}
 ]}
];

var RIDES={},PK={};
PARKS.forEach(function(p){
  PK[p.id]=p;
  p.lands.forEach(function(l){
    l.rides=l.r.map(function(a){
      var id=p.id+'__'+slug(a[0]);
      return RIDES[id]={id:id,name:a[0],t:a[1],ll:a[2],o:a[3]||{},park:p.id,land:l.n};
    });
  });
});

var TIMES=[];
for(var h=7;h<=23;h++){[0,15,30,45].forEach(function(m){TIMES.push((h<10?'0':'')+h+':'+(m<10?'0':'')+m)})}
function timeOpts(sel){
  var list=TIMES.slice();
  if(sel&&list.indexOf(sel)<0){list.push(sel);list.sort()}
  return '<option value="">Sin hora</option>'+list.map(function(t){return '<option value="'+t+'"'+(t===sel?' selected':'')+'>'+t+'</option>'}).join('');
}

