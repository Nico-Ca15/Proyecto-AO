import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Cargar el módulo del navegador sin requerir package.json ni dependencias.
const source = await readFile(new URL("../js/discovery.js", import.meta.url));
const game = await import(`data:text/javascript;base64,${source.toString("base64")}`);
const { recipes, STARTERS, depths, objectives, combine, chooseObjective, hintFor, DIFFICULTIES, objectivesFor } = game;

assert.equal(STARTERS.length, 4);
assert.ok(recipes.length >= 400);
assert.ok(Object.keys(depths).length >= 300);
assert.ok(objectives.length > 50);
for (const { a, b, result } of recipes) {
  assert.equal(combine(a, b), result, `${a} + ${b}`);
  assert.equal(combine(b, a), result, `Orden inverso de ${a} + ${b}`);
  assert.notEqual(depths[a], undefined, `${a} no es alcanzable`);
  assert.notEqual(depths[b], undefined, `${b} no es alcanzable`);
  assert.notEqual(depths[result], undefined, `${result} no es alcanzable`);
}
assert.equal(combine("Agua", "Agua"), "Charco");
assert.equal(combine("Agua", "Persona"), null);
assert.ok(objectives.every(item => depths[item] >= 5 && !STARTERS.includes(item)));
for (const [difficulty, range] of Object.entries(DIFFICULTIES)) {
  const pool = objectivesFor(difficulty);
  assert.ok(pool.length > 10, `${difficulty} necesita suficientes objetivos`);
  assert.ok(pool.every(item => depths[item] >= range.min && depths[item] <= range.max));
  const used = Object.fromEntries(pool.slice(0, -1).map(item => [item, true]));
  assert.equal(chooseObjective(used, difficulty), pool.at(-1));
  assert.ok(pool.includes(chooseObjective(Object.fromEntries(pool.map(item => [item, true])), difficulty)));
}
assert.equal(combine("Homínido", "Lenguaje"), "Persona");
assert.equal(combine("Cobre", "Estaño"), "Bronce");
assert.equal(combine("Arcilla", "Fuego"), "Cerámica");
assert.equal(combine("Lagarto", "Fuego"), "Dragón");
assert.ok(hintFor("Persona", 1).includes("vida y evolución"));
assert.ok(hintFor("Persona", 2).includes("Homínido"));
assert.ok(hintFor("Persona", 3).includes("Lenguaje"));
const uiSource = (await readFile(new URL("../js/discovery-ui.js", import.meta.url), "utf8"))
  .replace('"./discovery.js"', `"data:text/javascript;base64,${source.toString("base64")}"`);
const ui = await import(`data:text/javascript;base64,${Buffer.from(uiSource).toString("base64")}`);
const room = { order: ["uno", "dos"], players: { uno: { score: 2 }, dos: { score: 1 } } };
ui.startRace(room, objectivesFor("maraton")[0], 123, "maraton");
assert.equal(room.race.difficulty, "maraton");
assert.deepEqual(Object.keys(room.race.discoveries.uno), STARTERS);
assert.deepEqual(Object.keys(room.race.discoveries.dos), STARTERS);
assert.equal(room.players.uno.score, 2);
const firstTarget = room.race.target;
room.race.discoveries.uno.Barro = true;
room.race.discoveries.dos.Lava = true;
const secondTarget = chooseObjective(room.race.used, "maraton", () => 0);
ui.nextRaceRound(room, secondTarget, 456);
assert.equal(room.round, 2);
assert.equal(room.race.difficulty, "maraton");
assert.deepEqual(Object.keys(room.race.discoveries.uno), STARTERS);
assert.deepEqual(Object.keys(room.race.discoveries.dos), STARTERS);
assert.ok(room.race.used[firstTarget] && room.race.used[secondTarget]);
assert.equal(room.players.uno.score, 2);
console.log(`${recipes.length} recetas, ${Object.keys(depths).length} elementos y ${objectives.length} objetivos verificados.`);
