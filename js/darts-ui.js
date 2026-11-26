import { WIDTH, HEIGHT, OBSTACLES, CLASSES, createMatch, advanceMatch } from "./darts-game.js";

let cleanup = null;
export function stopDarts() { if (cleanup) cleanup(); cleanup = null; }
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function renderDartsReady({ room, uid, content, transact, clock }) {
  const data = room.darts, host = room.order[0], ready = !!data.ready?.[uid];
  content.innerHTML = `<div class="panel center"><div class="stage-label">DUELO DE DARDOS</div><h2>Elige tu clase.</h2><p>W / S: avanzar y retroceder · A / D: girar · Espacio: disparar · E: habilidad. Recoge tu dardo después de fallar.</p><p>Objetivo: ${data.target ? `${data.target} puntos` : "sin límite"} · Potenciadores: ${data.powerups ? "activados" : "desactivados"}.</p><div class="game-choices"><button class="game-choice" data-class="explorador" ${ready ? "disabled" : ""}><span>🏃</span><strong>Explorador</strong><small>Impulso corto para escapar o acercarte. Recarga: 7 s.</small></button><button class="game-choice" data-class="guardian" ${ready ? "disabled" : ""}><span>🛡️</span><strong>Guardián</strong><small>Escudo de 2,5 s que bloquea un impacto. Recarga: 12 s.</small></button></div><p>${ready ? "Clase confirmada. Esperando a tu compañero…" : !clock.available() ? "Esperando conexión a Firebase…" : "Selecciona una clase para confirmar que estás listo."}</p><p class="loading">El anfitrión (${esc(room.players[host].name)}) debe mantener la ventana activa durante el combate.</p></div>`;
  content.querySelectorAll("[data-class]").forEach(button => button.onclick = () => {
    const choice = button.dataset.class, session = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    transact(current => {
      if (!clock.available() || current?.phase !== "darts-ready" || current.darts.ready?.[uid] || !CLASSES[choice]) return;
      current.darts.classes ||= {}; current.darts.ready ||= {};
      current.darts.classes[uid] = choice; current.darts.ready[uid] = true;
      if (current.order.every(id => current.darts.ready[id])) { current.darts.session = session; current.phase = "darts-playing"; }
      return current;
    });
  });
}

export function startDarts({ room, uid, content, transact, clock, dbApi, db, code, toast }) {
  stopDarts();
  const { ref, onValue, set, remove, onDisconnect, serverTimestamp, runTransaction } = dbApi;
  const order = room.order, host = order[0], session = room.darts.session, base = `rooms/${code}/dartLive/${session}`;
  const node = suffix => ref(db, `${base}/${suffix}`);
  const presenceRef = node(`presence/${uid}`), inputRef = node(`inputs/${uid}`);
  const input = { forward: false, back: false, left: false, right: false, shotSeq: 0, skillSeq: 0 };
  let peers = {}, inputs = {}, state = null, local = null, lastFrame = performance.now(), lastSnapshot = 0, writeBusy = false, inputBusy = false, inputDirty = true, alive = true, finalSnapshotSent = false, sound = false, seeded = false;
  let animation, heartbeat, inputTimer, visuals = {}, visualsRound = 0;
  const settings = { target: room.darts.target, powerups: room.darts.powerups };
  content.innerHTML = `<div class="panel darts-panel"><div class="darts-heading"><div><div class="stage-label">DUELO DE DARDOS</div><h2>Entra a la arena.</h2></div><button id="dart-sound" class="category">🔇 Sonido desactivado</button></div><div id="dart-status" class="darts-status" aria-live="polite">Conectando a la arena…</div><div class="darts-canvas-wrap"><canvas id="dart-canvas" width="${WIDTH}" height="${HEIGHT}" aria-label="Arena de duelo de dardos"></canvas></div><div class="darts-controls"><strong>W / S</strong> mover · <strong>A / D</strong> girar · <strong>ESPACIO</strong> lanzar · <strong>E</strong> habilidad · Toca tu dardo para recogerlo</div><div id="dart-result" class="hidden darts-result"></div></div>`;
  const canvas = document.getElementById("dart-canvas"), ctx = canvas.getContext("2d");
  const status = document.getElementById("dart-status"), result = document.getElementById("dart-result");
  const soundButton = document.getElementById("dart-sound");
  let audio, lastRound = 1;
  soundButton.onclick = () => {
    sound = !sound; soundButton.textContent = sound ? "🔊 Sonido activado" : "🔇 Sonido desactivado";
    if (sound && !audio) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
    if (sound) audio?.resume();
    soundButton.blur();
  };
  function beep() {
    if (!sound || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.frequency.value = 480; gain.gain.setValueAtTime(.05, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .15);
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + .15);
  }
  const activeWindow = () => document.visibilityState === "visible" && document.hasFocus() && clock.available();
  async function pulse() {
    if (!alive || !clock.available()) return;
    try { await set(presenceRef, { active: activeWindow(), ts: serverTimestamp() }); } catch (error) { console.error(error); }
  }
  async function sendInput(force = false) {
    if (!alive || state?.phase === "finished" || !clock.available() || inputBusy || (!inputDirty && !force)) return;
    inputBusy = true; inputDirty = false;
    try { await set(inputRef, { ...input, ts: serverTimestamp() }); }
    catch (error) { inputDirty = true; console.error(error); }
    finally { inputBusy = false; }
  }
  function clearKeys() { input.forward = input.back = input.left = input.right = false; inputDirty = true; sendInput(true); }
  function keydown(event) {
    if (!alive || !state || state.phase !== "playing" || event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(event.target.tagName)) return;
    const map = { KeyW: "forward", KeyS: "back", KeyA: "left", KeyD: "right" }, field = map[event.code];
    if (!field && event.code !== "Space" && event.code !== "KeyE") return;
    event.preventDefault();
    const view = uid === host ? local : state;
    if (!view || view.delay > 0 || view.paused || !connectedPlayers()) return;
    if (field) input[field] = true;
    else if (!event.repeat) { if (event.code === "Space") input.shotSeq++; else input.skillSeq++; }
    inputDirty = true; sendInput();
  }
  function keyup(event) {
    const field = { KeyW: "forward", KeyS: "back", KeyA: "left", KeyD: "right" }[event.code];
    if (field) { input[field] = false; inputDirty = true; sendInput(); }
  }
  function blur() { clearKeys(); pulse(); }
  function focus() { pulse(); }
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", blur);
  window.addEventListener("focus", focus);
  document.addEventListener("visibilitychange", blur);
  const unsub = [
    onValue(node("presence"), snapshot => { peers = snapshot.val() || {}; }),
    onValue(node("inputs"), snapshot => { inputs = snapshot.val() || {}; }),
    onValue(node("state"), snapshot => {
      const incoming = snapshot.val();
      if (!incoming || incoming.session !== session) return;
      state = incoming;
      if (!seeded && incoming.players?.[uid]) {
        input.shotSeq = incoming.players[uid].shotSeq || 0;
        input.skillSeq = incoming.players[uid].skillSeq || 0;
        seeded = true; inputDirty = true;
      }
      if (uid === host && !local) local = structuredClone(incoming);
      if (incoming.round !== lastRound || incoming.phase === "finished") {
        if (incoming.round !== lastRound) beep();
        lastRound = incoming.round;
      }
    })
  ];
  onDisconnect(presenceRef).remove().then(() => pulse()).catch(console.error);
  heartbeat = setInterval(pulse, 1000);
  inputTimer = setInterval(() => sendInput(true), 120);
  if (uid === host) {
    const initial = createMatch(order, settings, room.darts.classes, session);
    runTransaction(node("state"), current => current === null ? initial : undefined, { applyLocally: false }).catch(error => { console.error(error); toast("No se pudo iniciar la arena."); });
  }
  function connectedPlayers() {
    const now = clock.now();
    return clock.available() && order.every(id => peers[id]?.active && typeof peers[id].ts === "number" && now - peers[id].ts < 4000 && now - peers[id].ts > -5000);
  }
  async function publish() {
    if (!alive || !local || writeBusy || !clock.available()) return;
    writeBusy = true;
    const snapshot = structuredClone(local);
    try { await set(node("state"), snapshot); if (snapshot.phase === "finished") finalSnapshotSent = true; }
    catch (error) { console.error(error); }
    finally { writeBusy = false; }
  }
  function draw(view, paused) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#121c1a"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.strokeStyle = "#263c32"; ctx.lineWidth = 2;
    for (let x = 40; x < WIDTH; x += 40) { ctx.beginPath(); ctx.moveTo(x, 25); ctx.lineTo(x, HEIGHT - 25); ctx.stroke(); }
    for (let y = 40; y < HEIGHT; y += 40) { ctx.beginPath(); ctx.moveTo(25, y); ctx.lineTo(WIDTH - 25, y); ctx.stroke(); }
    ctx.strokeStyle = "#97ad7c"; ctx.lineWidth = 4; ctx.strokeRect(25, 25, WIDTH - 50, HEIGHT - 50);
    for (const r of OBSTACLES) { ctx.fillStyle = "#63775e"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = "#a5b998"; ctx.strokeRect(r.x, r.y, r.w, r.h); }
    if (!view) return;
    if (visualsRound !== view.round) { visuals = {}; visualsRound = view.round; }
    if (view.power) { ctx.fillStyle = "#ead37e"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.fillText(({ speed: "⚡", recall: "↩", shield: "✚" })[view.power.type], view.power.x, view.power.y + 7); }
    for (const id of order) {
      const actual = view.players[id], dart = view.darts?.[id], color = id === order[0] ? "#f18770" : "#7cb9d4";
      if (!visuals[id]) visuals[id] = { x: actual.x, y: actual.y };
      const visual = visuals[id], blend = uid === host ? 1 : .22;
      visual.x += (actual.x - visual.x) * blend; visual.y += (actual.y - visual.y) * blend;
      const p = { ...actual, x: visual.x, y: visual.y };
      if (dart) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(dart.x, dart.y, 6, 0, 7); ctx.fill(); }
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, 7); ctx.fill();
      ctx.strokeStyle = p.shield > 0 ? "#e4e98d" : p.invulnerable > 0 ? "#fff" : "#26382e"; ctx.lineWidth = p.shield > 0 ? 5 : 2; ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.angle) * 25, p.y + Math.sin(p.angle) * 25); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 12px sans-serif";
      ctx.fillText(`${room.players[id].name}${id === uid ? " (tú)" : ""}`, p.x, p.y - 28);
      ctx.fillText(p.ammo ? "●" : "○", p.x, p.y + 31);
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 24px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${view.players[order[0]].score}  :  ${view.players[order[1]].score}`, WIDTH / 2, 55);
    const me = view.players[uid]; ctx.font = "14px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`${CLASSES[me.className]} · Habilidad: ${me.cooldown > 0 ? `${Math.ceil(me.cooldown)} s` : "lista"} · Dardo: ${me.ammo ? "listo" : view.darts?.[uid]?.flying ? "en vuelo" : "recógelo"}`, 42, HEIGHT - 40);
    if (paused || view.delay > 0 || view.phase === "finished") {
      ctx.fillStyle = "rgba(9,17,14,.68)"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#fff"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(view.phase === "finished" ? "¡PARTIDA TERMINADA!" : paused ? "PARTIDA EN PAUSA" : String(Math.ceil(view.delay)), WIDTH / 2, HEIGHT / 2);
      if (!paused && view.phase === "playing" && view.delay > 0 && view.lastWinner) {
        ctx.font = "18px sans-serif";
        ctx.fillText(`Punto para ${room.players[view.lastWinner].name}`, WIDTH / 2, HEIGHT / 2 + 40);
      }
    }
  }
  let shownFinished = false;
  function frame(now) {
    if (!alive) return;
    const dt = Math.min((now - lastFrame) / 1000, .1); lastFrame = now;
    const connected = connectedPlayers();
    if (uid === host && local && local.phase === "playing") {
      local.paused = !connected;
      if (connected) {
        const cleanInputs = Object.fromEntries(order.map(id => {
          const value = inputs[id] || {};
          return [id, typeof value.ts === "number" && clock.now() - value.ts < 2000 ? value : { shotSeq: local.players[id].shotSeq, skillSeq: local.players[id].skillSeq }];
        }));
        advanceMatch(local, cleanInputs, order, dt);
      }
    }
    if (uid === host && local && clock.available() && now - lastSnapshot > 120 && (local.phase === "playing" || !finalSnapshotSent)) {
      lastSnapshot = now; publish();
    }
    const view = uid === host ? local : state;
    const paused = !connected || !!view?.paused;
    status.textContent = view?.phase === "finished" ? "Duelo terminado · Pueden pedir revancha." : !clock.available() ? "Sin conexión a Firebase. Esperando…" : paused ? "Pausado: ambos jugadores deben estar conectados y con la ventana activa." : "Partida en curso · El anfitrión calcula los impactos.";
    draw(view, paused);
    if (view?.phase === "finished" && (uid !== host || finalSnapshotSent) && !shownFinished) {
      shownFinished = true;
      result.classList.remove("hidden");
      result.innerHTML = `<h3>¡${esc(room.players[view.winner].name)} gana el duelo!</h3><p>${esc(room.players[order[0]].name)} ${view.players[order[0]].score} : ${view.players[order[1]].score} ${esc(room.players[order[1]].name)}</p><button id="dart-rematch" class="button primary">Pedir revancha →</button><p id="dart-rematch-status"></p>`;
      document.getElementById("dart-rematch").onclick = () => transact(current => {
        if (current?.phase !== "darts-playing" || current.darts.session !== session || current.darts.rematch?.[uid]) return;
        current.darts.rematch ||= {}; current.darts.rematch[uid] = true;
        if (current.order.every(id => current.darts.rematch[id])) {
          delete current.darts.ready; delete current.darts.classes; delete current.darts.rematch; delete current.darts.session;
          delete current.dartLive;
          current.phase = "darts-ready";
        }
        return current;
      }).then(ok => { if (ok && alive) { document.getElementById("dart-rematch").disabled = true; document.getElementById("dart-rematch-status").textContent = "Esperando al otro jugador…"; } });
    }
    animation = requestAnimationFrame(frame);
  }
  animation = requestAnimationFrame(frame);
  cleanup = () => {
    alive = false; cancelAnimationFrame(animation); clearInterval(heartbeat); clearInterval(inputTimer);
    window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup);
    window.removeEventListener("blur", blur); window.removeEventListener("focus", focus); document.removeEventListener("visibilitychange", blur);
    unsub.forEach(fn => fn()); audio?.close(); onDisconnect(presenceRef).cancel().catch(console.error);
    remove(presenceRef).catch(console.error);
  };
}
