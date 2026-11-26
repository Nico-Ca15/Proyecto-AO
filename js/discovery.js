// Cada receta es resultado | primer ingrediente | segundo ingrediente.
// Las recetas se ordenan en cadenas alcanzables desde los cuatro elementos básicos.
const DATA = `
Lluvia|Agua|Aire
Vapor|Agua|Fuego
Barro|Agua|Tierra
Lava|Tierra|Fuego
Polvo|Tierra|Aire
Energía|Aire|Fuego
Charco|Agua|Agua
Nube|Vapor|Aire
Piedra|Lava|Aire
Arena|Piedra|Aire
Mar|Charco|Agua
Tormenta|Nube|Energía
Arcoíris|Lluvia|Luz
Luz|Fuego|Energía
Cristal|Arena|Fuego
Metal|Piedra|Fuego
Ladrillo|Barro|Fuego
Montaña|Piedra|Tierra
Isla|Tierra|Mar
Volcán|Montaña|Lava
Río|Montaña|Agua
Lago|Agua|Río
Pantano|Barro|Charco
Vida|Pantano|Energía
Planta|Vida|Tierra
Alga|Vida|Agua
Musgo|Planta|Piedra
Árbol|Planta|Tiempo
Tiempo|Arena|Cristal
Bosque|Árbol|Árbol
Madera|Árbol|Metal
Carbón|Madera|Fuego
Ceniza|Planta|Fuego
Humo|Carbón|Aire
Suelo fértil|Tierra|Hierba
Flor|Planta|Luz
Semilla|Flor|Tiempo
Hierba|Planta|Tierra
Fruta|Árbol|Flor
Manzana|Árbol|Fruta
Trigo|Hierba|Tiempo
Harina|Trigo|Piedra
Masa|Harina|Agua
Pan|Masa|Fuego
Levadura|Vida|Masa
Pastel|Masa|Fruta
Azúcar|Fruta|Fuego
Mermelada|Fruta|Azúcar
Jugo|Fruta|Agua
Animal|Vida|Planta
Pez|Animal|Agua
Ave|Animal|Aire
Rana|Animal|Pantano
Lagarto|Animal|Piedra
Mariposa|Animal|Flor
Abeja|Insecto|Flor
Miel|Abeja|Flor
Oveja|Animal|Hierba
Lana|Oveja|Herramienta
Vaca|Animal|Trigo
Leche|Vaca|Agua
Queso|Leche|Tiempo
Caballo|Animal|Pradera
Pradera|Hierba|Hierba
Dragón|Lagarto|Fuego
Fénix|Ave|Fuego
Huevo|Ave|Vida
Persona|Homínido|Lenguaje
Herramienta|Persona|Piedra
Rueda|Herramienta|Madera
Carro|Rueda|Madera
Casa|Ladrillo|Persona
Pueblo|Casa|Casa
Ciudad|Pueblo|Pueblo
Camino|Piedra|Herramienta
Puente|Río|Madera
Barco|Madera|Agua
Vela|Tela|Viento
Viento|Aire|Aire
Tela|Lana|Herramienta
Velero|Barco|Vela
Mapa|Papel|Tierra
Papel|Madera|Presión
Presión|Piedra|Piedra
Tinta|Carbón|Agua
Libro|Papel|Tinta
Biblioteca|Libro|Casa
Escuela|Libro|Pueblo
Maestro|Persona|Escuela
Estudiante|Persona|Libro
Ciencia|Estudiante|Libro
Laboratorio|Casa|Ciencia
Medicina|Ciencia|Planta
Doctor|Persona|Medicina
Hospital|Doctor|Casa
Electricidad|Metal|Energía
Bombilla|Cristal|Electricidad
Máquina|Metal|Electricidad
Robot|Máquina|Persona
Computadora|Máquina|Ciencia
Internet|Computadora|Computadora
Teléfono|Computadora|Electricidad
Música|Aire|Persona
Instrumento|Madera|Música
Guitarra|Instrumento|Cuerda
Cuerda|Tela|Herramienta
Fiesta|Música|Pueblo
Castillo|Casa|Piedra
Rey|Persona|Castillo
Caballero|Persona|Espada
Espada|Metal|Herramienta
Escudo|Metal|Madera
Corona|Metal|Rey
Tesoro|Corona|Piedra
Pirata|Persona|Barco
Isla del tesoro|Isla|Tesoro
Astronauta|Persona|Espacio
Espacio|Cielo|Estrella
Cielo|Aire|Nube
Estrella|Cielo|Fuego
Sol|Estrella|Luz
Luna|Piedra|Cielo
Noche|Cielo|Luna
Telescopio|Cristal|Ciencia
Cohete|Máquina|Espacio
Planeta|Piedra|Espacio
Satélite|Máquina|Planeta
Alienígena|Vida|Espacio
Robot espacial|Robot|Espacio
Ciudad espacial|Ciudad|Espacio
Faro|Casa|Luz
Navegante|Persona|Mapa
Brújula|Metal|Mapa
Explorador|Persona|Brújula
Volcán|Montaña|Fuego
Piedra|Lava|Agua
Lluvia|Nube|Agua
Planta|Semilla|Agua
Bosque|Árbol|Tierra
Papel|Madera|Vapor
Libro|Papel|Historia
Barco|Madera|Mar
Fuego|Lava|Energía
Vidrio|Arena|Energía
Botella|Vidrio|Herramienta
Poción|Botella|Planta
Mago|Persona|Poción
Magia|Mago|Energía
Unicornio|Caballo|Magia
Sirena|Persona|Océano
Sirena|Pez|Magia
Arcoíris|Lluvia|Sol
Nieve|Nube|Frío
Frío|Aire|Tiempo
Hielo|Agua|Frío
Muñeco de nieve|Nieve|Persona
Pingüino|Ave|Hielo
Oasis|Agua|Desierto
Desierto|Arena|Arena
Pirámide|Desierto|Piedra
Momia|Persona|Pirámide
Fósil|Animal|Tiempo
Dinosaurio|Fósil|Vida
Tortuga|Reptil|Caparazón
Araña|Invertebrado|Tela
Telaraña|Araña|Hilo
Hilo|Lana|Tiempo
Pizza|Masa|Queso
Sándwich|Pan|Queso
Cocinero|Persona|Comida
Comida|Pan|Fruta
Restaurante|Cocinero|Casa
Jardín|Flor|Casa
Parque|Jardín|Ciudad
Aeropuerto|Ciudad|Avión
Avión|Máquina|Aire
Tren|Máquina|Rueda
Estación|Tren|Ciudad
Reloj|Tiempo|Metal
Calendario|Papel|Tiempo
Fotografía|Luz|Papel
Cámara|Máquina|Luz
Película|Cámara|Historia
Historia|Persona|Tiempo
Cine|Película|Casa
Juego|Persona|Diversión
Diversión|Persona|Música
Videojuego|Juego|Computadora
Programador|Persona|Computadora
Saturno|Planeta|Anillo
Anillo|Metal|Reina
Cometa|Hielo|Espacio
Meteorito|Cometa|Piedra
Crater|Meteorito|Tierra
Selva|Bosque|Lluvia
Mono|Animal|Selva
León|Animal|Desierto
Reina|Persona|Corona
Palacio|Castillo|Reina
Reino|Castillo|Pueblo
Fantasma|Persona|Noche
Casa encantada|Casa|Fantasma
Bruja|Persona|Magia
Caldero|Metal|Fuego
Poción|Caldero|Planta
Escoba|Madera|Hierba
Bruja voladora|Bruja|Escoba
Materia orgánica|Agua|Carbono
Carbono|Carbón|Presión
Molécula|Materia orgánica|Energía
Célula|Molécula|Agua
Microorganismo|Célula|Tiempo
Organismo multicelular|Célula|Célula
Invertebrado|Organismo multicelular|Mar
Vertebrado|Animal|Esqueleto
Esqueleto|Animal|Calcio
Calcio|Piedra|Agua
Pez primitivo|Vertebrado|Mar
Anfibio|Pez primitivo|Tierra
Reptil|Anfibio|Tiempo
Mamífero|Animal|Leche
Primate|Mamífero|Bosque
Homínido|Primate|Pradera
Lenguaje|Primate|Cooperación
Cooperación|Primate|Primate
Hominino|Homínido|Tiempo
Homo sapiens|Hominino|Lenguaje
Caparazón|Calcio|Tiempo
Insecto|Invertebrado|Tierra
Libélula|Insecto|Pantano
Hormiga|Insecto|Tierra
Hormiguero|Hormiga|Tierra
Escarabajo|Insecto|Bosque
Oruga|Insecto|Hoja
Hoja|Planta|Aire
Polinización|Abeja|Planta
Pulpo|Invertebrado|Océano
Coral|Invertebrado|Piedra
Arrecife|Coral|Mar
Océano|Mar|Mar
Ballena|Mamífero|Océano
Delfín|Mamífero|Mar
Murciélago|Mamífero|Aire
Lobo|Mamífero|Noche
Perro|Lobo|Persona
Gato|Mamífero|Casa
Zorro|Mamífero|Pradera
Oso|Mamífero|Montaña
Elefante|Mamífero|Sabana
Sabana|Pradera|Calor
Calor|Fuego|Sol
Panda|Oso|Bambú
Bambú|Planta|Selva
Koala|Mamífero|Eucalipto
Eucalipto|Árbol|Tiempo
Canguro|Mamífero|Desierto
Cocodrilo|Reptil|Río
Serpiente|Reptil|Hierba
Águila|Ave|Montaña
Búho|Ave|Noche
Pato|Ave|Lago
Flamenco|Ave|Pantano
Tiburón|Pez|Océano
Caballito de mar|Pez|Arrecife
Medusa|Invertebrado|Agua
Seta|Hongo|Bosque
Hongo|Microorganismo|Bosque
Levadura natural|Hongo|Azúcar
Fermentación|Levadura|Tiempo
Yogur|Leche|Fermentación
Vinagre|Jugo|Fermentación
Vino|Uva|Fermentación
Uva|Fruta|Vid
Vid|Planta|Fruta
Agricultura|Persona|Semilla
Cultivo|Agricultura|Tierra
Huerto|Cultivo|Casa
Granja|Cultivo|Animal
Agricultor|Persona|Agricultura
Domesticación|Persona|Animal
Pastoreo|Domesticación|Pradera
Pescador|Persona|Pez
Caza|Persona|Lanza
Recolector|Persona|Fruta
Piedra tallada|Piedra|Presión
Lanza|Piedra tallada|Madera
Hacha|Piedra tallada|Herramienta
Refugio|Persona|Madera
Fogata|Madera|Calor
Cocción|Comida|Calor
Olla|Cerámica|Comida
Arcilla|Barro|Presión
Cerámica|Arcilla|Fuego
Vasija|Cerámica|Agua
Alfarero|Persona|Cerámica
Horno|Ladrillo|Calor
Carbón vegetal|Madera|Horno
Mineral|Piedra|Metal
Cobre|Mineral|Calor
Estaño|Mineral|Agua
Bronce|Cobre|Estaño
Hierro|Mineral|Fuego
Acero|Hierro|Carbono
Fundición|Metal|Horno
Herrero|Persona|Fundición
Yunque|Hierro|Piedra
Martillo|Hierro|Madera
Clavo|Hierro|Martillo
Arado|Herramienta|Agricultura
Riego|Agua|Agricultura
Canal|Río|Herramienta
Acueducto|Canal|Ciudad
Molino|Viento|Rueda
Molino de agua|Río|Rueda
Escritura|Lenguaje|Arcilla
Alfabeto|Escritura|Tiempo
Pergamino|Escritura|Cuero
Cuero|Animal|Herramienta
Imprenta|Escritura|Máquina
Periódico|Papel|Imprenta
Moneda|Metal|Comercio
Comercio|Pueblo|Barco
Mercado|Comercio|Ciudad
Puerto|Barco|Ciudad
Frontera|Reino|Mapa
Imperio|Reino|Ciudad
Democracia|Ciudad|Lenguaje
Ley|Escritura|Ciudad
Justicia|Ley|Persona
Arquitectura|Construcción|Ciencia
Construcción|Ladrillo|Herramienta
Ingeniería|Tecnología|Construcción
Motor|Máquina|Combustible
Combustible|Carbón|Energía
Motor de vapor|Vapor|Máquina
Locomotora|Motor de vapor|Rueda
Automóvil|Carro|Motor
Carretera|Camino|Ciudad
Bicicleta|Rueda|Rueda
Generador|Máquina|Energía
Batería|Electricidad|Mineral
Circuito|Electricidad|Cobre
Chip|Circuito|Silicio
Silicio|Arena|Ciencia
Microprocesador|Chip|Ciencia
Pantalla|Cristal|Circuito
Radio|Electricidad|Música
Antena|Metal|Radio
Televisión|Pantalla|Radio
Red|Computadora|Cable
Cable|Cobre|Herramienta
Servidor|Computadora|Red
Satélite artificial|Satélite|Comunicación
Comunicación|Lenguaje|Tecnología
Tecnología|Ciencia|Herramienta
Energía solar|Sol|Electricidad
Panel solar|Energía solar|Silicio
Energía eólica|Viento|Electricidad
Turbina|Viento|Máquina
Microscopio|Cristal|Célula
Vacuna|Medicina|Microorganismo
Antibiótico|Medicina|Hongo
ADN|Célula|Ciencia
Genética|ADN|Ciencia
Evolución|Vida|Tiempo
Fósil humano|Homínido|Piedra
Paleontólogo|Ciencia|Fósil
Arqueólogo|Persona|Historia
Museo|Historia|Casa
Observatorio|Telescopio|Casa
Astronomía|Telescopio|Ciencia
Estación espacial|Satélite|Persona
Traje espacial|Tela|Espacio
Sonda espacial|Robot|Planeta
Rover|Robot|Rueda
Marte|Planeta|Desierto
Base marciana|Casa|Marte
Eclipse|Sol|Luna
Galaxia|Estrella|Estrella
Universo|Galaxia|Espacio
Gravedad|Planeta|Ciencia
Océano profundo|Océano|Presión
Submarino|Barco|Océano profundo
Volcán submarino|Volcán|Océano
Placa tectónica|Tierra|Presión
Terremoto|Placa tectónica|Energía
Glaciar|Hielo|Montaña
Valle|Montaña|Río
Cascada|Río|Pendiente
Pendiente|Montaña|Presión
Delta|Río|Mar
Bosque tropical|Selva|Lluvia
Tundra|Pradera|Frío
Cueva|Montaña|Tiempo
Estalactita|Cueva|Calcio
Mina|Cueva|Mineral
Sal|Mar|Sol
Conserva|Comida|Sal
Sopa|Agua|Comida
Quesería|Queso|Casa
Chocolate|Cacao|Azúcar
Cacao|Fruta|Selva
Café|Semilla|Calor
Té|Hoja|Agua
Helado|Leche|Hielo
Mantequilla|Leche|Presión
Galleta|Masa|Horno
Pasta|Masa|Agua
Salsa|Tomate|Calor
Tomate|Planta|Huerto
Pizza horneada|Pizza|Horno
Astronauta felino|Gato|Traje espacial
Dragón de hielo|Dragón|Hielo
Dragón marino|Dragón|Océano
Hada|Magia|Flor
Elfo|Persona|Bosque
Enano|Persona|Montaña
Grifo|Águila|León
Pegaso|Caballo|Aire
Sirena encantada|Sirena|Poción
Gólem|Piedra|Magia
Gólem de barro|Barro|Magia
Varita|Madera|Magia
Libro mágico|Libro|Magia
Portal|Magia|Espacio
Bosque encantado|Bosque|Magia
Castillo flotante|Castillo|Aire
Espada encantada|Espada|Magia
Escudo mágico|Escudo|Magia
Sombrero de mago|Tela|Mago
Alquimista|Persona|Alquimia
Alquimia|Ciencia|Magia
Piedra filosofal|Alquimia|Piedra
Familiar|Gato|Mago
Calabaza|Semilla|Huerto
Carruaje encantado|Carro|Magia
Sirena robótica|Sirena|Robot
Robot jardinero|Robot|Jardín
Tostadora espacial|Horno|Espacio
Nube de algodón|Nube|Tela
`;

export const STARTERS = ["Agua", "Fuego", "Tierra", "Aire"];
const key = (a, b) => [a, b].sort().join("\0");
export const recipes = DATA.trim().split("\n").map(line => {
  const [result, a, b] = line.split("|");
  return { result, a, b };
});
const lookup = new Map();
for (const recipe of recipes) {
  const pair = key(recipe.a, recipe.b);
  if (lookup.has(pair) && lookup.get(pair) !== recipe.result) throw new Error(`Receta ambigua: ${recipe.a} + ${recipe.b}`);
  lookup.set(pair, recipe.result);
}
export const combine = (a, b) => lookup.get(key(a, b)) || null;

// El coste es una aproximación de dificultad; todas las rutas son alcanzables.
export const depths = Object.fromEntries(STARTERS.map(element => [element, 0]));
let changed = true;
while (changed) {
  changed = false;
  for (const { result, a, b } of recipes) {
    if (depths[a] === undefined || depths[b] === undefined) continue;
    const depth = Math.max(depths[a], depths[b]) + 1;
    if (depths[result] === undefined || depth < depths[result]) {
      depths[result] = depth;
      changed = true;
    }
  }
}
export const objectives = Object.keys(depths).filter(element => depths[element] >= 5);
export const DIFFICULTIES = {
  explorador: { label: "Explorador", description: "Cadenas intermedias", min: 5, max: 7 },
  experto: { label: "Experto", description: "Ramas más largas", min: 8, max: 10 },
  maraton: { label: "Maratón", description: "Desafíos de varias etapas", min: 11, max: Infinity }
};
export function objectivesFor(difficulty = "experto") {
  const range = DIFFICULTIES[difficulty] || DIFFICULTIES.experto;
  return objectives.filter(item => depths[item] >= range.min && depths[item] <= range.max);
}
export function chooseObjective(used = {}, difficulty = "experto", random = Math.random) {
  const candidates = objectivesFor(difficulty);
  const available = candidates.filter(item => !used[item]);
  const pool = available.length ? available : candidates;
  return pool[Math.floor(random() * pool.length)];
}
const themes = [
  ["vida y evolución", "Vida,Célula,Microorganismo,Organismo multicelular,Invertebrado,Vertebrado,Pez primitivo,Anfibio,Reptil,Mamífero,Primate,Homínido,Hominino,Homo sapiens,Persona,ADN,Genética,Evolución,Fósil,Fósil humano"],
  ["animales y ecosistemas", "Pez,Ave,Rana,Lagarto,Mariposa,Abeja,Insecto,Hormiga,Escarabajo,Pulpo,Coral,Arrecife,Ballena,Delfín,Murciélago,Lobo,Perro,Gato,Zorro,Oso,Elefante,Panda,Koala,Canguro,Cocodrilo,Serpiente,Águila,Búho,Pato,Flamenco,Tiburón,Medusa,Dinosaurio,Tortuga,León,Mono,Pingüino,Selva,Bosque,Tundra"],
  ["agricultura y alimentos", "Agricultura,Cultivo,Huerto,Granja,Trigo,Harina,Masa,Pan,Fruta,Manzana,Queso,Leche,Yogur,Vino,Vinagre,Chocolate,Café,Té,Helado,Galleta,Pasta,Salsa,Tomate,Pizza,Pizza horneada,Sopa,Calabaza"],
  ["materiales y civilizaciones", "Arcilla,Cerámica,Ladrillo,Vasija,Cobre,Estaño,Bronce,Hierro,Acero,Fundición,Herrero,Herramienta,Rueda,Casa,Pueblo,Ciudad,Imperio,Reino,Comercio,Escritura,Alfabeto,Imprenta,Papel,Libro,Biblioteca,Arquitectura,Construcción"],
  ["ciencia y tecnología", "Ciencia,Medicina,Vacuna,Genética,Electricidad,Generador,Batería,Circuito,Chip,Silicio,Microprocesador,Computadora,Internet,Teléfono,Radio,Televisión,Robot,Motor,Avión,Tren,Automóvil,Tecnología,Ingeniería,Panel solar"],
  ["espacio y astronomía", "Espacio,Estrella,Sol,Luna,Planeta,Marte,Galaxia,Universo,Astronomía,Telescopio,Observatorio,Satélite,Cohete,Astronauta,Estación espacial,Traje espacial,Sonda espacial,Rover,Base marciana,Eclipse"],
  ["fantasía y sorpresas", "Dragón,Fénix,Unicornio,Sirena,Magia,Poción,Mago,Bruja,Fantasma,Hada,Elfo,Enano,Grifo,Pegaso,Gólem,Varita,Portal,Alquimia,Alquimista,Piedra filosofal,Libro mágico,Bosque encantado,Castillo flotante,Espada encantada,Dragón de hielo,Dragón marino,Astronauta felino,Sirena robótica,Robot jardinero,Tostadora espacial,Nube de algodón"]
].map(([name, items]) => [name, new Set(items.split(","))]);
export function hintFor(target, level = 1) {
  const options = recipes.filter(r => r.result === target && depths[r.a] !== undefined && depths[r.b] !== undefined);
  options.sort((x, y) => Math.max(depths[x.a], depths[x.b]) - Math.max(depths[y.a], depths[y.b]));
  if (!options.length) return "Sigue experimentando.";
  const { a, b } = options[0];
  if (level <= 1) {
    const steps = Math.max(depths[a], depths[b]);
    const theme = themes.find(([, items]) => items.has(target))?.[0] || "elementos y descubrimientos";
    return `Tema: ${theme}. Una ruta requiere un ingrediente de profundidad ${steps}.`;
  }
  if (level === 2) return `Una receta combina «${a}» con otro elemento.`;
  return `Una receta es «${a}» + «${b}».`;
}
