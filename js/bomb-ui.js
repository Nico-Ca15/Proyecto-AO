import { LEVELS, createDuel, prepareBomb, beginBomb, expireBomb, playBomb } from "./bomb.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let timer = null, openInstructions = new Set(), currentRound = null;
export function stopBombTimer() { clearInterval(timer); timer = null; }
const duration = seconds => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function renderBomb({ room, uid, content, transact, clock }) {
  stopBombTimer();
  const bomb = room.bomb, level = LEVELS[bomb.level], round = room.round;
  const roundKey = `${room.createdAt}:${round}`;
  if (currentRound !== roundKey) { currentRound = roundKey; openInstructions = new Set(); }
  const title = `<div class="stage-label">DUELO DE BOMBAS · ${esc(level.label)} · RONDA ${round}</div>`;
  if (room.phase === "bomb-ready") {
    content.innerHTML = `<div class="panel center">${title}<h2>¿Listos para el duelo?</h2><p>Cada uno tendrá una configuración diferente con los mismos módulos y la misma dificultad. Gana quien desactive todos primero.</p><div class="bomb-overview"><span>⚙ ${level.count} módulos</span><span>⏱ ${duration(level.seconds)}</span><span>⚠ ${level.maxErrors} errores máximos</span></div><p>Al llegar al límite de errores, tu bomba explota. Si ambos explotan o se agota el tiempo, nadie suma puntos.</p>${!clock.available() ? '<div class="loading">Conectando el reloj de Firebase…</div>' : bomb.ready?.[uid] ? '<div class="loading">✳ &nbsp;Esperando al otro jugador…</div>' : '<button id="bomb-ready" class="button primary">Estoy listo <span>→</span></button>'}</div>`;
    const ready = document.getElementById("bomb-ready");
    if (ready) ready.onclick = () => transact(current => {
      if (!clock.available() || current?.phase !== "bomb-ready" || current.round !== round || current.bomb.ready?.[uid]) return;
      current.bomb.ready ||= {}; current.bomb.ready[uid] = true;
      if (current.order.every(id => current.bomb.ready[id])) beginBomb(current, clock.now());
      return current;
    });
  } else if (room.phase === "bomb-playing") {
    const progress = bomb.progress[uid], other = room.order.find(id => id !== uid), rival = bomb.progress[other];
    const remaining = Math.max(0, Math.ceil((bomb.deadline - clock.now()) / 1000));
    const pending = clock.now() < bomb.startedAt;
    content.innerHTML = `<div class="panel bomb-panel">${title}<div class="bomb-header"><div><h2>Tu bomba</h2><p>${progress.exploded ? "Tu bomba explotó. Tu rival puede continuar." : "Resuelve todos los módulos antes que tu rival."}</p></div><div class="bomb-clock" id="bomb-clock">${duration(remaining)}</div></div>
      <div class="bomb-overview"><span>⚠ Errores: ${progress.errors || 0} / ${level.maxErrors}</span><span>✓ Resueltos: ${Object.keys(progress.solved || {}).length} / ${level.count}</span><span>Rival: ${rival.exploded ? "bomba explotada" : `${Object.keys(rival.solved || {}).length} / ${level.count} módulos`}</span></div>
      <p id="bomb-status" class="bomb-status">${!clock.available() ? "Sin conexión: esperando a Firebase…" : pending ? "Preparados… la ronda comienza en unos segundos." : "Cada error reinicia la secuencia del módulo."}</p>
      <div class="bomb-grid">${bomb.modules[uid].map((module, index) => {
        const solved = !!progress.solved?.[index], step = progress.steps?.[index] || 0;
        return `<section class="bomb-module ${solved ? "bomb-solved" : ""}"><div class="bomb-module-head"><strong>${esc(module.title)}</strong><span>${solved ? "✓ DESACTIVADO" : `${step} / ${module.solution.length} PASOS`}</span></div><p class="bomb-display">${esc(module.display)}</p><details data-instructions="${index}" ${openInstructions.has(index) ? "open" : ""}><summary>Cómo funciona</summary><p>${esc(module.instructions)}</p></details><div class="bomb-options">${module.options.map(option => `<button data-module="${index}" data-answer="${esc(option)}" ${solved || progress.exploded || pending || !clock.available() ? "disabled" : ""}>${esc(option)}</button>`).join("")}</div></section>`;
      }).join("")}</div></div>`;
    content.querySelectorAll("[data-instructions]").forEach(element => element.ontoggle = () => {
      const index = Number(element.dataset.instructions);
      if (element.open) openInstructions.add(index); else openInstructions.delete(index);
    });
    content.querySelectorAll("[data-module]").forEach(button => button.onclick = () => {
      const moduleIndex = Number(button.dataset.module), answer = button.dataset.answer;
      transact(current => {
        if (!clock.available() || current?.round !== round) return;
        return playBomb(current, uid, moduleIndex, answer, clock.now()) ? current : undefined;
      });
    });
    const tick = () => {
      const display = document.getElementById("bomb-clock"), status = document.getElementById("bomb-status");
      if (!display) { stopBombTimer(); return; }
      const now = clock.now();
      display.textContent = duration(Math.max(0, Math.ceil((bomb.deadline - now) / 1000)));
      if (!clock.available()) {
        status.textContent = "Sin conexión: esperando a Firebase…";
        content.querySelectorAll("[data-module]").forEach(button => { button.disabled = true; });
        return;
      }
      if (now >= bomb.deadline) {
        status.textContent = "Tiempo agotado. Cerrando la ronda…";
        content.querySelectorAll("[data-module]").forEach(button => { button.disabled = true; });
        transact(current => current?.round === round && expireBomb(current, clock.now()) ? current : undefined);
      } else if (now >= bomb.startedAt && !progress.exploded) {
        status.textContent = "Cada error reinicia la secuencia del módulo.";
        content.querySelectorAll("[data-module]").forEach(button => { button.disabled = !!progress.solved?.[button.dataset.module]; });
      }
    };
    tick(); timer = setInterval(tick, 500);
  } else if (room.phase === "bomb-results") {
    const elapsed = Math.max(0, Math.floor((bomb.finishedAt - bomb.startedAt) / 1000));
    const reason = bomb.reason === "timeout" ? "Se acabó el tiempo." : bomb.reason === "exploded" ? "Ambas bombas explotaron." : "¡Bomba desactivada!";
    content.innerHTML = `<div class="panel center">${title}<h2>${bomb.winner ? `¡${esc(room.players[bomb.winner].name)} gana la ronda!` : "Ronda sin ganador."}</h2><p>${reason} · Tiempo: ${duration(elapsed)}</p><div class="results">${room.order.map(id => { const p = bomb.progress[id]; return `<div class="result-card"><small>${esc(room.players[id].name)}</small><strong>${Object.keys(p.solved || {}).length} / ${level.count}</strong><small>MÓDULOS · ${p.errors || 0} ERRORES${p.exploded ? " · EXPLOTÓ" : ""}</small></div>`; }).join("")}</div>${bomb.next?.[uid] ? '<div class="loading">✳ &nbsp;Esperando al otro jugador…</div>' : '<button id="bomb-next" class="button primary">Siguiente ronda <span>→</span></button>'}</div>`;
    const next = document.getElementById("bomb-next");
    if (next) next.onclick = () => {
      const generated = createDuel(bomb.level);
      transact(current => {
        if (current?.phase !== "bomb-results" || current.round !== round || current.bomb.next?.[uid]) return;
        current.bomb.next ||= {}; current.bomb.next[uid] = true;
        if (current.order.every(id => current.bomb.next[id])) {
          current.round++;
          prepareBomb(current, bomb.level, generated);
        }
        return current;
      });
    };
  }
}
