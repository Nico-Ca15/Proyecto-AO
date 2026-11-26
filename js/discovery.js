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
Abeja|Ave|Flor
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
Persona|Vida|Tiempo
Herramienta|Persona|Metal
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
Sirena|Persona|Mar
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
Tortuga|Animal|Casa
Araña|Animal|Tela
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
export function chooseObjective(used = {}) {
  const available = objectives.filter(item => !used[item]);
  const pool = available.length ? available : objectives;
  return pool[Math.floor(Math.random() * pool.length)];
}
export function hintFor(target) {
  const options = recipes.filter(r => r.result === target && depths[r.a] !== undefined && depths[r.b] !== undefined);
  options.sort ( (x, y) => Math.max(depths[x.a], depths[x.b]) - Math.max(depths[y.a], depths[y.b]) );
  return options.length ? `Una receta combina «${options[0].a}» con otro elemento.` : "Sigue experimentando.";
}
