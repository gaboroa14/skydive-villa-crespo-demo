/**
 * Villa Crespo a pie: lugares, rutas temáticas y fuentes.
 *
 * Cada lugar, dirección y dato proviene de fuentes públicas listadas en `sources` y se
 * atribuye en el texto. No se incluyen horarios ni se da por hecho el acceso al interior:
 * la app pide consultar los canales de cada lugar, como recomienda la propia página oficial.
 *
 * Posiciones: pines del mapa oficial "Turismo en Barrios" cuando existen; si no, el punto de
 * OpenStreetMap para esa dirección. Se usan solo para dibujar el mapa esquemático y estimar
 * distancias. Los enlaces de Google Maps usan la dirección exacta (`mapsQuery`).
 *
 * Contenido verificado: diciembre de 2026.
 */

export type LatLng = { lat: number; lng: number };

export type ThemeId = "cultural" | "teatro" | "deportes";

export type SourceId =
  | "official-page"
  | "official-map"
  | "barrios-creativos"
  | "up-and-coming"
  | "tango-milonga"
  | "independent-theatre"
  | "san-bernardo"
  | "la-nacion-farmacias"
  | "diario-cuyo-pugliese"
  | "wiki-malabia"
  | "atlanta-estadio"
  | "atlanta-sede"
  | "wiki-kolbowski"
  | "alt-patio"
  | "alt-excentrico"
  | "alt-jufre"
  | "alt-nun";

export interface Source {
  id: SourceId;
  title: string;
  publisher: string;
  url: string;
  /** Para qué se usa esta fuente en la app. */
  usedFor: string;
}

export interface Place {
  /** Slug estable; también es el ancla HTML (#id). */
  id: string;
  name: string;
  /** Categoría breve que se muestra sobre el nombre. */
  kind: string;
  address: string;
  addressNote?: string;
  /** Dirección exacta enviada a Google Maps (formato probado para que resuelva la altura correcta). */
  mapsQuery: string;
  /** Pin del mapa oficial u OpenStreetMap; solo para el mapa esquemático y las distancias. */
  position: LatLng;
  /** "venue": lugar con horarios propios. "outdoor": se ve desde la calle. */
  access: "venue" | "outdoor";
  summary: string;
  lookFor: string[];
  tip?: string;
  /** Programación vigente (cartelera externa), cuando corresponde. */
  programUrl?: string;
  sources: SourceId[];
  themes: ThemeId[];
}

export interface PresetRoute {
  id: ThemeId;
  name: string;
  /** Rótulo corto para el selector. */
  label: string;
  tagline: string;
  description: string;
  placeIds: string[];
  /** Cómo llegar o volver, con fuente. */
  transit: string;
  transitSources: SourceId[];
}

/** Calles del mapa esquemático, trazadas por dos puntos conocidos de cada una. */
export interface StreetLine {
  name: string;
  a: LatLng;
  b: LatLng;
  major: boolean;
}

export const OFFICIAL_PAGE_URL =
  "https://turismo.buenosaires.gob.ar/es/turismo-en-barrios/barrio-villa-crespo";
export const OFFICIAL_MAP_URL =
  "https://www.google.com/maps/d/viewer?mid=1uETI3et4Oq2hZS_kqjzdQGfgDGOqb3Fk";

const q = (address: string) => `${address}, C1414 Villa Crespo, Buenos Aires`;

export const sources: Source[] = [
  {
    id: "official-page",
    title: "Villa Crespo — Turismo en barrios: circuitos a pie",
    publisher: "Buenos Aires Ciudad, sitio oficial de turismo",
    url: OFFICIAL_PAGE_URL,
    usedFor:
      "Presentación del barrio (Café San Bernardo, tango, las paredes amarillas y azules de Atlanta) y la recomendación de consultar días y horarios con cada atractivo.",
  },
  {
    id: "official-map",
    title: "Villa Crespo | Turismo en Barrios (mapa interactivo)",
    publisher: "Buenos Aires Ciudad, mapa incluido en la página oficial",
    url: OFFICIAL_MAP_URL,
    usedFor:
      "Selección de paradas, direcciones, pines del mapa, descripciones y el circuito oficial completo (unos 3,8 km, unos 50 minutos).",
  },
  {
    id: "barrios-creativos",
    title: "Villa Crespo: mapa y audioguía (Barrios Creativos)",
    publisher: "Buenos Aires Ciudad, Ministerio de Cultura, 2019",
    url: "https://static.buenosaires.gob.ar/sites/default/files/media/document/2019/05/21/ebbbac7fc5263e03471f5a4ef86f445bbcb5f23e.pdf",
    usedFor:
      "Teatros y espacios culturales del barrio con su dirección (Nün, Patio de Actores, El Excéntrico de la 18, El Jufré, Club V, Casa Brandon), Velazco, Club Fulgor, Villa Malcolm y el Club Atlético Atlanta en Humboldt 540.",
  },
  {
    id: "up-and-coming",
    title: "Up-and-coming neighbourhoods: Villa Crespo",
    publisher: "Buenos Aires Ciudad, sitio oficial de turismo (en inglés)",
    url: "https://turismo.buenosaires.gob.ar/en/article/and-coming-neighbourhoods-villa-crespo",
    usedFor:
      "Verificación de Villa Malcolm, Club Fulgor y Café San Bernardo, la ubicación del monumento a Pugliese y sus fechas (1905–1995).",
  },
  {
    id: "tango-milonga",
    title: "8.30pm | Tango class and a neighbourhood milonga",
    publisher: "Buenos Aires Ciudad, sitio oficial de turismo (en inglés)",
    url: "https://turismo.buenosaires.gob.ar/en/atractivo/830pm-tango-class-and-neighbourhood-milonga",
    usedFor: "Villa Malcolm como club con clases de tango y milongas.",
  },
  {
    id: "independent-theatre",
    title: "7.00pm | Independent theatre",
    publisher: "Buenos Aires Ciudad, sitio oficial de turismo (en inglés)",
    url: "https://turismo.buenosaires.gob.ar/en/atractivo/700pm-independent-theatre",
    usedFor:
      "Villa Crespo como polo del teatro alternativo; Nün (Juan Ramírez de Velasco 419) y El Excéntrico de la 18º (Lerma 420).",
  },
  {
    id: "san-bernardo",
    title: "Café San Bernardo",
    publisher: "Buenos Aires Ciudad, sitio oficial de turismo",
    url: "https://turismo.buenosaires.gob.ar/es/otros-establecimientos/san-bernardo",
    usedFor:
      "Dirección, apertura en 1912, condición de Bar Notable, sala de billares, torneos y parroquianos célebres.",
  },
  {
    id: "la-nacion-farmacias",
    title:
      "Boticarios. La Estrella, Suiza y Del Águila: un paseo por las tres farmacias más antiguas de Buenos Aires",
    publisher: "La Nación (Revista Lugares), 26 de agosto de 2021",
    url: "https://www.lanacion.com.ar/revista-lugares/boticarios-la-estrella-suiza-y-del-aguila-un-paseo-por-las-tres-farmacias-mas-antiguas-de-buenos-nid26082021/",
    usedFor:
      "Antigua Farmacia del Águila: fecha de fundación, mobiliario de 1914, dirección anterior y el rodaje de 1973.",
  },
  {
    id: "diario-cuyo-pugliese",
    title: "El “maestro” Pugliese vuelve a brillar",
    publisher: "Diario de Cuyo, 17 de diciembre de 2017",
    url: "https://www.diariodecuyo.com.ar/noticias/el-maestro-pugliese-vuelve-a-brillar-409935.html",
    usedFor:
      "Monumento a Pugliese: la escultora Paula Franzi, la ubicación y la inauguración en 2005.",
  },
  {
    id: "wiki-malabia",
    title: "Malabia – Osvaldo Pugliese (Buenos Aires Underground)",
    publisher: "Wikipedia (en inglés)",
    url: "https://en.wikipedia.org/wiki/Malabia_-_Osvaldo_Pugliese_(Buenos_Aires_Underground)",
    usedFor:
      "La estación de la Línea B sobre Av. Corrientes, rebautizada en 2010 en homenaje a Pugliese.",
  },
  {
    id: "atlanta-estadio",
    title: "Estadio León Kolbowski",
    publisher: "Club Atlético Atlanta, sitio oficial",
    url: "https://caatlanta.com.ar/estadio-leon-kolbowski/",
    usedFor:
      "Ubicación del estadio (Humboldt 374), capacidad habilitada, accesos y transporte (Línea B, estación Dorrego).",
  },
  {
    id: "atlanta-sede",
    title: "Sede Social Ezequiel Kristal",
    publisher: "Club Atlético Atlanta, sitio oficial",
    url: "https://caatlanta.com.ar/sede-social/",
    usedFor:
      "Nombre y dirección de la sede social (Humboldt 540), distinta del estadio; su recuperación en 2006 tras estar cerrada desde 1991, el nombre en homenaje a Ezequiel Kristal (2014) y las actividades deportivas.",
  },
  {
    id: "wiki-kolbowski",
    title: "Estadio Don León Kolbowski",
    publisher: "Wikipedia (en inglés)",
    url: "https://en.wikipedia.org/wiki/Estadio_Don_Le%C3%B3n_Kolbowski",
    usedFor:
      "Origen del nombre (León Kolbowski, presidente del club entre 1959 y 1969, nombre asignado en 2000) y la reapertura de 2009 con tribunas de hormigón.",
  },
  {
    id: "alt-patio",
    title: "Patio de Actores",
    publisher: "Alternativa Teatral",
    url: "https://www.alternativateatral.com/espacio94-patio-de-actores",
    usedFor: "Dirección (Lerma 568) y cartelera vigente.",
  },
  {
    id: "alt-excentrico",
    title: "El Excéntrico de la 18º",
    publisher: "Alternativa Teatral",
    url: "https://www.alternativateatral.com/espacio43-el-excentrico-de-la-18",
    usedFor:
      "Dirección (Lerma 420), fundación en 1986 bajo la dirección de Cristina Banegas y cartelera vigente.",
  },
  {
    id: "alt-jufre",
    title: "El Jufré Teatro Bar",
    publisher: "Alternativa Teatral",
    url: "https://www.alternativateatral.com/espacio5886-el-jufre-teatro-bar",
    usedFor: "Dirección (Jufré 444) y cartelera vigente.",
  },
  {
    id: "alt-nun",
    title: "Nün Teatro Bar",
    publisher: "Alternativa Teatral",
    url: "https://www.alternativateatral.com/espacio5131-nn-teatro-bar",
    usedFor: "Dirección (Juan Ramírez de Velasco 419) y cartelera vigente.",
  },
];

export const places: Place[] = [
  /* ---------------- Cultural ---------------- */
  {
    id: "villa-malcolm",
    name: "Club Villa Malcolm",
    kind: "Club social · Tango",
    address: "Av. Córdoba 5064",
    mapsQuery: q("Av. Córdoba 5064"),
    position: { lat: -34.591182, lng: -58.434912 },
    access: "venue",
    summary:
      "Club social y deportivo de barrio que, según el mapa oficial, nació en 1928 para que los muchachos de la zona pudieran jugar al fútbol. Hoy se dan clases que van del fútbol al taekwondo, pero lo que atrae a los visitantes es el tango: el sitio oficial de turismo menciona clases y milongas, y su guía de Villa Crespo lo recuerda como antigua guarida de Osvaldo Pugliese.",
    lookFor: [
      "La entrada del club sobre Av. Córdoba, punto de partida de la ruta cultural.",
      "Si querés volver para una milonga, consultá la programación en los canales del club.",
    ],
    tip: "A dos cuadras está la Pizzería Angelín (Av. Córdoba 5270). El mapa oficial dice que nació en 1938 y que es la creadora de la “pizza canchera”.",
    sources: ["official-map", "tango-milonga", "up-and-coming"],
    themes: ["cultural", "deportes"],
  },
  {
    id: "patio-malcolm",
    name: "Patio Malcolm",
    kind: "Espacio público · Murales",
    address: "Gurruchaga 1040",
    mapsQuery: q("Gurruchaga 1040"),
    position: { lat: -34.593101, lng: -58.435352 },
    access: "outdoor",
    summary:
      "Un punto de encuentro de los vecinos con canil, sector de calistenia y juegos infantiles con temática de lectura, acompañados de pequeñas bibliotecas. Dos grandes murales lo convierten en parada del circuito oficial.",
    lookFor: [
      "“Flores para Martina”, ideado por Pinta Argentina en homenaje a Martina Miranda, con la Madre Teresa, Frida Kahlo, flores enormes y dos elefantes.",
      "“La Flor de Villa Crespo”, del muralista Martín Ron, homenaje a la compositora de tango Paquita Bernardo, vecina del barrio y, según la Ciudad, primera mujer bandoneonista de la Argentina. Se hizo a partir de fotos aportadas por los vecinos.",
    ],
    sources: ["official-map", "san-bernardo"],
    themes: ["cultural"],
  },
  {
    id: "convento-santa-clara",
    name: "Convento San José y Parroquia Santa Clara de Asís",
    kind: "Exconvento",
    address: "Gurruchaga 1060",
    mapsQuery: q("Gurruchaga 1060"),
    position: { lat: -34.593291, lng: -58.435662 },
    access: "venue",
    summary:
      "Al lado del patio, este convento de estilo neoclásico se construyó en 1945. El mapa oficial cuenta que dejó de funcionar como convento ante la disminución de vocaciones religiosas y que fue remodelado para albergar locales comerciales, oficinas y un hotel boutique.",
    lookFor: [
      "La fachada neoclásica junto al Patio Malcolm.",
      "Los comercios que hoy ocupan el ex convento: cada uno tiene sus propios horarios.",
    ],
    sources: ["official-map"],
    themes: ["cultural"],
  },
  {
    id: "mural-hyuro-jaz",
    name: "Mural de Hyuro y Jaz",
    kind: "Arte urbano",
    address: "Thames 909",
    mapsQuery: q("Thames 909"),
    position: { lat: -34.592611, lng: -58.438421 },
    access: "outdoor",
    summary:
      "Sobre Thames al 900 está uno de los murales que la artista argentina Hyuro pintó durante una breve visita a Buenos Aires. El mapa oficial describe su universo como sutil, femenino y contundente: ropa, situaciones y objetos que recuerdan épocas en que a las mujeres solo se las veía como amas de casa.",
    lookFor: [
      "La pared sobre Thames al 900.",
      "Acá la ruta toma Thames, que según el mapa oficial la guía Time Out eligió como una de las 10 calles más cool del mundo.",
    ],
    sources: ["official-map"],
    themes: ["cultural"],
  },
  {
    id: "mural-ever",
    name: "Mural de Ever",
    kind: "Arte urbano",
    address: "Thames 839",
    mapsQuery: q("Thames 839"),
    position: { lat: -34.593136, lng: -58.439225 },
    access: "outdoor",
    summary:
      "Ever (Ever Siempre) empezó como grafitero en los años 90. Según el mapa oficial, para él el grafiti es un punto de conexión entre la gente. Su obra va de la religión a la política, usa el cuerpo humano como vehículo y se destaca por sus colores vibrantes.",
    lookFor: [
      "Colores intensos y formas figurativas sobre Thames al 800.",
      "Más obra de Ever cerca: el mapa oficial lista “Gatos y Comunismo” en Serrano 982 y otros dos murales sobre Castillo al 900.",
    ],
    tip: "Desvío de compras: el circuito de outlets del mapa oficial recorre Aguirre desde Thames hasta Malabia, Gurruchaga del 700 al 1000 y Loyola desde Serrano hasta Malabia.",
    sources: ["official-map"],
    themes: ["cultural"],
  },
  {
    id: "cafe-san-bernardo",
    name: "Café San Bernardo",
    kind: "Bar Notable",
    address: "Av. Corrientes 5436",
    mapsQuery: q("Av. Corrientes 5436"),
    position: { lat: -34.597868, lng: -58.441202 },
    access: "venue",
    summary:
      "Inaugurado en 1912 y reconocido por la Ciudad como uno de sus Bares Notables, el “Sanber” es el clásico del barrio. El sitio oficial de turismo destaca la sala de billares más importante del barrio y a parroquianos como Celedonio Flores, Leopoldo Marechal y el actor Osvaldo Miranda; ahí tocaba Paquita Bernardo junto a Osvaldo Pugliese.",
    lookFor: [
      "Un partido de pool, ping pong o dominó, que el mapa oficial sugiere para vivirlo como un habitué. El listado de la Ciudad menciona además torneos de metegol, ping pong y pool.",
      "El mobiliario y la decoración antigua que, según el mapa oficial, lo volvieron locación de “Roma” y “La señal”.",
      "Según el mapa oficial, acá se presentó una nueva camiseta de Atlanta con hinchas famosos del club.",
    ],
    tip: "A unas cuadras está la Parroquia San Bernardo Abad (Gurruchaga 165). El mapa oficial cuenta que la iglesia, inaugurada en 1896, hizo que toda la zona se llamara “San Bernardo”.",
    sources: ["san-bernardo", "official-map", "up-and-coming"],
    themes: ["cultural", "deportes"],
  },
  {
    id: "monumento-pugliese",
    name: "Monumento a Osvaldo Pugliese",
    kind: "Monumento · Tango",
    address: "Av. Corrientes y Av. Raúl Scalabrini Ortiz",
    addressNote:
      "En el cruce con Luis María Drago. El pin del mapa oficial indica Luis María Drago 438.",
    mapsQuery: q("Av. Corrientes y Av. Raúl Scalabrini Ortiz"),
    position: { lat: -34.600028, lng: -58.43857 },
    access: "outdoor",
    summary:
      "La obra de la escultora Paula Franzi muestra a Pugliese al piano junto a músicos históricos de su orquesta. Se inauguró el 2 de diciembre de 2005, en el centenario de su nacimiento, a metros de donde vivió el pianista, director y compositor. El mapa oficial dice que evoca un concierto al aire libre que dio su orquesta en ese lugar en los años 30.",
    lookFor: [
      "Pugliese sentado al piano, rodeado de sus músicos.",
      "La leyenda del “antimufa”: según el mapa oficial, para espantar la mala suerte se repite tres veces su apellido, “Pugliese, Pugliese, Pugliese”.",
    ],
    tip: "Desvío de cuero: el mapa oficial recomienda los locales de ropa de cuero y marroquinería de la calle Murillo, entre Acevedo y Av. Scalabrini Ortiz, a unos 300 m.",
    sources: ["official-map", "diario-cuyo-pugliese", "up-and-coming"],
    themes: ["cultural"],
  },
  {
    id: "farmacia-del-aguila",
    name: "Antigua Farmacia del Águila",
    kind: "Farmacia histórica",
    address: "Av. Corrientes 5000",
    addressNote: "Esquina Julián Álvarez.",
    mapsQuery: q("Av. Corrientes 5000"),
    position: { lat: -34.600849, lng: -58.436268 },
    access: "venue",
    summary:
      "Una de las farmacias más antiguas de Buenos Aires. La Nación cuenta que, según sus libros históricos, data del 14 de junio de 1895, que todo su mobiliario es de 1914 y que la esquina antes se numeraba Triunvirato 300. Leopoldo Torre Nilsson la eligió en 1973 para filmar “Los siete locos”, basada en la novela de Roberto Arlt.",
    lookFor: [
      "Mobiliario de principios del siglo XX, carteles antiguos y frascos en las vitrinas.",
      "Es una farmacia en funcionamiento: respetá a los clientes y pedí permiso antes de sacar fotos adentro.",
    ],
    sources: ["la-nacion-farmacias", "official-map"],
    themes: ["cultural"],
  },
  {
    id: "mural-atlanta-popular",
    name: "Mural Atlanta Popular",
    kind: "Mural de hinchas · Atlanta",
    address: "Julián Álvarez 415",
    mapsQuery: q("Julián Álvarez 415"),
    position: { lat: -34.600533, lng: -58.43585 },
    access: "outdoor",
    summary:
      "La página oficial del barrio destaca que muchas paredes de Villa Crespo están pintadas de amarillo y azul por el Club Atlético Atlanta. Este mural es de la Agrupación Atlanta Popular, que lleva los colores del club a las paredes del barrio. El mapa oficial fecha la fundación del club el 12 de octubre de 1904.",
    lookFor: [
      "El amarillo y azul de Atlanta, y más paredes pintadas en las cuadras de alrededor.",
      "La estación Malabia – Osvaldo Pugliese de la Línea B está cerca, sobre Av. Corrientes.",
    ],
    sources: ["official-map", "official-page", "wiki-malabia"],
    themes: ["cultural", "deportes"],
  },

  /* ---------------- Teatro ---------------- */
  {
    id: "patio-de-actores",
    name: "Patio de Actores",
    kind: "Teatro independiente",
    address: "Lerma 568",
    mapsQuery: q("Lerma 568"),
    position: { lat: -34.593556, lng: -58.432736 },
    access: "venue",
    summary:
      "Sala de teatro independiente que el mapa y la audioguía oficiales de Villa Crespo (Barrios Creativos) incluyen entre los teatros y cines del barrio. Alternativa Teatral la lista en esta dirección con cartelera vigente.",
    lookFor: [
      "La fachada sobre Lerma, punto de partida de la ruta teatral.",
      "No se indican horarios ni acceso: consultá la cartelera antes de ir.",
    ],
    programUrl: "https://www.alternativateatral.com/espacio94-patio-de-actores",
    sources: ["barrios-creativos", "alt-patio"],
    themes: ["teatro"],
  },
  {
    id: "excentrico-de-la-18",
    name: "El Excéntrico de la 18º",
    kind: "Teatro y escuela",
    address: "Lerma 420",
    mapsQuery: q("Lerma 420"),
    position: { lat: -34.594846, lng: -58.431546 },
    access: "venue",
    summary:
      "Según Alternativa Teatral, Cristina Banegas dirige El Excéntrico desde su fundación en 1986, con una destacada labor docente en talleres y seminarios de actuación. La guía oficial de turismo lo menciona entre las salas de Villa Crespo, uno de los barrios donde se concentra el teatro alternativo de la Ciudad.",
    lookFor: [
      "La sala sobre Lerma al 400.",
      "No se indican horarios ni acceso: consultá la cartelera antes de ir.",
    ],
    programUrl:
      "https://www.alternativateatral.com/espacio43-el-excentrico-de-la-18",
    sources: ["alt-excentrico", "independent-theatre", "barrios-creativos"],
    themes: ["teatro"],
  },
  {
    id: "el-jufre",
    name: "El Jufré Teatro Bar",
    kind: "Teatro bar",
    address: "Jufré 444",
    mapsQuery: q("Jufré 444"),
    position: { lat: -34.595335, lng: -58.432785 },
    access: "venue",
    summary:
      "Teatro bar que el mapa oficial de Barrios Creativos lista entre los espacios culturales de Villa Crespo. Alternativa Teatral lo registra en esta dirección con funciones programadas.",
    lookFor: [
      "El frente sobre Jufré, a la vuelta de Lerma.",
      "No se indican horarios ni acceso: consultá la cartelera antes de ir.",
    ],
    programUrl:
      "https://www.alternativateatral.com/espacio5886-el-jufre-teatro-bar",
    sources: ["barrios-creativos", "alt-jufre"],
    themes: ["teatro"],
  },
  {
    id: "velazco",
    name: "Velazco Disquería & Bar",
    kind: "Disquería y bar",
    address: "Juan Ramírez de Velasco 492",
    mapsQuery: q("Juan Ramírez de Velasco 492"),
    position: { lat: -34.598802, lng: -58.43646 },
    access: "venue",
    summary:
      "La audioguía oficial lo presenta como un punto de encuentro del barrio que reúne un bar y bateas con discos de vinilo. El mapa oficial suma su espíritu retro y rockero, el vermut y la cerveza artesanal.",
    lookFor: [
      "Las bateas de vinilos: una pausa musical antes de la cuadra de los teatros.",
      "Consultá días y horarios en sus canales.",
    ],
    sources: ["barrios-creativos", "official-map"],
    themes: ["teatro"],
  },
  {
    id: "nun-teatro-bar",
    name: "Nün Teatro Bar",
    kind: "Teatro bar",
    address: "Juan Ramírez de Velasco 419",
    mapsQuery: q("Juan Ramírez de Velasco 419"),
    position: { lat: -34.598932, lng: -58.43605 },
    access: "venue",
    summary:
      "El mapa oficial lo describe como un espacio para creadores, pensado para experimentar con las artes escénicas, la música, el cine y el arte: tiene sala de teatro, talleres, seminarios y cursos, y un bar para escuchar música. La guía oficial de turismo lo cita entre las salas independientes del barrio.",
    lookFor: [
      "En 2019, la audioguía oficial llamó a este tramo de Velasco “la cuadra del drama”, por sus salas de teatro.",
      "No se indican horarios ni acceso: consultá la cartelera antes de ir.",
    ],
    programUrl: "https://www.alternativateatral.com/espacio5131-nn-teatro-bar",
    sources: [
      "official-map",
      "independent-theatre",
      "barrios-creativos",
      "alt-nun",
    ],
    themes: ["teatro"],
  },
  {
    id: "club-v",
    name: "Club V",
    kind: "Bar y escenario",
    address: "Av. Corrientes 5008",
    mapsQuery: q("Av. Corrientes 5008"),
    position: { lat: -34.600732, lng: -58.436441 },
    access: "venue",
    summary:
      "Según el mapa oficial, Club V es un espacio dedicado a la música que desde 2010 busca ser un lugar de expresión para la movida under de Buenos Aires. La audioguía de Barrios Creativos lo incluye entre los teatros y cines del barrio.",
    lookFor: [
      "El mural del artista Mariani en homenaje a “La guerra de las galaxias”, con Anakin Skywalker / Darth Vader.",
      "Consultá la programación en sus canales.",
    ],
    sources: ["official-map", "barrios-creativos"],
    themes: ["teatro"],
  },
  {
    id: "casa-brandon",
    name: "Casa Brandon",
    kind: "Centro cultural",
    address: "Luis María Drago 236",
    mapsQuery: q("Luis María Drago 236"),
    position: { lat: -34.602012, lng: -58.437022 },
    access: "venue",
    summary:
      "Según el mapa oficial, es una usina de muestras y espectáculos en torno a lo queer: no un centro cultural tradicional, sino una casa organizada alrededor de un living, donde ver películas o escuchar música en vivo. La audioguía oficial la presenta como sede de la asociación civil Brandon por la Igualdad de Derechos y Oportunidades.",
    lookFor: [
      "El frente pintado de rosa, blanco y amarillo y el cartel circular que, según el mapa oficial, la identifican.",
      "Desde 2018 organiza en diciembre el Festival Internacional de Arte Queer (FAQ), según el mapa oficial.",
    ],
    sources: ["official-map", "barrios-creativos"],
    themes: ["teatro", "cultural"],
  },

  /* ---------------- Deportes ---------------- */
  {
    id: "peluqueria-julio",
    name: "Peluquería de Julio Pan",
    kind: "Peluquería futbolera",
    address: "Julián Álvarez 313",
    mapsQuery: q("Julián Álvarez 313"),
    position: { lat: -34.601283, lng: -58.436901 },
    access: "venue",
    summary:
      "El mapa oficial la describe como una peluquería que parece un museo futbolero, donde podés cortarte el pelo mientras escuchás anécdotas del barrio o mirás un partido. Don Julio soñaba con jugar en Primera y hoy les corta el pelo a futbolistas.",
    lookFor: [
      "La decoración futbolera, desde la vereda.",
      "Según el mapa oficial, se hizo conocida por clientes como Walter Samuel y Leandro Gracián, y por haber sido cábala del plantel de Estudiantes de La Plata dirigido por Carlos Bilardo en 2004.",
      "Es un comercio en funcionamiento: pedí permiso antes de sacar fotos adentro.",
    ],
    sources: ["official-map"],
    themes: ["deportes"],
  },
  {
    id: "sede-atlanta",
    name: "Sede Social “Ezequiel Kristal” del Club Atlético Atlanta",
    kind: "Sede social y deportiva",
    address: "Humboldt 540",
    addressNote:
      "Es la sede social, no el estadio: el Estadio León Kolbowski está en Humboldt 374.",
    mapsQuery: q("Humboldt 540"),
    position: { lat: -34.593867, lng: -58.446665 },
    access: "venue",
    summary:
      "El sitio oficial del club ubica su Sede Social “Ezequiel Kristal” en Humboldt 540. Según el club, Atlanta recuperó este predio de unos 18.000 m² el 28 de diciembre de 2006, después de que estuviera cerrado desde 1991, y en 2014 lo bautizó en homenaje a Ezequiel Kristal, el dirigente que encabezó la Comisión de Apoyo en los años 90. La audioguía oficial de la Ciudad también ubica al club en esta dirección.",
    lookFor: [
      "El amarillo y azul del club en las paredes de la cuadra.",
      "Según el club, ahí se practican más de 20 actividades deportivas.",
      "No se da por hecho el acceso: para actividades o visitas, consultá los canales oficiales del club.",
    ],
    sources: ["atlanta-sede", "barrios-creativos", "official-map"],
    themes: ["deportes"],
  },
  {
    id: "estadio-kolbowski",
    name: "Estadio León Kolbowski",
    kind: "Estadio de fútbol",
    address: "Humboldt 374",
    addressNote:
      "Según el club, a metros de Av. Corrientes, entre Padilla, Murillo y Av. Dorrego. Es el estadio, no la sede social (Humboldt 540).",
    mapsQuery: q("Humboldt 374"),
    position: { lat: -34.594267, lng: -58.448603 },
    access: "venue",
    summary:
      "La cancha de Atlanta. El club informa que hoy está habilitada para 18.000 personas. Lleva el nombre de León Kolbowski, presidente del club entre 1959 y 1969, y reabrió en 2009 tras reemplazar las viejas tribunas de madera por hormigón. El mapa oficial recuerda que, entre 1924 y 1944, las canchas de Atlanta y Chacarita estaban casi pegadas sobre Humboldt: de ahí nace “el clásico de Villa Crespo”.",
    lookFor: [
      "Los accesos sobre Humboldt: el club indica cinco sobre esta calle y uno sobre Fitz Roy.",
      "No se da por hecho el acceso al interior: para partidos o visitas, consultá los canales oficiales del club.",
    ],
    tip: "Para volver: el club indica la estación Dorrego de la Línea B como acceso en subte.",
    sources: ["atlanta-estadio", "wiki-kolbowski", "official-map"],
    themes: ["deportes"],
  },

  /* ---------------- Más lugares (para armar rutas propias) ---------------- */
  {
    id: "club-fulgor",
    name: "Club Fulgor de Villa Crespo",
    kind: "Club de barrio · Tango",
    address: "Loyola 828",
    mapsQuery: q("Loyola 828"),
    position: { lat: -34.593396, lng: -58.438066 },
    access: "venue",
    summary:
      "La guía oficial de turismo en inglés lo nombra junto a Villa Malcolm como antiguas guaridas de Osvaldo Pugliese. La audioguía de Barrios Creativos lo lista entre los centros culturales y comunitarios del barrio.",
    lookFor: [
      "El club de barrio sobre Loyola, a pasos de Thames.",
      "Consultá actividades y milongas en los canales del club.",
    ],
    sources: ["up-and-coming", "barrios-creativos"],
    themes: ["cultural"],
  },
  {
    id: "parroquia-san-bernardo",
    name: "Parroquia San Bernardo Abad",
    kind: "Iglesia histórica",
    address: "Gurruchaga 165",
    mapsQuery: q("Gurruchaga 165"),
    position: { lat: -34.600231, lng: -58.445224 },
    access: "venue",
    summary:
      "Según el mapa oficial, a esta iglesia se debe que a fines del siglo XIX la zona se llamara “San Bernardo”. Salvador Benedit, gerente de la Fábrica Nacional de Calzado, encargó los planos en 1892, y se inauguró en 1896 sin torre ni revoques exteriores.",
    lookFor: [
      "El frontispicio: durante años la llamaron “la del Cristo de las Manos Rotas”, porque las manos de la imagen se deterioraron hasta desaparecer. Hoy la imagen es la del Sagrado Corazón.",
    ],
    sources: ["official-map", "barrios-creativos"],
    themes: ["cultural"],
  },
  {
    id: "mural-gatos-comunismo",
    name: "Mural “Gatos y Comunismo”",
    kind: "Arte urbano",
    address: "Serrano 982",
    mapsQuery: q("Serrano 982"),
    position: { lat: -34.592897, lng: -58.437022 },
    access: "outdoor",
    summary:
      "Obra de Ever Siempre que muestra a Karl Marx con nueve gatitos. Según el mapa oficial, el artista se inspiró en los videos de gatos que circulan en internet y en estudios que dicen que verlos mejora el ánimo.",
    lookFor: ["Marx rodeado de gatos, sobre Serrano al 900."],
    sources: ["official-map"],
    themes: ["cultural"],
  },
  {
    id: "aristipo-libros",
    name: "Aristipo Libros",
    kind: "Librería de usados",
    address: "Av. Raúl Scalabrini Ortiz 605",
    mapsQuery: q("Av. Raúl Scalabrini Ortiz 605"),
    position: { lat: -34.597791, lng: -58.435295 },
    access: "venue",
    summary:
      "Según el mapa oficial, una librería de compra y venta de libros usados especializada en literatura, filosofía, ensayo, historia y política, con muchos títulos descatalogados y difíciles de encontrar.",
    lookFor: ["Las mesas de usados. Consultá horarios en sus canales."],
    sources: ["official-map"],
    themes: ["cultural"],
  },
];

export const presetRoutes: PresetRoute[] = [
  {
    id: "cultural",
    name: "Ruta cultural",
    label: "Cultural",
    tagline: "Tango, café notable, murales y patrimonio",
    description:
      "El recorrido clásico: un club de tango, murales sobre Thames, un Bar Notable de 1912, el monumento a Pugliese, una farmacia de 1895 y los colores de Atlanta.",
    placeIds: [
      "villa-malcolm",
      "patio-malcolm",
      "convento-santa-clara",
      "mural-hyuro-jaz",
      "mural-ever",
      "cafe-san-bernardo",
      "monumento-pugliese",
      "farmacia-del-aguila",
      "mural-atlanta-popular",
    ],
    transit:
      "Termina cerca de la estación Malabia – Osvaldo Pugliese de la Línea B, sobre Av. Corrientes.",
    transitSources: ["wiki-malabia"],
  },
  {
    id: "teatro",
    name: "Ruta teatral",
    label: "Teatral",
    tagline: "Salas independientes, teatros bar y escena under",
    description:
      "De Lerma a la cuadra de Velasco que la audioguía oficial de 2019 llamó “la cuadra del drama”: salas independientes, teatros bar, vinilos y escenarios de la movida under.",
    placeIds: [
      "patio-de-actores",
      "excentrico-de-la-18",
      "el-jufre",
      "velazco",
      "nun-teatro-bar",
      "club-v",
      "casa-brandon",
    ],
    transit:
      "Termina a pocas cuadras de la estación Malabia – Osvaldo Pugliese de la Línea B, sobre Av. Corrientes.",
    transitSources: ["wiki-malabia"],
  },
  {
    id: "deportes",
    name: "Ruta deportiva",
    label: "Deportiva",
    tagline: "Atlanta, el Sanber y la cancha de Humboldt",
    description:
      "Para hinchas y curiosos: el amarillo y azul de Atlanta en las paredes, una peluquería futbolera, el Sanber, la sede del club y su estadio sobre Humboldt.",
    placeIds: [
      "mural-atlanta-popular",
      "peluqueria-julio",
      "cafe-san-bernardo",
      "sede-atlanta",
      "estadio-kolbowski",
    ],
    transit:
      "Termina junto al estadio. El club indica la estación Dorrego de la Línea B como acceso en subte.",
    transitSources: ["atlanta-estadio"],
  },
];

/** Calles del mapa esquemático, trazadas por pines oficiales u OSM de cada calle. */
export const streets: StreetLine[] = [
  {
    name: "Av. Córdoba",
    a: { lat: -34.591182, lng: -58.434912 }, // Av. Córdoba 5064
    b: { lat: -34.589887, lng: -58.436961 }, // Av. Córdoba 5270
    major: true,
  },
  {
    name: "Av. Corrientes",
    a: { lat: -34.597868, lng: -58.441202 }, // Av. Corrientes 5436
    b: { lat: -34.600849, lng: -58.436268 }, // Av. Corrientes 5000
    major: true,
  },
  {
    name: "Av. Scalabrini Ortiz",
    a: { lat: -34.597791, lng: -58.435295 }, // Scalabrini Ortiz 605
    b: { lat: -34.600028, lng: -58.43857 }, // Monumento a Pugliese
    major: true,
  },
  {
    name: "Gurruchaga",
    a: { lat: -34.593101, lng: -58.435352 }, // Gurruchaga 1040
    b: { lat: -34.600231, lng: -58.445224 }, // Gurruchaga 165
    major: false,
  },
  {
    name: "Serrano",
    a: { lat: -34.592064, lng: -58.435611 }, // Serrano 1106
    b: { lat: -34.59668, lng: -58.442858 }, // Serrano 477
    major: false,
  },
  {
    name: "Thames",
    a: { lat: -34.591475, lng: -58.43612 }, // Thames 1101
    b: { lat: -34.593814, lng: -58.440272 }, // Thames 747
    major: false,
  },
  {
    name: "Aguirre",
    a: { lat: -34.5937831, lng: -58.4393079 }, // Aguirre 949
    b: { lat: -34.597974, lng: -58.435209 }, // Aguirre 465
    major: false,
  },
  {
    name: "Julián Álvarez",
    a: { lat: -34.600533, lng: -58.43585 }, // Julián Álvarez 415
    b: { lat: -34.601283, lng: -58.436901 }, // Julián Álvarez 313
    major: false,
  },
  {
    name: "J. R. de Velasco",
    a: { lat: -34.596594, lng: -58.43836 }, // Juan Ramírez de Velasco 701
    b: { lat: -34.599217, lng: -58.435743 }, // Juan Ramírez de Velasco 399
    major: false,
  },
  {
    name: "Lerma",
    a: { lat: -34.593556, lng: -58.432736 }, // Lerma 568
    b: { lat: -34.594846, lng: -58.431546 }, // Lerma 420
    major: false,
  },
  {
    name: "Humboldt",
    a: { lat: -34.593867, lng: -58.446665 }, // Humboldt 540
    b: { lat: -34.594267, lng: -58.448603 }, // Humboldt 374
    major: false,
  },
  {
    name: "Padilla",
    a: { lat: -34.6029778, lng: -58.4397834 }, // Julián Álvarez y Padilla
    b: { lat: -34.5997702, lng: -58.4427934 }, // Padilla y Acevedo
    major: false,
  },
];

export const placesById: ReadonlyMap<string, Place> = new Map(
  places.map((p) => [p.id, p]),
);

export function getPlace(id: string): Place | undefined {
  return placesById.get(id);
}

export function getPresetRoute(id: string): PresetRoute | undefined {
  return presetRoutes.find((r) => r.id === id);
}

export function routePlaces(placeIds: readonly string[]): Place[] {
  return placeIds
    .map((id) => placesById.get(id))
    .filter((p): p is Place => p !== undefined);
}

export function getSource(id: SourceId): Source {
  const source = sources.find((s) => s.id === id);
  if (!source) throw new Error(`Fuente desconocida: ${id}`);
  return source;
}

export function sourceNumber(id: SourceId): number {
  return sources.findIndex((s) => s.id === id) + 1;
}

export const themeLabels: Record<ThemeId, string> = {
  cultural: "Cultural",
  teatro: "Teatro",
  deportes: "Deportes",
};
