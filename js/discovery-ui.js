import { STARTERS, combine, chooseObjective, hintFor, DIFFICULTIES } from "./discovery.js";

let selected = [], search = "", lastRound = null, hintLevel = 0;
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const base = () => Object.fromEntries(STARTERS.map(item => [item, true]));

export function startRace(room, target, now, difficulty = "experto") {
  room.game = "discovery";
  room.phase = "discovery-playing";
  room.round = 1;
  room.race = { target, difficulty, startedAt: now, discoveries: Object.fromEntries(room.order.map(id => [id, base()])), used: { [target]: true } };
}

export function nextRaceRound(room, target, now) {
  const used = room.race.used || {};
  const difficulty = room.race.difficulty || "experto";
  used[target] = true;
  room.round++;
  room.race = { target, difficulty, used, startedAt: now, discoveries: Object.fromEntries(room.order.map(id => [id, base()])) };
  room.phase = "discovery-playing";
}

export function renderRace({ room, uid, content, transact, toast }) {
  const race = room.race, other = room.order.find(id => id !== uid);
  if (lastRound !== `${room.createdAt}:${room.round}`) {
    selected = []; search = ""; hintLevel = 0;
    lastRound = `${room.createdAt}:${room.round}`;
  }
  const difficulty = race.difficulty || "experto";
  const title = `<div class="stage-label">CARRERA DE DESCUBRIMIENTOS · ${esc(DIFFICULTIES[difficulty]?.label || "Experto")} · RONDA ${room.round}</div>`;
  if (room.phase === "discovery-playing") {
    const found = race.discoveries?.[uid] || base();
    const surrendered = !!race.surrendered?.[uid];
    const list = Object.keys(found).sort((a, b) => a.localeCompare(b, "es"));
    const filtered = list.filter(item => item.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")));
    const searchFocused = document.activeElement?.id === "element-search";
    const cursor = searchFocused ? document.activeElement.selectionStart : null;
    content.innerHTML = `<div class="panel discovery-panel">${title}
      <div class="race-target"><span>EL OBJETIVO DE ESTA RONDA</span><h2>${esc(race.target)}</h2><p>Descúbrelo antes que tu compañero para ganar un punto.</p></div>
      <div class="race-status">${surrendered ? "Te rendiste. Esperando a tu compañero." : race.surrendered?.[other] ? "Tu compañero se rindió. Puedes seguir intentando." : "Ambos están experimentando."}</div>
      <div class="mix-row"><div class="mix-slot">${esc(selected[0] || "Primer elemento")}</div><span>+</span><div class="mix-slot">${esc(selected[1] || "Segundo elemento")}</div><button id="mix" class="button dark" ${selected.length < 2 || surrendered ? "disabled" : ""}>Combinar →</button><button id="clear-mix" class="text-button">Limpiar</button></div>
      <div class="collection-heading"><div><h3>Tus elementos <span>${list.length}</span></h3><p>Selecciona dos elementos; puedes elegir el mismo dos veces.</p></div><input id="element-search" placeholder="Buscar elemento…" aria-label="Buscar elemento" value="${esc(search)}"></div>
      <div class="element-list">${filtered.map(item => `<button class="element" data-element="${esc(item)}" ${surrendered ? "disabled" : ""}>${esc(item)} <span>＋</span></button>`).join("") || '<p>No hay elementos con ese nombre.</p>'}</div>
      <div class="race-actions"><button id="hint" class="category" ${hintLevel >= 3 ? "disabled" : ""}>💡 ${hintLevel >= 3 ? "Todas las pistas reveladas" : `Pista ${hintLevel + 1} / 3`}</button><button id="skip" class="category" ${race.skip?.[uid] ? "disabled" : ""}>${race.skip?.[uid] ? "Esperando para saltar…" : race.skip?.[other] ? "Aceptar saltar objetivo" : "Proponer saltar objetivo"}</button><button id="surrender" class="text-button" ${surrendered ? "disabled" : ""}>${surrendered ? "Te rendiste" : "Rendirme"}</button></div>
      ${hintLevel ? `<div class="hint-box" aria-live="polite">${Array.from({ length: hintLevel }, (_, index) => `<p><strong>Pista ${index + 1}:</strong> ${esc(hintFor(race.target, index + 1))}</p>`).join("")}</div>` : ""}</div>`;
    const input = document.getElementById("element-search");
    if (searchFocused) { input.focus(); input.setSelectionRange(cursor, cursor); }
    input.oninput = event => { search = event.target.value; renderRace({ room, uid, content, transact, toast }); };
    content.querySelectorAll("[data-element]").forEach(button => button.onclick = () => {
      if (selected.length === 2) selected = [];
      selected.push(button.dataset.element);
      renderRace({ room, uid, content, transact, toast });
    });
    document.getElementById("clear-mix").onclick = () => { selected = []; renderRace({ room, uid, content, transact, toast }); };
    document.getElementById("hint").onclick = () => { hintLevel = Math.min(3, hintLevel + 1); renderRace({ room, uid, content, transact, toast }); };
    document.getElementById("mix").onclick = async () => {
      const [a, b] = selected, result = combine(a, b);
      if (!result) { toast("Esta combinación no produce nada. ¡Prueba otra!"); return; }
      if (found[result]) { toast(`Ya descubriste ${result}.`); return; }
      const round = room.round, now = Date.now();
      selected = [];
      renderRace({ room, uid, content, transact, toast });
      const committed = await transact(current => {
        if (current?.phase !== "discovery-playing" || current.round !== round || current.race.surrendered?.[uid]) return;
        const own = current.race.discoveries?.[uid];
        if (!own?.[a] || !own?.[b] || own[result]) return;
        own[result] = true;
        if (result === current.race.target) {
          current.race.winner = uid;
          current.race.finishedAt = now;
          current.players[uid].score = (current.players[uid].score || 0) + 1;
          current.phase = "discovery-results";
        }
        return current;
      });
      if (committed) toast(`¡Descubriste ${result}!`);
    };
    document.getElementById("surrender").onclick = () => {
      if (!confirm("¿Quieres rendirte en esta ronda? Tu compañero podrá seguir jugando.")) return;
      const round = room.round, now = Date.now();
      transact(current => {
        if (current?.phase !== "discovery-playing" || current.round !== round || current.race.surrendered?.[uid]) return;
        current.race.surrendered ||= {}; current.race.surrendered[uid] = true;
        if (current.order.every(id => current.race.surrendered[id])) {
          current.race.finishedAt = now; current.race.reason = "surrender"; current.phase = "discovery-results";
        }
        return current;
      });
    };
    document.getElementById("skip").onclick = () => {
      const round = room.round, now = Date.now();
      transact(current => {
        if (current?.phase !== "discovery-playing" || current.round !== round || current.race.skip?.[uid]) return;
        current.race.skip ||= {}; current.race.skip[uid] = true;
        if (current.order.every(id => current.race.skip[id])) {
          current.race.finishedAt = now; current.race.reason = "skip"; current.phase = "discovery-results";
        }
        return current;
      });
    };
  } else if (room.phase === "discovery-results") {
    const elapsed = Math.max(0, Math.floor(((race.finishedAt || race.startedAt) - race.startedAt) / 1000));
    content.innerHTML = `<div class="panel center">${title}<h2>${race.winner ? `¡${esc(room.players[race.winner].name)} gana la ronda!` : "Ronda sin ganador."}</h2><p>Objetivo: <strong>${esc(race.target)}</strong> · ${Math.floor(elapsed / 60)} min ${elapsed % 60} s</p><p>${race.winner ? "Un punto para el marcador." : race.reason === "skip" ? "Ambos decidieron saltar el objetivo." : "Ambos jugadores se rindieron."}</p>
      <div class="results">${room.order.map(id => `<div class="result-card"><small>${esc(room.players[id].name)}</small><strong>${Object.keys(race.discoveries?.[id] || {}).length - STARTERS.length}</strong><small>ELEMENTOS DESCUBIERTOS</small></div>`).join("")}</div>
      <p>En la siguiente ronda ambos empiezan de nuevo con los cuatro elementos básicos.</p>
      ${race.ready?.[uid] ? '<div class="loading">✳ &nbsp;Esperando al otro jugador…</div>' : '<button id="race-ready" class="button primary">Siguiente ronda <span>→</span></button>'}</div>`;
    const button = document.getElementById("race-ready");
    if (button) button.onclick = () => {
      const round = room.round, target = chooseObjective(race.used, difficulty), now = Date.now();
      transact(current => {
        if (current?.phase !== "discovery-results" || current.round !== round || current.race.ready?.[uid]) return;
        current.race.ready ||= {}; current.race.ready[uid] = true;
        if (current.order.every(id => current.race.ready[id])) {
          nextRaceRound(current, target, now);
        }
        return current;
      });
    };
  }
}
