// Retos equivalentes en estructura y número de pasos; el contenido varía por jugador.
export const LEVELS = {
  principiante: { label: "Principiante", count: 3, seconds: 480, maxErrors: 5 },
  intermedio: { label: "Intermedio", count: 4, seconds: 360, maxErrors: 3 },
  experto: { label: "Experto", count: 6, seconds: 300, maxErrors: 2 }
};
const TYPES = ["cables", "simbolos", "codigo", "interruptores", "luces", "fusibles"];
const COLORS = ["Rojo", "Azul", "Amarillo", "Verde"];
const SYMBOLS = ["◆", "●", "▲", "★"];
const LIGHTS = ["Roja", "Azul", "Verde", "Ámbar"];
const FUSES = ["A", "B", "C", "D"];
const int = (random, max) => Math.floor(random() * max);
function shuffle(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(random, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function moduleFor(type, base, variant) {
  // Un desplazamiento distinto garantiza configuraciones diferentes sin
  // cambiar reglas, número de opciones ni longitud de la solución.
  const n = (base + variant) % 4, p = (Math.floor(base / 4) + variant) % 4;
  switch (type) {
    case "cables": {
      const order = COLORS.map((_, i) => COLORS[(i + n) % 4]);
      return { type, title: "Cables", display: `Serie: ${p + 1} · Cables de izquierda a derecha: ${order.join(" · ")}`, instructions: "Si el número de serie es par, corta el cable azul. Si es impar, corta el rojo.", options: order, solution: [p % 2 === 1 ? "Azul" : "Rojo"] };
    }
    case "simbolos": {
      const options = SYMBOLS.map((_, i) => SYMBOLS[(i + n) % 4]);
      return { type, title: "Símbolos", display: `Símbolo de inicio: ${options[0]}`, instructions: "Pulsa el símbolo de inicio y después los dos siguientes en este orden circular: ◆ → ● → ▲ → ★ → ◆.", options, solution: options.slice(0, 3) };
    }
    case "codigo": {
      const a = base + 1 + variant, b = (base * 2 + 3 + variant) % 9 + 1;
      return { type, title: "Código", display: `Números: ${a} y ${b}`, instructions: "Suma los dos números e introduce solo la última cifra del resultado.", options: ["0","1","2","3","4","5","6","7","8","9"], solution: [String((a + b) % 10)] };
    }
    case "interruptores": {
      const order = ["1", "2", "3", "4"];
      const solution = [String(n + 1), String((n + 1) % 4 + 1), String((n + 2) % 4 + 1)];
      return { type, title: "Interruptores", display: `Interruptor inicial: ${n + 1}`, instructions: "Pulsa el interruptor inicial y luego los dos siguientes en orden circular: 1 → 2 → 3 → 4 → 1.", options: order, solution };
    }
    case "luces": {
      const solution = [LIGHTS[n], LIGHTS[(n + 2) % 4], LIGHTS[(n + 3) % 4]];
      return { type, title: "Luces", display: `Patrón observado: ${solution.join(" → ")}`, instructions: "Reproduce el patrón de luces de izquierda a derecha.", options: LIGHTS, solution };
    }
    case "fusibles": {
      const signal = p + 1;
      return { type, title: "Fusibles", display: `Indicador: ${signal} · Baterías: ${n + 1}`, instructions: "Elige el fusible que corresponde al indicador: 1 → A, 2 → B, 3 → C, 4 → D. Las baterías no cambian esta regla.", options: FUSES, solution: [FUSES[p]] };
    }
    default: throw new Error("Módulo desconocido");
  }
}
export function createDuel(level, random = Math.random) {
  const settings = LEVELS[level];
  if (!settings) throw new Error("Dificultad inválida");
  const types = shuffle(TYPES, random).slice(0, settings.count);
  const bases = types.map(() => int(random, 16));
  return [0, 1].map(variant => types.map((type, i) => moduleFor(type, bases[i], variant)));
}
export function prepareBomb(room, level, modules) {
  if (!LEVELS[level] || !Array.isArray(modules) || modules.length !== 2) throw new Error("Configuración inválida");
  room.game = "bomb";
  room.phase = "bomb-ready";
  room.bomb = {
    level, modules: Object.fromEntries(room.order.map((id, i) => [id, modules[i]])),
    progress: Object.fromEntries(room.order.map(id => [id, { errors: 0, solved: {}, steps: {} }]))
  };
}
export function beginBomb(room, now) {
  room.bomb.startedAt = now + 3000;
  room.bomb.deadline = room.bomb.startedAt + LEVELS[room.bomb.level].seconds * 1000;
  room.phase = "bomb-playing";
}
export function expireBomb(room, now) {
  if (room.phase !== "bomb-playing" || now < room.bomb.deadline) return false;
  room.phase = "bomb-results";
  room.bomb.reason = "timeout";
  room.bomb.finishedAt = room.bomb.deadline;
  return true;
}
export function playBomb(room, uid, moduleIndex, answer, now) {
  if (room.phase !== "bomb-playing" || !room.order.includes(uid) || now < room.bomb.startedAt) return false;
  if (expireBomb(room, now)) return true;
  const bomb = room.bomb, progress = bomb.progress[uid], module = bomb.modules[uid]?.[moduleIndex];
  if (!module || !progress || progress.exploded || progress.solved?.[moduleIndex] || !module.options.includes(answer)) return false;
  const step = progress.steps?.[moduleIndex] || 0;
  if (answer === module.solution[step]) {
    progress.steps ||= {};
    progress.steps[moduleIndex] = step + 1;
    if (step + 1 === module.solution.length) {
      progress.solved ||= {}; progress.solved[moduleIndex] = true;
    }
    if (Object.keys(progress.solved || {}).length === bomb.modules[uid].length) {
      bomb.winner = uid; bomb.reason = "defused"; bomb.finishedAt = now;
      room.players[uid].score = (room.players[uid].score || 0) + 1;
      room.phase = "bomb-results";
    }
  } else {
    progress.errors = (progress.errors || 0) + 1;
    if (progress.steps) delete progress.steps[moduleIndex];
    if (progress.errors >= LEVELS[bomb.level].maxErrors) {
      progress.exploded = true;
      if (room.order.every(id => bomb.progress[id].exploded)) {
        bomb.reason = "exploded"; bomb.finishedAt = now; room.phase = "bomb-results";
      }
    }
  }
  return true;
}
