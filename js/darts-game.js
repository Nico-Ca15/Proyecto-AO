export const WIDTH = 960, HEIGHT = 540;
export const OBSTACLES = [{ x: 300, y: 120, w: 34, h: 140 }, { x: 626, y: 280, w: 34, h: 140 }, { x: 455, y: 215, w: 50, h: 110 }];
export const CLASSES = { explorador: "Explorador", guardian: "Guardián" };
const R = 15, MAX_STEP = 1 / 60;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const intersects = (x, y, radius, rect) => {
  const dx = x - clamp(x, rect.x, rect.x + rect.w), dy = y - clamp(y, rect.y, rect.y + rect.h);
  return dx * dx + dy * dy < radius * radius;
};
function blocked(x, y, r = R) {
  return x < 25 + r || x > WIDTH - 25 - r || y < 25 + r || y > HEIGHT - 25 - r || OBSTACLES.some(rect => intersects(x, y, r, rect));
}
function player(id, index, className, score = 0) {
  return { id, x: index ? 830 : 130, y: 270, angle: index ? Math.PI : 0, className, score, cooldown: 0, shield: 0, speed: 0, invulnerable: 0.7, ammo: true, shotSeq: 0, skillSeq: 0 };
}
export function createMatch(order, settings, classes, session) {
  return { session, phase: "playing", round: 1, delay: 3, elapsed: 0, powerTimer: 9, powerIndex: 0, lastWinner: "", winner: "", settings,
    players: Object.fromEntries(order.map((id, i) => [id, player(id, i, classes[id])])), darts: {}, power: null };
}
function resetRound(state, order) {
  state.round++;
  state.delay = 3;
  state.power = null;
  state.powerTimer = 9;
  state.darts = {};
  for (const [i, id] of order.entries()) {
    const old = state.players[id], p = player(id, i, old.className, old.score);
    // Disparos/habilidades antiguas no deben activarse al iniciar la siguiente ronda.
    p.shotSeq = old.shotSeq; p.skillSeq = old.skillSeq;
    state.players[id] = p;
  }
}
function step(state, inputs, order, dt) {
  if (state.phase !== "playing") return;
  if (state.delay > 0) { state.delay = Math.max(0, state.delay - dt); return; }
  state.elapsed += dt;
  for (const id of order) {
    const p = state.players[id], input = inputs[id] || {};
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.shield = Math.max(0, p.shield - dt);
    p.speed = Math.max(0, p.speed - dt);
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const move = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    p.angle += turn * 3.1 * dt;
    const velocity = (p.speed > 0 ? 235 : 175) * move;
    const dx = Math.cos(p.angle) * velocity * dt, dy = Math.sin(p.angle) * velocity * dt;
    if (!blocked(p.x + dx, p.y)) p.x += dx;
    if (!blocked(p.x, p.y + dy)) p.y += dy;
    if ((input.skillSeq || 0) > p.skillSeq) {
      p.skillSeq = input.skillSeq;
      if (p.cooldown <= 0) {
        if (p.className === "guardian") { p.shield = 2.5; p.cooldown = 12; }
        else {
          // Avance incremental para no atravesar obstáculos.
          for (let i = 0; i < 12; i++) {
            const x = p.x + Math.cos(p.angle) * 7, y = p.y + Math.sin(p.angle) * 7;
            if (blocked(x, y)) break;
            p.x = x; p.y = y;
          }
          p.cooldown = 7;
        }
      }
    }
    if ((input.shotSeq || 0) > p.shotSeq) {
      p.shotSeq = input.shotSeq;
      if (p.ammo && !blocked(p.x + Math.cos(p.angle) * 22, p.y + Math.sin(p.angle) * 22, 4)) {
        state.darts ||= {};
        state.darts[id] = { x: p.x + Math.cos(p.angle) * 22, y: p.y + Math.sin(p.angle) * 22, angle: p.angle, flying: true, age: 0 };
        p.ammo = false;
      }
    }
  }
  for (const id of order) {
    const dart = state.darts?.[id];
    if (!dart) continue;
    const owner = state.players[id], enemy = state.players[order.find(other => other !== id)];
    dart.age += dt;
    if (dart.flying) {
      const x = dart.x + Math.cos(dart.angle) * 450 * dt, y = dart.y + Math.sin(dart.angle) * 450 * dt;
      if (blocked(x, y, 4)) dart.flying = false;
      else { dart.x = x; dart.y = y; }
      if (dart.flying && distance(dart, enemy) < R + 4 && enemy.invulnerable <= 0) {
        if (enemy.shield > 0) {
          enemy.shield = 0; owner.ammo = true; delete state.darts[id];
        } else {
          owner.score++; state.lastWinner = id;
          if (state.settings.target && owner.score >= state.settings.target) { state.phase = "finished"; state.winner = id; }
          else resetRound(state, order);
          return;
        }
      }
    } else if (distance(owner, dart) < R + 14) {
      owner.ammo = true; delete state.darts[id];
    }
    // Evita perder munición por problemas de posición o conexiones inestables.
    if (state.darts?.[id] && dart.age > 35) { owner.ammo = true; delete state.darts[id]; }
  }
  if (state.settings.powerups) {
    state.powerTimer -= dt;
    if (!state.power && state.powerTimer <= 0) {
      const locations = [{ x: 480, y: 90 }, { x: 480, y: 450 }, { x: 170, y: 110 }, { x: 790, y: 430 }];
      const types = ["speed", "recall", "shield"];
      state.power = { ...locations[state.powerIndex % locations.length], type: types[state.powerIndex % types.length], expires: 10 };
      state.powerIndex++; state.powerTimer = 14;
    }
    if (state.power) {
      state.power.expires -= dt;
      for (const id of order) {
        const p = state.players[id];
        if (distance(p, state.power) < R + 14) {
          if (state.power.type === "speed") p.speed = 5;
          if (state.power.type === "shield") p.shield = 4;
          if (state.power.type === "recall") { p.ammo = true; if (state.darts) delete state.darts[id]; }
          state.power = null; break;
        }
      }
      if (state.power && state.power.expires <= 0) state.power = null;
    }
  }
}
// Pasos acotados para que el resultado no dependa de los fotogramas.
export function advanceMatch(state, inputs, order, seconds) {
  let remaining = clamp(seconds, 0, 0.1);
  while (remaining > 0) {
    const dt = Math.min(remaining, MAX_STEP);
    step(state, inputs, order, dt);
    remaining -= dt;
  }
  return state;
}
