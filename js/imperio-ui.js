import { BOARD, EVENTS, applyImperio, rentFor, worth } from "./imperio.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = amount => `$${Number(amount).toLocaleString("es-CO")}`;
const ownable = space => ["property", "transit", "service"].includes(space.type);
const coordinate = index => index <= 6 ? [7, 7 - index] : index <= 12 ? [13 - index, 1] : index <= 18 ? [1, index - 11] : [index - 17, 7];
const options = (g, uid) => Object.entries(g.assets || {}).filter(([, a]) => a?.owner === uid).map(([i]) => `<option value="${i}">${esc(BOARD[i].name)}</option>`).join("");

export function renderImperio({ room, uid, content, transact, toast, leave }) {
  const g = room.imperio, other = room.order.find(id => id !== uid), active = g.turn === uid;
  const name = id => esc(room.players[id]?.name || "Jugador");
  const action = async payload => {
    const version = g.version || 1;
    const ok = await transact(current => {
      if (current?.imperio?.version !== version || !applyImperio(current, uid, payload)) return;
      current.imperio.version++;
      return current;
    });
    if (!ok) toast("La acción no está disponible o la partida cambió. Revisa el estado y vuelve a intentarlo.");
  };
  if (room.phase === "imperio-results") {
    content.innerHTML = `<div class="panel center"><div class="stage-label">IMPERIO COLOMBIANO · RESULTADO</div><h2>${g.winner ? `¡${name(g.winner)} gana la partida!` : "¡La partida terminó en empate!"}</h2><p>${g.reason === "bankruptcy" ? "La partida terminó por bancarrota." : "Se alcanzó el límite de turnos."}</p><div class="results">${room.order.map(id => `<div class="result-card"><small>${name(id)}</small><strong>${money(worth(g, id))}</strong><small>PATRIMONIO FINAL</small></div>`).join("")}</div><button id="imperio-leave" class="button primary">Volver al inicio →</button></div>`;
    document.getElementById("imperio-leave").onclick = leave;
    return;
  }
  const currentSpace = BOARD[g.positions[g.turn]], pending = BOARD[g.pending];
  let panel = "";
  if (g.stage === "roll") panel = `<h3>${active ? "Es tu turno" : `Turno de ${name(g.turn)}`}</h3><p>${g.jailed[g.turn] ? "Está en detención: puede pagar $50.000 antes de lanzar o intentar salir con dobles." : "Lanza los dados para avanzar."}</p>${active ? `<button id="imp-roll" class="button primary">🎲 Lanzar dados</button> ${g.jailed[uid] ? `<button id="imp-jail" class="category" ${g.accounts[uid] < 50000 ? "disabled" : ""}>Pagar salida $50.000</button>` : ""}` : ""}`;
  if (g.stage === "buy") panel = `<h3>${esc(pending.name)} está disponible</h3><p>Precio: ${money(pending.price)} · ${pending.type === "property" ? `Alquiler base: ${money(pending.rent)}` : "Transporte o servicio"}</p>${active ? `<button id="imp-buy" class="button primary" ${g.accounts[uid] < pending.price ? "disabled" : ""}>Comprar</button> <button id="imp-auction" class="category">Iniciar subasta</button>` : `<p>Esperando la decisión de ${name(g.turn)}.</p>`}`;
  if (g.stage === "auction") {
    const a = g.auction;
    panel = `<h3>Subasta: ${esc(BOARD[a.index].name)}</h3><p>Oferta actual: ${money(a.highBid)} ${a.highBidder ? `de ${name(a.highBidder)}` : "· sin ofertas"}. Turno de ${name(a.bidder)}.</p>${a.bidder === uid ? `<form id="imp-bid-form" class="imp-form"><label>OFERTA EN PESOS (MÚLTIPLOS DE $10.000)<input type="number" id="imp-bid-value" min="${a.highBid + 10000}" max="${g.accounts[uid]}" step="10000" value="${a.highBid + 10000}" required></label><button class="button primary">Ofertar</button><button type="button" id="imp-pass" class="category">Pasar</button></form>` : ""}`;
  }
  if (g.stage === "debt") panel = `<h3>Pago pendiente</h3><p>${name(g.debt.debtor)} debe ${money(g.debt.amount)} a ${g.debt.creditor === "bank" ? "la banca" : name(g.debt.creditor)}: ${esc(g.debt.description)}.</p>${uid === g.debt.debtor ? `<p>Vende construcciones o hipoteca propiedades para reunir el dinero. La bancarrota solo está disponible si ni liquidando todo puedes pagar.</p><button id="imp-pay-debt" class="button primary" ${g.accounts[uid] < g.debt.amount ? "disabled" : ""}>Pagar deuda</button> <button id="imp-bankrupt" class="text-button">Declarar bancarrota</button>` : "<p>Esperando que el otro jugador gestione su deuda.</p>"}`;
  if (g.stage === "manage") panel = `<h3>${esc(currentSpace.name)}</h3><p>${g.dice ? `Dados: ${g.dice.join(" + ")}. ` : ""}${active ? "Puedes gestionar tus propiedades o proponer un intercambio." : `Esperando a ${name(g.turn)}.`}</p>${active ? `<button id="imp-end-turn" class="button primary">${g.extra ? "Lanzar de nuevo →" : "Terminar turno →"}</button>` : ""}`;
  if (g.stage === "offer") {
    const offer = g.offer;
    panel = `<h3>Propuesta de intercambio</h3><p>${name(offer.from)} ofrece ${offer.give >= 0 ? esc(BOARD[offer.give].name) : "ninguna propiedad"} y ${money(offer.cash)} a cambio de ${offer.want >= 0 ? esc(BOARD[offer.want].name) : "ninguna propiedad"}.</p>${offer.to === uid ? '<button id="imp-accept" class="button primary">Aceptar</button> <button id="imp-reject" class="category">Rechazar</button>' : '<p>Esperando respuesta de tu compañero.</p><button id="imp-cancel" class="text-button">Retirar oferta</button>'}`;
  }
  const manage = active && ["manage", "debt"].includes(g.stage);
  const assets = Object.entries(g.assets || {}).filter(([, a]) => a?.owner === uid);
  content.innerHTML = `<div class="panel imperio-panel"><div class="stage-label">IMPERIO COLOMBIANO · ${g.maxTurns ? `${g.turnCount} / ${g.maxTurns} TURNOS` : "PARTIDA CLÁSICA"}</div>
    <div class="imp-top"><div><h2>Tu imperio, tus decisiones.</h2><p>Turno de ${name(g.turn)} · ${g.dice ? `Últimos dados: ${g.dice.join(" + ")}` : "Sin lanzamientos"}</p></div><div class="imp-bank"><small>BANCA DIGITAL · DINERO FICTICIO</small>${room.order.map(id => `<div><span>${name(id)}${id === uid ? " (tú)" : ""}</span><strong>${money(g.accounts[id])}</strong></div>`).join("")}</div></div>
    <div class="imp-layout"><div class="imp-board-wrap"><div class="imp-board">${BOARD.map((space, i) => {
      const [row, col] = coordinate(i), owned = g.assets?.[i];
      const tokens = room.order.map((id, p) => g.positions[id] === i ? `<span class="imp-token token-${p}" title="${name(id)}">${p + 1}</span>` : "").join("");
      return `<div class="imp-space group-${esc(space.group || space.type)}" style="grid-row:${row};grid-column:${col}"><strong>${esc(space.name)}</strong><small>${ownable(space) ? money(space.price) : esc(space.type === "tax" ? money(space.amount) : "")}</small>${owned ? `<span class="imp-owner">${owned.owner === uid ? "Tuya" : "Rival"}${owned.mortgaged ? " · H" : ""}${owned.level ? ` · 🏠${owned.level}` : ""}</span>` : ""}<div>${tokens}</div></div>`;
    }).join("")}<div class="imp-board-center"><span>🇨🇴</span><strong>IMPERIO<br>COLOMBIANO</strong><small>Un país, dos imperios.</small></div></div></div>
    <div class="imp-side"><section class="imp-card imp-action">${panel}</section><section class="imp-card"><h3>Historial bancario</h3><div class="imp-log">${[...(g.log || [])].reverse().map(line => `<div>${esc(line)}</div>`).join("")}</div></section></div></div>
    <section class="imp-properties"><h3>Tus propiedades</h3><p>Hipoteca al 50 % del precio y cancela la hipoteca por el 55 %. Las construcciones se compran o venden equilibradamente dentro del grupo.</p>${assets.length ? assets.map(([index, item]) => { const s = BOARD[index]; return `<div class="imp-property"><div><strong>${esc(s.name)}</strong><small>${item.mortgaged ? "Hipotecada" : s.type === "service" ? "Alquiler depende de los dados" : `Alquiler actual: ${money(rentFor(g, Number(index)))}`}${s.type === "property" ? ` · Nivel ${item.level || 0}/5 · Construir ${money(s.build)}` : ""}</small></div>${manage ? `<div class="imp-actions">${s.type === "property" ? `<button data-op="build" data-index="${index}" ${g.stage === "debt" ? "disabled" : ""}>Construir</button><button data-op="sell" data-index="${index}">Vender mejora</button>` : ""}<button data-op="${item.mortgaged ? "unmortgage" : "mortgage"}" data-index="${index}" ${item.mortgaged && g.stage === "debt" ? "disabled" : ""}>${item.mortgaged ? "Cancelar hipoteca" : "Hipotecar"}</button></div>` : ""}</div>`; }).join("") : "<p>Aún no tienes propiedades.</p>"}</section>
    ${active && g.stage === "manage" ? `<section class="imp-card"><h3>Proponer intercambio</h3><p>Puedes ofrecer dinero, una propiedad o ambos, y solicitar hasta una propiedad. Las propiedades deben estar sin hipoteca ni construcciones en su grupo.</p><form id="imp-offer-form" class="imp-trade"><label>OFRECES<select id="imp-give"><option value="">Ninguna propiedad</option>${options(g, uid)}</select></label><label>SOLICITAS<select id="imp-want"><option value="">Ninguna propiedad</option>${options(g, other)}</select></label><label>DINERO QUE OFRECES<input id="imp-cash" type="number" min="0" step="10000" max="${g.accounts[uid]}" value="0"></label><button class="button dark">Enviar propuesta →</button></form></section>` : ""}
    <details class="imp-rules"><summary>Reglas y patrimonio</summary><p>Al pasar por salida recibes $200.000. Los dobles dan otro lanzamiento; tres dobles seguidos llevan a detención. En detención puedes pagar $50.000 antes de lanzar, sacar dobles o pagar tras tres intentos fallidos. Las propiedades hipotecadas no cobran alquiler. Los grupos completos sin hipotecas cobran doble sin construir; cada mejora aumenta la renta según su nivel. El patrimonio suma saldo, precio completo de propiedades libres, mitad del precio de propiedades hipotecadas y costo de mejoras.</p></details></div>`;
  const bind = (id, fn) => { const element = document.getElementById(id); if (element) element.onclick = fn; };
  bind("imp-roll", () => action({ type: "roll", d1: Math.floor(Math.random() * 6) + 1, d2: Math.floor(Math.random() * 6) + 1, event: Math.floor(Math.random() * EVENTS.length) }));
  bind("imp-jail", () => action({ type: "jail-pay" }));
  bind("imp-buy", () => action({ type: "buy" }));
  bind("imp-auction", () => action({ type: "auction-start" }));
  bind("imp-pass", () => action({ type: "pass" }));
  bind("imp-pay-debt", () => action({ type: "pay-debt" }));
  bind("imp-bankrupt", () => { if (confirm("¿Declarar bancarrota y terminar la partida?")) action({ type: "bankrupt" }); });
  bind("imp-end-turn", () => action({ type: "end-turn" }));
  bind("imp-accept", () => action({ type: "accept" }));
  bind("imp-reject", () => action({ type: "reject" }));
  bind("imp-cancel", () => action({ type: "cancel-offer" }));
  content.querySelectorAll("[data-op]").forEach(button => button.onclick = () => action({ type: button.dataset.op, index: button.dataset.index }));
  const bidForm = document.getElementById("imp-bid-form");
  if (bidForm) bidForm.onsubmit = event => { event.preventDefault(); action({ type: "bid", amount: document.getElementById("imp-bid-value").value }); };
  const offerForm = document.getElementById("imp-offer-form");
  if (offerForm) offerForm.onsubmit = event => { event.preventDefault(); action({ type: "offer", give: document.getElementById("imp-give").value, want: document.getElementById("imp-want").value, cash: document.getElementById("imp-cash").value }); };
}
