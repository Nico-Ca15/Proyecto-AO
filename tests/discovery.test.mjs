import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Cargar el módulo del navegador sin requerir package.json ni dependencias.
const source = await readFile(new URL("../js/discovery.js", import.meta.url));
const game = await import(`data:text/javascript;base64,${source.toString("base64")}`);
const { recipes, STARTERS, depths, objectives, combine, chooseObjective, hintFor } = game;

assert.equal(STARTERS.length, 4);
assert.ok(recipes.length >= 150);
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
const used = Object.fromEntries(objectives.slice(0, -1).map(item => [item, true]));
assert.equal(chooseObjective(used), objectives.at(-1));
assert.ok(objectives.includes(chooseObjective(Object.fromEntries(objectives.map(item => [item, true])))));
assert.ok(hintFor(objectives[0]).includes("combina"));
console.log(`${recipes.length} recetas, ${Object.keys(depths).length} elementos y ${objectives.length} objetivos verificados.`);
