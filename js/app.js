import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, onValue, runTransaction, set, remove, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";
import { CATEGORIES, ALPHABET, normalize, validWord, errors, finished, roundWinner } from "./game.js";
import { chooseObjective, DIFFICULTIES } from "./discovery.js";
import { startRace, renderRace } from "./discovery-ui.js";
import { LEVELS, createDuel, prepareBomb } from "./bomb.js";
import { renderBomb, stopBombTimer } from "./bomb-ui.js";
import { startImperio } from "./imperio.js";
import { renderImperio } from "./imperio-ui.js";
import { renderDartsReady, startDarts, stopDarts } from "./darts-ui.js";

const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let db, uid, code, room, unsubscribe, busy = false;
let serverOffset = null, connected = false;
const clock = { now: () => Date.now() + (serverOffset || 0), available: () => connected && serverOffset !== null };
const saved = JSON.parse(localStorage.getItem("entre-letras") || "{}");
$("name").value = saved.name || "";

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 3000);
}
function explainError(error) {
  console.error(error);
  toast("No se pudo conectar. Revisa Firebase y vuelve a intentarlo.");
}
function playerName() {
  const name = $("name").value.trim();
  if (!name || name.length > 20) { toast("Escribe un nombre de hasta 20 caracteres."); return null; }
  return name;
}
function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = crypto.getRandomValues(new Uint8Array(6));
  return [...values].map(x => chars[x % chars.length]).join("");
}
async function transact(update) {
  if (busy || !code) return false;
  busy = true;
  try {
    const result = await runTransaction(ref(db, `rooms/${code}`), update, { applyLocally: false });
    return result.committed;
  } catch (error) { explainError(error); return false; }
  finally { busy = false; }
}
function watchRoom(roomCode) {
  code = roomCode;
  if (unsubscribe) unsubscribe();
  unsubscribe = onValue(ref(db, `rooms/${code}`), snapshot => {
    const previous = room;
    room = snapshot.val();
    if (!room || !room.players?.[uid]) {
      localStorage.removeItem("entre-letras-room");
      showHome();
      toast("La sala ya no está disponible.");
      return;
    }
    $("home").classList.add("hidden");
    $("room").classList.remove("hidden");
    if (previous?.phase === "darts-playing" && (room.phase !== "darts-playing" || previous.darts?.session !== room.darts?.session)) stopDarts();
    // Los estados e inputs llegan muchas veces por segundo: no reconstruir el canvas.
    if (previous?.phase === "darts-playing" && room.phase === "darts-playing" && previous.darts?.session === room.darts?.session) return;
    render();
  }, explainError);
}
function showHome() {
  stopBombTimer();
  stopDarts();
  if (unsubscribe) unsubscribe();
  unsubscribe = null; code = null; room = null;
  $("room").classList.add("hidden");
  $("home").classList.remove("hidden");
}
function persist(name, roomCode) {
  localStorage.setItem("entre-letras", JSON.stringify({ name }));
  localStorage.setItem("entre-letras-room", roomCode);
}

$("create").onclick = async () => {
  const name = playerName(); if (!name || !db) return;
  $("create").disabled = true;
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const next = randomCode();
      const result = await runTransaction(ref(db, `rooms/${next}`), current => current === null ? {
        createdAt: Date.now(), phase: "waiting", order: [uid], players: { [uid]: { name, score: 0 } }, round: 1
      } : undefined, { applyLocally: false });
      if (result.committed) { persist(name, next); watchRoom(next); return; }
    }
    toast("No se pudo crear un código. Inténtalo de nuevo.");
  } catch (error) { explainError(error); }
  finally { $("create").disabled = false; }
};
$("join").onclick = async () => {
  const name = playerName(); const next = $("join-code").value.trim().toUpperCase();
  if (!name || !db) return;
  if (!/^[A-Z2-9]{6}$/.test(next)) { toast("Introduce un código válido de 6 caracteres."); return; }
  $("join").disabled = true;
  try {
    const result = await runTransaction(ref(db, `rooms/${next}`), current => {
    // Firebase puede entregar null antes de consultar el estado del servidor.
    if (current === null) return null;
    if (
      current.phase !== "waiting" ||
      current.order.length !== 1 ||
      current.players[uid]
    ) return;

    current.players[uid] = { name, score: 0 };
    current.order.push(uid);
    current.phase = "choose-game";
    return current;
  }, { applyLocally: false });

  if (!result.committed || !result.snapshot.val()?.players?.[uid]) {
    toast("La sala no existe, está llena o ya comenzó.");
    return;
  }
    persist(name, next); watchRoom(next);
  } catch (error) { explainError(error); }
  finally { $("join").disabled = false; }
};
$("copy-code").onclick = async () => {
  try { await navigator.clipboard.writeText(code); toast("Código copiado. ¡Compártelo!"); }
  catch { toast(`Comparte este código: ${code}`); }
};
$("end").onclick = async () => {
  if (!confirm("¿Quieres finalizar la partida para los dos jugadores?")) return;
  if (room?.phase === "darts-playing") stopDarts();
  const ok = await transact(current => {
    if (!current?.players?.[uid] || current.phase === "ended") return;
    current.phase = "ended"; current.endedBy = uid; return current;
  });
  if (!ok && room?.phase === "darts-playing") render();
};
function scoreboard() {
  const ids = room.order;
  const item = (id, reverse) => {
    const p = room.players[id];
    if (!p) return `<div class="player"><div><strong>Esperando jugador</strong><small>Comparte el código</small></div></div>`;
    const avatar = `<span class="avatar">${escapeHTML(p.name[0].toUpperCase())}</span>`;
    return `<div class="player">${reverse ? "" : avatar}<div><strong>${escapeHTML(p.name)}${id === uid ? " (tú)" : ""}</strong><small>${id === uid ? "TU MARCADOR" : "COMPAÑERO"}</small></div>${reverse ? avatar : ""}<span class="score">${p.score || 0}</span></div>`;
  };
  $("scoreboard").innerHTML = `${item(ids[0], false)}<span class="versus">VS</span>${item(ids[1], true)}`;
}
function gallows(count) {
  const parts = ['<circle cx="140" cy="55" r="16"/>','<line x1="140" y1="71" x2="140" y2="125"/>','<line x1="140" y1="85" x2="115" y2="105"/>','<line x1="140" y1="85" x2="165" y2="105"/>','<line x1="140" y1="125" x2="117" y2="155"/>','<line x1="140" y1="125" x2="163" y2="155"/>'];
  return `<svg class="gallows" viewBox="0 0 200 190" aria-label="${count} de 6 errores"><line x1="20" y1="175" x2="115" y2="175"/><line x1="55" y1="175" x2="55" y2="15"/><line x1="55" y1="15" x2="140" y2="15"/><line x1="140" y1="15" x2="140" y2="39"/>${parts.slice(0,count).join("")}</svg>`;
}
function render() {
  if (!room.phase.startsWith("bomb-")) stopBombTimer();
  scoreboard();
  $("scoreboard").classList.toggle("hidden", room.game === "imperio" || room.game === "darts");
  $("copy-code").textContent = code;
  $("end").classList.toggle("hidden", room.phase === "ended" || room.phase === "imperio-results");
  const content = $("game-content");
  const other = room.order.find(id => id !== uid);
  const chooser = room.order[(room.round - 1) % 2];
  const title = `<div class="stage-label">RONDA ${room.round} ${room.category ? ` · ${escapeHTML(room.category.toUpperCase())}` : ""}</div>`;
  if (room.phase === "waiting") {
    content.innerHTML = `<div class="panel center">${title}<h2>Esperando a tu compañero<span class="spark">.</span></h2><p>Comparte el código de sala para que se una a la partida.</p><div class="loading">✳ &nbsp;La diversión está por comenzar</div></div>`;
  } else if (room.phase === "choose-game") {
    const host = room.order[0];
    content.innerHTML = `<div class="panel center"><div class="stage-label">LOS DOS ESTÁN EN LA SALA</div><h2>¿A qué jugamos?</h2><p>${host === uid ? "Elige el juego para comenzar la partida." : `${escapeHTML(room.players[host].name)} está eligiendo el juego.`}</p>${host === uid ? '<div class="game-choices"><button class="game-choice" data-game="hangman"><span>✏️</span><strong>Ahorcado</strong><small>Propón una palabra y adivina la de tu rival.</small></button><button class="game-choice" data-game="discovery"><span>🧪</span><strong>Carrera de descubrimientos</strong><small>Combina elementos y encuentra el objetivo primero.</small></button><button class="game-choice" data-game="bomb"><span>💣</span><strong>Duelo de bombas</strong><small>Desactiva los módulos antes que tu rival.</small></button><button class="game-choice" data-game="imperio"><span>🇨🇴</span><strong>Imperio Colombiano</strong><small>Compra, negocia y construye tu imperio.</small></button><button class="game-choice" data-game="darts"><span>🎯</span><strong>Duelo de dardos</strong><small>Apunta, esquiva y recupera tu dardo.</small></button></div>' : '<div class="loading">✳ &nbsp;Esperando elección…</div>'}</div>`;
    content.querySelectorAll("[data-game]").forEach(button => button.onclick = () => {
      const game = button.dataset.game;
      transact(current => {
        if (current?.phase !== "choose-game" || current.order[0] !== uid) return;
        if (game === "darts") { current.game = "darts"; current.phase = "darts-setup"; }
        else if (game === "imperio") { current.game = "imperio"; current.phase = "imperio-setup"; }
        else if (game === "bomb") { current.game = "bomb"; current.phase = "bomb-setup"; }
        else if (game === "discovery") { current.game = "discovery"; current.phase = "discovery-setup"; }
        else { current.game = "hangman"; current.phase = "category"; }
        return current;
      });
    });
  } else if (room.phase === "darts-setup") {
    const host = room.order[0];
    content.innerHTML = `<div class="panel center"><div class="stage-label">DUELO DE DARDOS</div><h2>Prepara el duelo.</h2><p>${host === uid ? "Configura la puntuación y los potenciadores." : `${escapeHTML(room.players[host].name)} está preparando la arena.`}</p>${host === uid ? '<form id="darts-setup-form" class="darts-setup"><label>PUNTOS PARA GANAR<select id="darts-target"><option value="5">5 puntos</option><option value="10">10 puntos</option><option value="0">Sin límite</option></select></label><label>POTENCIADORES<select id="darts-powers"><option value="yes">Activados</option><option value="no">Desactivados</option></select></label><button class="button primary">Continuar →</button></form>' : '<div class="loading">✳ &nbsp;Esperando configuración…</div>'}</div>`;
    const form = $("darts-setup-form");
    if (form) form.onsubmit = event => {
      event.preventDefault();
      const target = Number($("darts-target").value), powerups = $("darts-powers").value === "yes";
      transact(current => {
        if (current?.phase !== "darts-setup" || current.order[0] !== uid || ![0, 5, 10].includes(target)) return;
        current.darts = { target, powerups }; current.phase = "darts-ready"; return current;
      });
    };
  } else if (room.phase === "darts-ready") {
    renderDartsReady({ room, uid, content, transact, clock });
  } else if (room.phase === "darts-playing") {
    startDarts({ room, uid, content, transact, clock, db, code, toast, dbApi: { ref, onValue, runTransaction, set, remove, onDisconnect, serverTimestamp } });
  } else if (room.phase === "imperio-setup") {
    const host = room.order[0];
    content.innerHTML = `<div class="panel center"><div class="stage-label">IMPERIO COLOMBIANO</div><h2>Elige cómo jugar.</h2><p>${host === uid ? "Elige una partida clásica o limita el número total de turnos de ambos jugadores." : `${escapeHTML(room.players[host].name)} está eligiendo la modalidad.`}</p>${host === uid ? '<div class="game-choices"><button class="game-choice" data-turns="0"><strong>Clásica</strong><small>Hasta la bancarrota de un jugador.</small></button><button class="game-choice" data-turns="20"><strong>20 turnos</strong><small>Gana quien tenga mayor patrimonio.</small></button><button class="game-choice" data-turns="40"><strong>40 turnos</strong><small>Una partida más larga por patrimonio.</small></button></div>' : '<div class="loading">✳ &nbsp;Esperando elección…</div>'}</div>`;
    content.querySelectorAll("[data-turns]").forEach(button => button.onclick = () => {
      const turns = Number(button.dataset.turns);
      transact(current => {
        if (current?.phase !== "imperio-setup" || current.order[0] !== uid || ![0, 20, 40].includes(turns)) return;
        startImperio(current, turns); return current;
      });
    });
  } else if (["imperio-playing", "imperio-results"].includes(room.phase)) {
    renderImperio({ room, uid, content, transact, toast, leave: () => { localStorage.removeItem("entre-letras-room"); showHome(); } });
  } else if (room.phase === "bomb-setup") {
    const host = room.order[0];
    content.innerHTML = `<div class="panel center"><div class="stage-label">DUELO DE BOMBAS</div><h2>Elige la dificultad.</h2><p>${host === uid ? "Ambos tendrán los mismos tipos de módulos y configuraciones diferentes." : `${escapeHTML(room.players[host].name)} está eligiendo la dificultad.`}</p>${host === uid ? `<div class="game-choices">${Object.entries(LEVELS).map(([id, level]) => `<button class="game-choice" data-bomb-level="${id}"><strong>${level.label}</strong><small>${level.count} módulos · ${level.seconds / 60} minutos · ${level.maxErrors} errores</small></button>`).join("")}</div>` : '<div class="loading">✳ &nbsp;Esperando elección…</div>'}</div>`;
    content.querySelectorAll("[data-bomb-level]").forEach(button => button.onclick = () => {
      const level = button.dataset.bombLevel, modules = createDuel(level);
      transact(current => {
        if (current?.phase !== "bomb-setup" || current.order[0] !== uid || !LEVELS[level]) return;
        prepareBomb(current, level, modules);
        return current;
      });
    });
  } else if (["bomb-ready", "bomb-playing", "bomb-results"].includes(room.phase)) {
    renderBomb({ room, uid, content, transact, clock });
  } else if (room.phase === "discovery-setup") {
    const host = room.order[0];
    content.innerHTML = `<div class="panel center"><div class="stage-label">CARRERA DE DESCUBRIMIENTOS</div><h2>Elige la dificultad.</h2><p>${host === uid ? "La dificultad define la profundidad de las cadenas para toda la partida." : `${escapeHTML(room.players[host].name)} está eligiendo la dificultad.`}</p>${host === uid ? `<div class="game-choices">${Object.entries(DIFFICULTIES).map(([id, difficulty]) => `<button class="game-choice" data-difficulty="${id}"><strong>${difficulty.label}</strong><small>${difficulty.description}</small></button>`).join("")}</div>` : '<div class="loading">✳ &nbsp;Esperando elección…</div>'}</div>`;
    content.querySelectorAll("[data-difficulty]").forEach(button => button.onclick = () => {
      const difficulty = button.dataset.difficulty, target = chooseObjective({}, difficulty), now = Date.now();
      transact(current => {
        if (current?.phase !== "discovery-setup" || current.order[0] !== uid || !DIFFICULTIES[difficulty] || !target) return;
        startRace(current, target, now, difficulty);
        return current;
      });
    });
  } else if (room.phase === "discovery-playing" || room.phase === "discovery-results") {
    renderRace({ room, uid, content, transact, toast });
  } else if (room.phase === "category") {
    content.innerHTML = `<div class="panel center">${title}<h2>${chooser === uid ? "Elige una categoría." : "Es turno de tu compañero."}</h2><p>${chooser === uid ? "Las dos palabras de esta ronda deberán pertenecer a la categoría que elijas." : `${escapeHTML(room.players[chooser].name)} está eligiendo la categoría de esta ronda.`}</p>${chooser === uid ? `<div class="categories">${CATEGORIES.map(c => `<button class="category" data-category="${escapeHTML(c)}">${escapeHTML(c)} ↗</button>`).join("")}</div>` : '<div class="loading">✳ &nbsp;Esperando elección…</div>'}</div>`;
    content.querySelectorAll("[data-category]").forEach(button => button.onclick = () => transact(current => {
      if (current?.phase !== "category" || current.order[(current.round - 1) % 2] !== uid) return;
      current.category = button.dataset.category; current.phase = "words"; return current;
    }));
  } else if (room.phase === "words") {
    const sent = !!room.words?.[uid];
    const draft = $("secret-word")?.value || "";
    const wasFocused = document.activeElement === $("secret-word");
    content.innerHTML = `<div class="panel center">${title}<h2>${sent ? "Palabra lista." : "Una palabra para tu rival."}</h2><p>${sent ? "Espera a que tu compañero también elija su palabra." : `Escribe en secreto una palabra de la categoría ${escapeHTML(room.category)}. Tu compañero tendrá que adivinarla.`}</p>${sent ? '<div class="loading">✳ &nbsp;Esperando al otro jugador…</div>' : '<form class="word-form" id="word-form"><input id="secret-word" type="password" maxlength="20" autocomplete="off" placeholder="TU PALABRA" required><p>De 3 a 20 letras, sin espacios ni números.</p><button class="button primary" type="submit">Confirmar palabra <span>→</span></button></form>'}</div>`;
    const form = $("word-form");
    if (form) {
      $("secret-word").value = draft;
      if (wasFocused) $("secret-word").focus();
    }
    if (form) form.onsubmit = async event => {
      event.preventDefault();
      const word = $("secret-word").value.trim().toLocaleUpperCase("es").normalize("NFC");
      if (!validWord(word)) { toast("Usa entre 3 y 20 letras, sin espacios ni números."); return; }
      await transact(current => {
        if (current?.phase !== "words" || current.words?.[uid]) return;
        current.words ||= {}; current.words[uid] = word;
        if (current.order.every(id => current.words[id])) current.phase = "playing";
        return current;
      });
    };
  } else if (room.phase === "playing") {
    const word = room.words[other], guesses = room.guesses?.[uid] || "", count = errors(word, guesses), done = finished(word, guesses);
    content.innerHTML = `<div class="panel">${title}<div class="game-grid"><div>${gallows(count)}<div class="center stage-label">${count} / 6 ERRORES</div></div><div class="center"><h2>${done ? "Tu turno ha terminado." : "Descubre la palabra."}</h2><p>${done ? "Esperando a que termine tu compañero." : "Cada letra cuenta. ¡Tú puedes!"}</p><div class="word-display">${[...word].map(letter => `<span class="letter-slot">${guesses.includes(normalize(letter)) ? escapeHTML(letter) : ""}</span>`).join("")}</div><div class="keyboard">${ALPHABET.map(letter => `<button class="key ${guesses.includes(letter) ? (normalize(word).includes(letter) ? "hit" : "miss") : ""}" data-letter="${letter}" ${done || guesses.includes(letter) ? "disabled" : ""}>${letter}</button>`).join("")}</div></div></div></div>`;
    content.querySelectorAll("[data-letter]").forEach(button => button.onclick = () => guess(button.dataset.letter));
  } else if (room.phase === "results") {
    const winner = room.winner;
    content.innerHTML = `<div class="panel center">${title}<h2>${winner ? `${escapeHTML(room.players[winner].name)} gana la ronda.` : "¡Esta ronda es un empate!"}</h2><p>${winner ? "Un punto más para el marcador." : "Nadie suma puntos esta vez."}</p><div class="results">${room.order.map(id => { const target = room.order.find(x => x !== id), word = room.words[target], guesses = room.guesses?.[id] || ""; return `<div class="result-card"><small>${escapeHTML(room.players[id].name)} ADIVINABA</small><strong>${escapeHTML(word)}</strong><small>${finished(word, guesses) && errors(word, guesses) < 6 ? "Adivinó" : "No adivinó"} · ${errors(word, guesses)} errores</small></div>`; }).join("")}</div>${room.ready?.[uid] ? '<div class="loading">✳ &nbsp;Esperando al otro jugador…</div>' : '<button id="ready" class="button primary">Siguiente ronda <span>→</span></button>'}</div>`;
    if ($("ready")) $("ready").onclick = () => transact(current => {
      if (current?.phase !== "results" || current.ready?.[uid]) return;
      current.ready ||= {}; current.ready[uid] = true;
      if (current.order.every(id => current.ready[id])) {
        current.round++; current.phase = "category";
        delete current.category; delete current.words; delete current.guesses; delete current.ready; delete current.winner;
      }
      return current;
    });
  } else if (room.phase === "ended") {
    if (room.game === "imperio" || room.game === "darts") {
      content.innerHTML = `<div class="panel center"><h2>Partida finalizada.</h2><p>${escapeHTML(room.players[room.endedBy]?.name || "Un jugador")} finalizó la partida anticipadamente. No se declara un ganador.</p><button id="home-button" class="button primary">Volver al inicio →</button></div>`;
      $("home-button").onclick = () => { localStorage.removeItem("entre-letras-room"); showHome(); };
      return;
    }
    const [a,b] = room.order, difference = b ? (room.players[a].score || 0) - (room.players[b].score || 0) : 0;
    const winner = difference > 0 ? a : difference < 0 ? b : null;
    content.innerHTML = `<div class="panel center">${title}<h2>${winner ? `¡${escapeHTML(room.players[winner].name)} gana la partida!` : "La partida terminó en empate."}</h2><p>${escapeHTML(room.players[room.endedBy]?.name || "Un jugador")} finalizó la partida. Gracias por jugar juntos.</p><button id="home-button" class="button primary">Volver al inicio <span>→</span></button></div>`;
    $("home-button").onclick = () => { localStorage.removeItem("entre-letras-room"); showHome(); };
  }
}
async function guess(letter) {
  await transact(current => {
    if (current?.phase !== "playing" || !current.players?.[uid]) return;
    const other = current.order.find(id => id !== uid), word = current.words[other], guesses = current.guesses?.[uid] || "";
    if (!ALPHABET.includes(letter) || guesses.includes(letter) || finished(word, guesses)) return;
    current.guesses ||= {}; current.guesses[uid] = guesses + letter;
    if (current.order.every(id => finished(current.words[current.order.find(x => x !== id)], current.guesses[id] || ""))) {
      const winner = roundWinner(current);
      if (winner) { current.winner = winner; current.players[winner].score = (current.players[winner].score || 0) + 1; }
      current.phase = "results";
    }
    return current;
  });
}
document.addEventListener("keydown", event => {
  if (room?.phase !== "playing" || event.ctrlKey || event.metaKey || event.altKey || event.target.matches("input, textarea")) return;
  const letter = normalize(event.key);
  if (letter.length === 1 && ALPHABET.includes(letter)) guess(letter);
});

if (Object.values(firebaseConfig).some(value => !value || value === "REEMPLAZAR")) {
  $("setup-warning").innerHTML = 'Para jugar en línea, primero configura Firebase en <strong>js/firebase-config.js</strong>. Encontrarás todos los pasos en el <strong>README.md</strong>.';
  $("setup-warning").classList.remove("hidden");
  $("create").disabled = $("join").disabled = true;
} else {
  try {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    onValue(ref(db, ".info/serverTimeOffset"), snapshot => {
      const value = snapshot.val();
      serverOffset = typeof value === "number" ? value : null;
      if (room?.phase?.startsWith("bomb-") || room?.phase === "darts-ready") render();
    });
    onValue(ref(db, ".info/connected"), snapshot => {
      connected = snapshot.val() === true;
      if (room?.phase?.startsWith("bomb-") || room?.phase === "darts-ready") render();
    });
    const auth = getAuth(app);
    const credential = await signInAnonymously(auth);
    uid = credential.user.uid;
    const previous = localStorage.getItem("entre-letras-room");
    if (previous && /^[A-Z2-9]{6}$/.test(previous)) watchRoom(previous);
  } catch (error) { explainError(error); $("create").disabled = $("join").disabled = true; }
}
