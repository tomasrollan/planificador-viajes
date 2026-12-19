/* ===== Fichas: de qué se trata cada atracción =====
   Textos propios y orientativos (no son los de Disney). Segunda posición: cosas a saber antes de subir. */
var INFO={
/* Magic Kingdom */
'Walt Disney World Railroad':['Tren a vapor que bordea el parque. Tranquilo y al aire libre: sirve para descansar y para moverse entre zonas.',['Tranquilo','Al aire libre']],
'Main Street Vehicles':['Vehículos antiguos (ómnibus, autos de época, tranvía a caballo) que recorren Main Street de punta a punta.',['Tranquilo','Al aire libre']],
'Jungle Cruise':['Paseo en bote por ríos de selva con animales mecánicos. El guía va haciendo chistes todo el viaje (en inglés).',['Tranquilo','Al aire libre','En inglés']],
'Pirates of the Caribbean':['Paseo en bote bajo techo entre escenas de piratas, con música y muñecos animados. Tiene una caída chica a oscuras.',['Oscuridad','Caída chica','Puede salpicar']],
'The Magic Carpets of Aladdin':['Alfombras voladoras que giran en círculo; vos manejás la altura y la inclinación. Un camello puede escupir agua al pasar.',['Gira','Puede salpicar']],
"Walt Disney's Enchanted Tiki Room":['Show sentado y bajo techo con pájaros, flores y tótems animados que cantan. Bueno para descansar con aire acondicionado.',['Sentado','Con aire']],
'Swiss Family Treehouse':['Casa del árbol para recorrer a pie a tu ritmo. Son muchas escaleras, sin fila casi nunca.',['A pie','Muchas escaleras']],
'Big Thunder Mountain Railroad':['Montaña rusa con forma de tren minero, al aire libre. Rápida y con muchas curvas, pero sin vueltas de cabeza ni caídas grandes. Buena primera montaña rusa.',['Velocidad','Sacudidas','Sin vueltas de cabeza']],
"Tiana's Bayou Adventure":['Paseo en tronco con escenas musicales de «La princesa y el sapo». La mayor parte es tranquila, y termina con una caída grande de unos 15 metros.',['Caída grande','Te mojás','Tramos oscuros']],
'Country Bear Musical Jamboree':['Show musical sentado, con osos animados que cantan. Bajo techo y con aire.',['Sentado','Con aire']],
'Haunted Mansion':['Recorrido lento en carritos por una mansión embrujada. Es más simpática que de miedo, pero es oscura y hay fantasmas. Sin caídas.',['Oscuridad','Sustos leves','Lento']],
'The Hall of Presidents':['Show en teatro con muñecos animados de los presidentes de Estados Unidos y una película. En inglés.',['Sentado','Con aire','En inglés']],
"Peter Pan's Flight":['Barquitos colgantes que «vuelan» sobre Londres de noche y el País de Nunca Jamás. Suave y corto.',['Suave','Oscuridad']],
'Seven Dwarfs Mine Train':['Montaña rusa familiar: los carritos se hamacan en las curvas y un tramo pasa por dentro de la mina de los enanos. Suave, sin caídas fuertes.',['Suave','Sin vueltas de cabeza']],
"it's a small world":['Paseo lento en bote entre muñecos de todo el mundo que cantan la misma canción. Para todas las edades.',['Tranquilo','Con aire']],
'Dumbo the Flying Elephant':['Elefantes que giran en círculo; con una palanca subís y bajás. Clásico para los más chicos.',['Gira','Para chiquitos']],
'Mad Tea Party':['Las tazas que giran: vos decidís cuánto con el volante del centro. Puede marear.',['Gira mucho','Puede marear']],
"Mickey's PhilharMagic":['Película en 3D en un teatro, con Donald y canciones de los clásicos. Tiene efectos de viento, agua y aromas.',['Anteojos 3D','Sentado','Con aire']],
'The Barnstormer':['Montaña rusa infantil muy corta (menos de un minuto), con Goofy piloto. Ideal para probar si a los chicos les gustan.',['Corta','Para chicos']],
'The Many Adventures of Winnie the Pooh':['Recorrido en «tarros de miel» por escenas de Winnie the Pooh. Hay un tramo que salta con Tigger.',['Suave','Tramos oscuros']],
'Under the Sea - Journey of The Little Mermaid':['Recorrido lento en almejas por las escenas y canciones de «La Sirenita».',['Tranquilo','Tramos oscuros']],
'Prince Charming Regal Carrousel':['Calesita clásica de caballos, al lado del castillo.',['Tranquilo','Gira lento']],
'Enchanted Tales with Belle':['Cuento interactivo con Bella: eligen gente del público (chicos y grandes) para actuar los personajes. En inglés.',['Participativo','En inglés']],
'Space Mountain':['Montaña rusa bajo techo y casi a oscuras, como un viaje por el espacio. No ves las curvas venir: es brusca, con caídas cortas. Sin vueltas de cabeza.',['Oscuridad total','Brusca','Caídas cortas']],
'TRON Lightcycle / Run':['Montaña rusa de lanzamiento: vas inclinado hacia adelante, como en una moto. De las más rápidas de Disney, con un tramo afuera y otro adentro. Las cosas van a un locker gratis antes de subir.',['Mucha velocidad','Posición de moto','Locker obligatorio']],
"Buzz Lightyear's Space Ranger Spin":['Recorrido con pistola láser: disparás a los blancos y sumás puntos. Podés girar el carrito con una palanca.',['Juego de puntería','Gira si querés']],
'Monsters, Inc. Laugh Floor':['Show de humor interactivo: los monstruos en pantalla charlan con el público. En inglés.',['Sentado','Con aire','En inglés']],
'Tomorrowland Speedway':['Autitos a nafta que van sobre una guía; maneja uno y el otro acompaña. Son ruidosos y hay olor a combustible.',['Al aire libre','Ruidoso']],
'Astro Orbiter':['Cohetes que giran bastante rápido y en altura: se sube en ascensor a una plataforma. Linda vista de Tomorrowland.',['Gira','Altura']],
'Tomorrowland Transit Authority PeopleMover':['Trencito elevado y tranquilo que recorre Tomorrowland y pasa por dentro de Space Mountain. Ideal para descansar.',['Tranquilo','Un tramo oscuro']],
"Walt Disney's Carousel of Progress":['Teatro que gira alrededor de escenas con muñecos animados sobre el progreso en el hogar durante el siglo XX.',['Sentado','Con aire']],
/* EPCOT */
'Spaceship Earth':['Recorrido lento por dentro de la esfera gigante, sobre la historia de la comunicación. Oscuro y tranquilo; un tramo se baja de espaldas.',['Tranquilo','Oscuridad']],
'Disney & Pixar Short Film Festival':['Tres cortos animados en 3D, en un cine con algunos efectos en la sala.',['Anteojos 3D','Sentado','Con aire']],
'Journey Into Imagination with Figment':['Recorrido lento sobre los sentidos con el dragoncito Figment. Tiene un flash de luz, algún ruido fuerte y un olor feo de broma.',['Tranquilo','Tramos oscuros']],
'Meet Mickey and Friends':['Encuentro para saludar y sacarse fotos con Mickey y sus amigos.',['Personajes','Fotos']],
'Guardians of the Galaxy: Cosmic Rewind':['Montaña rusa bajo techo y a oscuras: los carritos giran para que mires la acción y arranca con un lanzamiento marcha atrás. Con música. Sin vueltas de cabeza, pero puede marear bastante.',['Oscuridad','Gira','Puede marear','Velocidad']],
'Test Track':['Vas en un auto de prueba por distintos tramos y termina con una vuelta al aire libre a unos 100 km/h, con curva inclinada.',['Mucha velocidad','Tramo al aire libre']],
'Mission: SPACE':['Simulador de un despegue espacial en una cabina chica y cerrada. Hay dos versiones: la Naranja gira de verdad para generar fuerza y es fuerte; la Verde es suave.',['Cabina cerrada','Naranja: puede marear mucho','Verde: suave']],
"Soarin' Around the World":['Simulador de vuelo en ala delta: te elevan unos metros frente a una pantalla gigante curva. Suave, con viento y aromas. Puede impresionar si te dan miedo las alturas.',['Suave','Sensación de altura']],
'Living with the Land':['Paseo lento en bote por invernaderos y cultivos reales del parque. Tranquilo y con aire.',['Tranquilo','Con aire']],
'The Seas with Nemo & Friends':['Recorrido lento en almejas buscando a Nemo; termina frente a un acuario enorme que se puede recorrer después.',['Tranquilo','Tramos oscuros']],
'Turtle Talk with Crush':['Show interactivo: la tortuga Crush habla en vivo con los chicos del público. En inglés.',['Sentado','Con aire','En inglés']],
'Journey of Water, Inspired by Moana':['Sendero a pie con juegos de agua que reaccionan cuando te acercás. A tu ritmo.',['A pie','Te podés mojar']],
'Awesome Planet':['Película sobre el planeta Tierra en un cine grande, con algunos efectos en la sala.',['Sentado','Con aire']],
'Frozen Ever After':['Paseo en bote por escenas y canciones de «Frozen». Tiene un tramo marcha atrás y una caída chica.',['Caída chica','Puede salpicar','Tramos oscuros']],
"Remy's Ratatouille Adventure":['Recorrido en 3D sin rieles: te achicás al tamaño de una rata y corrés por la cocina. Se mueve y gira suave, con efectos de agua y calor.',['Anteojos 3D','Gira suave']],
'Gran Fiesta Tour Starring The Three Caballeros':['Paseo lento en bote dentro de la pirámide de México, con Donald y Los Tres Caballeros.',['Tranquilo','Con aire']],
'Meet Anna and Elsa at the Royal Sommerhus':['Encuentro para saludar y sacarse fotos con Anna y Elsa.',['Personajes','Fotos']],
'Beauty and the Beast Sing-Along':['Película corta de «La Bella y la Bestia» para cantar, en un cine.',['Sentado','Con aire','En inglés']],
'Reflections of China':['Película sobre China en pantalla circular de 360°. Se mira de pie.',['De pie','Con aire']],
'The American Adventure':['Show de media hora con muñecos animados y película sobre la historia de Estados Unidos. En inglés.',['Sentado','Con aire','En inglés']],
'Canada Far and Wide':['Película sobre Canadá en pantalla circular de 360°. Se mira de pie.',['De pie','Con aire']],
/* Hollywood Studios */
"Mickey & Minnie's Runaway Railway":['Recorrido sin rieles por dentro de un dibujito de Mickey. Los vagones se mueven, giran y bailan suave. Sin anteojos; para toda la familia.',['Suave','Gira suave']],
"Rock 'n' Roller Coaster Starring The Muppets":['Montaña rusa bajo techo y a oscuras, con música fuerte. Arranca con un lanzamiento de 0 a unos 90 km/h en menos de 3 segundos y tiene tres vueltas de cabeza. La más intensa del parque.',['Vueltas de cabeza','Lanzamiento','Oscuridad','Música fuerte']],
'The Twilight Zone Tower of Terror':['Un ascensor «embrujado» que cae y sube varias veces, en un orden que cambia cada vez. Es caída libre de verdad: te despegás del asiento.',['Caída libre','Oscuridad','Sustos']],
'Beauty and the Beast - Live on Stage':['Musical en vivo de «La Bella y la Bestia», estilo teatro, en un anfiteatro techado.',['Sentado','Show en vivo']],
'Fantasmic!':['Show nocturno en un anfiteatro grande, con agua, fuego, proyecciones y personajes. Aparecen villanos y hay ruidos fuertes. Conviene llegar con tiempo.',['De noche','Ruidos fuertes','Al aire libre']],
'Disney Villains: Unfairly Ever After':['Show en teatro protagonizado por villanos de Disney. Bajo techo.',['Sentado','Con aire']],
'Star Tours - The Adventure Continues':['Simulador de vuelo en 3D de Star Wars: la nave se sacude de verdad y la historia cambia al azar. Puede marear.',['Anteojos 3D','Movimiento brusco','Puede marear']],
'Indiana Jones Epic Stunt Spectacular!':['Show en vivo de dobles de riesgo que recrean escenas de Indiana Jones, con fuego y explosiones. Dura cerca de media hora.',['Ruidos fuertes','Show en vivo','Sentado']],
'For the First Time in Forever: A Frozen Sing-Along Celebration':['Show para cantar las canciones de «Frozen», con Anna, Elsa y dos narradores graciosos. Teatro con aire.',['Sentado','Con aire','En inglés']],
'Vacation Fun (Mickey Shorts Theater)':['Corto animado de Mickey de unos 10 minutos, en un cine. Bueno para sentarse un rato con aire.',['Sentado','Con aire']],
'Star Wars: Rise of the Resistance':['Experiencia larga en varias etapas: caminás por una nave, te «capturan» y escapás en un vehículo sin rieles. Combina simulador, efectos enormes y una caída corta al final.',['Tramos oscuros','Caída corta','Ruidos fuertes']],
'Millennium Falcon: Smugglers Run':['Simulador donde tu grupo de seis maneja el Halcón Milenario: dos pilotean, dos disparan y dos reparan. Es movido y puede marear.',['Simulador','Puede marear','En equipo']],
'Slinky Dog Dash':['Montaña rusa familiar al aire libre, con dos lanzamientos. Divertida y suave: sin vueltas de cabeza ni caídas fuertes.',['Suave','Al aire libre','Sin vueltas de cabeza']],
'Toy Story Mania!':['Juego de tiro en 3D: el carrito gira de pantalla en pantalla y competís por puntos con el de al lado.',['Anteojos 3D','Gira','Juego de puntería']],
'Alien Swirling Saucers':['Platos voladores que te sacuden hacia los costados en cada curva, tipo látigo. Marea menos que las tazas.',['Gira','Sacudidas']],
'The Little Mermaid - A Musical Adventure':['Show musical en teatro con la historia de «La Sirenita».',['Sentado','Con aire']],
'Disney Jr. Mickey Mouse Clubhouse Live!':['Show en vivo pensado para los más chiquitos, con personajes de Disney Jr. Se canta y se baila.',['Para chiquitos','Con aire']],
'Walt Disney Presents':['Galería para recorrer a pie con objetos, maquetas e historia de Walt Disney y los parques.',['A pie','Con aire']],
'The Magic of Disney Animation':['Espacio dedicado a la animación de Disney. Es una experiencia nueva: fijate en la app oficial qué incluye hoy.',['Con aire']],
/* Animal Kingdom */
'Zootopia: Better Zoogether!':['Show en el teatro que está dentro del Árbol de la Vida, con los personajes de «Zootopia» y efectos en la sala.',['Sentado','Con aire']],
'Discovery Island Trails':['Senderos a pie alrededor del Árbol de la Vida, con animales y los tallados del tronco de cerca.',['A pie','Al aire libre']],
'Adventurers Outpost (Mickey y Minnie)':['Encuentro para saludar y sacarse fotos con Mickey y Minnie vestidos de exploradores.',['Personajes','Fotos','Con aire']],
'Kilimanjaro Safaris':['Safari en camión abierto por una sabana con animales reales: jirafas, elefantes, leones, rinocerontes. El camino tiene pozos y se sacude. Unos 20 minutos.',['Animales reales','Se sacude','Al aire libre']],
'Festival of the Lion King':['Musical en vivo con cantantes, acróbatas y carrozas de «El Rey León», en un teatro circular techado. Media hora.',['Show en vivo','Sentado']],
'Gorilla Falls Exploration Trail':['Sendero a pie para ver gorilas, hipopótamos y aves, a tu ritmo.',['A pie','Animales reales']],
'Wildlife Express Train':['Tren que lleva a Conservation Station (es la única forma de llegar). Unos 7 minutos por tramo.',['Tranquilo','Al aire libre']],
'Expedition Everest - Legend of the Forbidden Mountain':['Montaña rusa rápida por dentro y fuera de la montaña. Tiene un tramo marcha atrás a oscuras y una caída grande de unos 24 metros. Sin vueltas de cabeza.',['Caída grande','Marcha atrás','Velocidad','Tramo oscuro']],
'Kali River Rapids':['Rápidos en una balsa redonda para doce. Tiene una caída mediana y es casi seguro que alguien termina empapado.',['Te empapás','Caída mediana']],
'Finding Nemo: The Big Blue... and Beyond!':['Musical en vivo con títeres grandes y las canciones de «Buscando a Nemo». Teatro con aire.',['Show en vivo','Sentado','Con aire']],
'Feathered Friends in Flight!':['Show con aves reales que vuelan bajo sobre el público. Al aire libre.',['Animales reales','Al aire libre']],
'Maharajah Jungle Trek':['Sendero a pie entre ruinas para ver tigres, murciélagos gigantes y un dragón de Komodo.',['A pie','Animales reales']],
'Avatar Flight of Passage':['Simulador en 3D: vas montado como en una moto sobre un banshee y volás por Pandora. La sensación de altura y de caída es muy real. El asiento te sujeta por la espalda y las piernas.',['Anteojos 3D','Sensación de caída','Puede marear','Asiento ajustado']],
"Na'vi River Journey":['Paseo lento en bote por una selva que brilla en la oscuridad. Sin caídas; para todos.',['Tranquilo','Oscuridad']],
"Bluey's Wild World at Conservation Station":['Espacio con juegos y actividades de Bluey para los más chicos. Es nuevo: fijate en la app oficial qué incluye hoy.',['Para chicos']],
'The Animation Experience at Conservation Station':['Clase de dibujo de unos 25 minutos: un artista te enseña paso a paso a dibujar un personaje y te llevás la hoja.',['Sentado','Con aire']]
};
function infoModal(id){
  var r=RIDES[id];if(!r)return;
  var f=INFO[r.name]||['',[]],t=TY[r.t]||['',''],hm=HMIN[r.name],n=inten(r),d=durOf(r),rows=[];
  rows.push(['Tipo',t[0]+' '+t[1]]);
  rows.push(['Dónde',PK[r.park].emoji+' '+PK[r.park].name+' · '+r.land]);
  rows.push(['Altura mínima',hm?hm+' cm':'No tiene']);
  if(n)rows.push(['Intensidad',n===3?'Fuerte':n===2?'Media':'Baja']);
  if(d)rows.push(['Dura','unos '+d+' min (la experiencia completa, sin la fila)']);
  rows.push(['Lightning Lane',r.ll?LLN[r.ll]:'No tiene']);
  U.modal='info';
  capShow('<h2 style="padding-right:8px">'+esc(r.name)+'</h2>'+
    (f[0]?'<p style="margin:6px 0 10px">'+esc(f[0])+'</p>':'<p class="fine">Todavía no tenemos una descripción de esta.</p>')+
    (f[1].length?'<p style="margin:0 0 10px;display:flex;flex-wrap:wrap;gap:6px">'+f[1].map(function(x){return '<span class="b b0">'+esc(x)+'</span>'}).join('')+'</p>':'')+
    '<dl class="ficha">'+rows.map(function(x){return '<div><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('')+'</dl>'+
    (r.o.note?'<p class="fine" style="margin:8px 0 0">📌 '+esc(r.o.note)+'</p>':'')+
    '<p class="fine" style="margin:10px 0 0">Descripción propia y orientativa, no oficial. Si tenés alguna condición de salud o dudas con los chicos, mirá las advertencias en la ficha de Disney. <a href="https://www.google.com/search?q='+encodeURIComponent(r.name+' Walt Disney World site:disneyworld.disney.go.com')+'" target="_blank" rel="noopener">Buscar la ficha oficial</a></p>'+
    '<div class="acts"><button class="btn" data-act="mclose">Listo</button></div>');
}
