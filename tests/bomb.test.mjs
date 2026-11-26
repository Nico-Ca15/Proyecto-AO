import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../js/bomb.js", import.meta.url));
const game = await import(`data:text/javascript;base64,${source.toString("base64")}`);
const { LEVELS, createDuel, prepareBomb, beginBomb, playBomb, expireBomb } = game;
const room = () => ({ order: ["a", "b"], round: 1, players: { a: { score: 0 }, b: { score: 0 } } });

for (const [level, config] of Object.entries(LEVELS)) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const [a, b] = createDuel(level);
    assert.equal(a.length, config.count);
    assert.deepEqual(a.map(m => m.type), b.map(m => m.type));
    a.forEach((m, i) => {
      assert.notEqual(m.display, b[i].display, `${m.type} debe tener datos distintos`);
      assert.equal(m.solution.length, b[i].solution.length);
      assert.equal(m.options.length, b[i].options.length);
      for (const option of m.solution) assert.ok(m.options.includes(option));
      for (const option of b[i].solution) assert.ok(b[i].options.includes(option));
      for (const module of [m, b[i]]) {
        if (module.type === "cables") {
          const number = Number(module.display.match(/Serie: (\d+)/)[1]);
          assert.equal(module.solution[0], number % 2 === 0 ? "Azul" : "Rojo");
        }
        if (module.type === "codigo") {
          const [, a, b] = module.display.match(/Números: (\d+) y (\d+)/);
          assert.equal(module.solution[0], String((Number(a) + Number(b)) % 10));
        }
        if (module.type === "fusibles") {
          const number = Number(module.display.match(/Indicador: (\d+)/)[1]);
          assert.equal(module.solution[0], ["A", "B", "C", "D"][number - 1]);
        }
      }
    });
  }
  const current = room();
  prepareBomb(current, level, createDuel(level));
  beginBomb(current, 1000);
  assert.equal(current.bomb.startedAt, 4000);
  assert.equal(playBomb(current, "a", 0, current.bomb.modules.a[0].solution[0], 3999), false);
  for (let i = 0; i < config.count; i++) {
    for (const answer of current.bomb.modules.a[i].solution) assert.equal(playBomb(current, "a", i, answer, 5000), true);
  }
  assert.equal(current.phase, "bomb-results");
  assert.equal(current.bomb.winner, "a");
  assert.equal(current.players.a.score, 1);
  assert.equal(playBomb(current, "b", 0, current.bomb.modules.b[0].solution[0], 5000), false);
  assert.equal(current.players.b.score, 0);
}
const lost = room();
prepareBomb(lost, "intermedio", createDuel("intermedio"));
beginBomb(lost, 0);
for (const uid of lost.order) {
  for (let i = 0; i < LEVELS.intermedio.maxErrors; i++) {
    const module = lost.bomb.modules[uid][0];
    const wrong = module.options.find(value => value !== module.solution[0]);
    assert.ok(wrong);
    assert.equal(playBomb(lost, uid, 0, wrong, 4000), true);
  }
}
assert.equal(lost.phase, "bomb-results");
assert.equal(lost.bomb.reason, "exploded");
assert.equal(lost.players.a.score + lost.players.b.score, 0);
const timeout = room();
prepareBomb(timeout, "principiante", createDuel("principiante"));
beginBomb(timeout, 0);
assert.equal(expireBomb(timeout, timeout.bomb.deadline - 1), false);
assert.equal(playBomb(timeout, "a", 0, timeout.bomb.modules.a[0].solution[0], timeout.bomb.deadline), true);
assert.equal(timeout.phase, "bomb-results");
assert.equal(timeout.bomb.reason, "timeout");
assert.equal(timeout.players.a.score, 0);
console.log("Bombas verificadas: generación, reglas, errores, ganador y tiempo.");
