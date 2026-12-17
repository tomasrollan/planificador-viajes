/* ===== Esperas en vivo (themeparks.wiki) y fotos (Wikipedia) ===== */
var API={mk:'75ea578a-adc8-4116-a54d-dccb60765ef9',ep:'47f90d2c-e191-4239-a466-5892ef59a88b',hs:'288747d1-8b4f-4a64-867e-ea7c9b27bad8',ak:'1c84a229-8862-4648-9c71-378ddd2c7693'};
var ALIAS={
 'Jungle Cruise':['Jingle Cruise'],
 "Soarin' Around the World":["Soarin' Across America"],
 'Living with the Land':['Living with the Land – Glimmering Greenhouses'],
 'Star Tours - The Adventure Continues':['Star Tours – The Adventures Continue'],
 'Canada Far and Wide':['Canada Far and Wide in Circle-Vision 360'],
 'Walt Disney World Railroad':['Walt Disney World Railroad - Main Street, U.S.A.'],
 'Vacation Fun (Mickey Shorts Theater)':['Vacation Fun - An Original Animated Short with Mickey & Minnie']
};
var WPT={
 'Jungle Cruise':['Jungle Cruise (attraction)','Jungle Cruise'],
 'Pirates of the Caribbean':['Pirates of the Caribbean (attraction)'],
 'The Magic Carpets of Aladdin':['The Magic Carpets of Aladdin'],
 'Big Thunder Mountain Railroad':['Big Thunder Mountain Railroad'],
 "Tiana's Bayou Adventure":["Tiana's Bayou Adventure"],
 'Haunted Mansion':['Haunted Mansion'],
 "Peter Pan's Flight":["Peter Pan's Flight"],
 'Seven Dwarfs Mine Train':['Seven Dwarfs Mine Train'],
 "it's a small world":["It's a Small World"],
 'Dumbo the Flying Elephant':['Dumbo the Flying Elephant'],
 'Mad Tea Party':['Mad Tea Party'],
 "Mickey's PhilharMagic":["Mickey's PhilharMagic"],
 'The Barnstormer':['The Barnstormer'],
 'The Many Adventures of Winnie the Pooh':['The Many Adventures of Winnie the Pooh (attraction)','The Many Adventures of Winnie the Pooh'],
 'Under the Sea - Journey of The Little Mermaid':['Under the Sea – Journey of The Little Mermaid','Under the Sea: Journey of the Little Mermaid'],
 'Space Mountain':['Space Mountain (Magic Kingdom)'],
 'TRON Lightcycle / Run':['Tron Lightcycle / Run'],
 "Buzz Lightyear's Space Ranger Spin":["Buzz Lightyear's Space Ranger Spin"],
 'Monsters, Inc. Laugh Floor':['Monsters, Inc. Laugh Floor'],
 'Tomorrowland Speedway':['Tomorrowland Speedway'],
 'Astro Orbiter':['Astro Orbiter'],
 'Tomorrowland Transit Authority PeopleMover':['Tomorrowland Transit Authority PeopleMover'],
 "Walt Disney's Carousel of Progress":["Walt Disney's Carousel of Progress"],
 "Walt Disney's Enchanted Tiki Room":["Walt Disney's Enchanted Tiki Room"],
 'The Hall of Presidents':['The Hall of Presidents'],
 'Country Bear Musical Jamboree':['Country Bear Jamboree'],
 'Walt Disney World Railroad':['Walt Disney World Railroad'],
 'Swiss Family Treehouse':['Swiss Family Treehouse'],
 'Prince Charming Regal Carrousel':['Prince Charming Regal Carrousel'],
 'Spaceship Earth':['Spaceship Earth (Epcot)','Spaceship Earth'],
 'Disney & Pixar Short Film Festival':['Disney and Pixar Short Film Festival'],
 'Journey Into Imagination with Figment':['Journey into Imagination with Figment'],
 'Guardians of the Galaxy: Cosmic Rewind':['Guardians of the Galaxy: Cosmic Rewind'],
 'Test Track':['Test Track'],
 'Mission: SPACE':['Mission: Space'],
 "Soarin' Around the World":["Soarin' Around the World","Soarin'"],
 'Living with the Land':['Living with the Land'],
 'The Seas with Nemo & Friends':['The Seas with Nemo & Friends'],
 'Turtle Talk with Crush':['Turtle Talk with Crush'],
 'Journey of Water, Inspired by Moana':['Journey of Water, Inspired by Moana'],
 'Frozen Ever After':['Frozen Ever After'],
 "Remy's Ratatouille Adventure":["Remy's Ratatouille Adventure"],
 'Gran Fiesta Tour Starring The Three Caballeros':['Gran Fiesta Tour Starring The Three Caballeros'],
 'The American Adventure':['The American Adventure'],
 "Mickey & Minnie's Runaway Railway":["Mickey & Minnie's Runaway Railway"],
 "Rock 'n' Roller Coaster Starring The Muppets":["Rock 'n' Roller Coaster Starring The Muppets","Rock 'n' Roller Coaster Starring Aerosmith"],
 'The Twilight Zone Tower of Terror':['The Twilight Zone Tower of Terror'],
 'Star Tours - The Adventure Continues':['Star Tours – The Adventures Continue','Star Tours'],
 'Indiana Jones Epic Stunt Spectacular!':['Indiana Jones Epic Stunt Spectacular'],
 'Fantasmic!':['Fantasmic!'],
 'Star Wars: Rise of the Resistance':['Star Wars: Rise of the Resistance'],
 'Millennium Falcon: Smugglers Run':['Millennium Falcon: Smugglers Run'],
 'Slinky Dog Dash':['Slinky Dog Dash'],
 'Toy Story Mania!':['Toy Story Midway Mania!'],
 'Alien Swirling Saucers':['Alien Swirling Saucers'],
 'Beauty and the Beast - Live on Stage':['Beauty and the Beast – Live on Stage'],
 'Zootopia: Better Zoogether!':['Zootopia: Better Zoogether!'],
 'Kilimanjaro Safaris':['Kilimanjaro Safaris'],
 'Festival of the Lion King':['Festival of the Lion King'],
 'Expedition Everest - Legend of the Forbidden Mountain':['Expedition Everest'],
 'Kali River Rapids':['Kali River Rapids'],
 'Finding Nemo: The Big Blue... and Beyond!':['Finding Nemo: The Big Blue... and Beyond!'],
 'Feathered Friends in Flight!':['Feathered Friends in Flight!'],
 'Avatar Flight of Passage':['Avatar Flight of Passage','Pandora – The World of Avatar'],
 "Na'vi River Journey":["Na'vi River Journey"]
};
function mkey(s){return String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/&/g,' and ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'').replace(/^the/,'')}
var LIVE={},IMG={},IMGSTAT={ok:0,total:0,done:false};
function hhmm(iso){var m=iso&&String(iso).match(/T(\d\d:\d\d)/);return m?m[1]:''}
function parseLive(pid,json){
  var byKey={};
  (json.liveData||[]).forEach(function(e){if(e.entityType==='ATTRACTION')byKey[mkey(e.name)]=e});
  var out={};
  Object.keys(RIDES).forEach(function(id){
    var r=RIDES[id];if(r.park!==pid)return;
    var keys=[mkey(r.name)].concat((ALIAS[r.name]||[]).map(mkey)),e=null;
    for(var i=0;i<keys.length&&!e;i++)e=byKey[keys[i]];
    if(!e)return;
    var q=e.queue||{},st=q.STANDBY,rt=q.RETURN_TIME,pd=q.PAID_RETURN_TIME;
    out[id]={eid:e.id||'',status:e.status||'',wait:(st&&typeof st.waitTime==='number')?st.waitTime:null,
      ret:rt?{state:rt.state,start:hhmm(rt.returnStart),end:hhmm(rt.returnEnd)}:null,
      paid:pd?{state:pd.state,price:(pd.price&&(pd.price.formatted||(pd.price.amount!=null?'$'+(pd.price.amount/100).toFixed(2):'')))||'',start:hhmm(pd.returnStart),end:hhmm(pd.returnEnd)}:null};
  });
  return out;
}
function loadLive(pid){
  var ctl=new AbortController(),to=setTimeout(function(){ctl.abort()},15000);
  return fetch('https://api.themeparks.wiki/v1/entity/'+API[pid]+'/live',{signal:ctl.signal}).then(function(r){
    if(!r.ok)throw new Error('http '+r.status);return r.json();
  }).then(function(j){
    LIVE[pid]={ts:Date.now(),data:parseLive(pid,j),err:false};try{SHOWS[pid]=parseShows(pid,j)}catch(e){}try{fcTake(pid,j)}catch(e){}try{fcServer(pid);schLoad(pid)}catch(e){}
  }).catch(function(){
    LIVE[pid]={ts:LIVE[pid]&&LIVE[pid].ts||0,data:LIVE[pid]&&LIVE[pid].data||null,err:true};
  }).then(function(){clearTimeout(to)});
}
function liveIfStale(ms){var t=ms||120000;if(dps(cur()).some(function(k){return !LIVE[k]||Date.now()-LIVE[k].ts>t}))loadAllLive()}
function loadAllLive(){
  return Promise.all(dps(cur()).map(loadLive)).then(function(){
    watchLive();
    var a=document.activeElement;
    if(!(a&&(a.tagName==='SELECT'||a.tagName==='INPUT'))){renderBody()}else renderAlerts();
  });
}
