// Valores en pesos ficticios; reglas propias para dos jugadores.
const prop = (name, group, price, rent, build) => ({ name, type: "property", group, price, rent, build });
const transit = (name) => ({ name, type: "transit", group: "transporte", price: 200000, rent: 50000 });
const service = (name) => ({ name, type: "service", group: "servicios", price: 150000, rent: 40000 });
export const BOARD = [
  { name: "Salida", type: "start" },
  prop("La Candelaria", "Andina", 100000, 10000, 50000),
  { name: "Sorpresa", type: "event" },
  prop("Monserrate", "Andina", 120000, 12000, 50000),
  { name: "Impuesto", type: "tax", amount: 100000 },
  transit("Terminal del Norte"),
  prop("Comuna 13", "Antioquia", 140000, 15000, 60000),
  { name: "Visita", type: "jail" },
  prop("Guatapé", "Antioquia", 160000, 17000, 60000),
  service("Energía Andina"),
  { name: "Sorpresa", type: "event" },
  prop("Valle de Cocora", "Cafetera", 180000, 20000, 70000),
  { name: "Descanso", type: "rest" },
  prop("Salento", "Cafetera", 200000, 22000, 70000),
  transit("Puerto Caribe"),
  prop("Cartagena", "Caribe", 220000, 25000, 80000),
  { name: "Ciudad", type: "event" },
  prop("Santa Marta", "Caribe", 240000, 28000, 80000),
  { name: "Ve a detención", type: "gojail" },
  service("Agua Nacional"),
  prop("San Andrés", "Insular", 280000, 35000, 100000),
  transit("Aeropuerto El Dorado"),
  { name: "Impuesto", type: "tax", amount: 150000 },
  prop("Providencia", "Insular", 300000, 40000, 100000)
];
const JAIL = 7, START_BONUS = 200000, JAIL_FEE = 50000;
export const EVENTS = [
  { text: "La cosecha cafetera trae beneficios.", amount: 100000 },
  { text: "Premio por emprendimiento local.", amount: 150000 },
  { text: "Recibes ingresos por turismo.", amount: 80000 },
  { text: "Reparación de carreteras.", amount: -100000 },
  { text: "Pago de servicios de la ciudad.", amount: -50000 },
  { text: "Festival regional: gastos de organización.", amount: -80000 }
];
const ownable = space => ["property", "service", "transit"].includes(space?.type);
const fmt = n => `$${n.toLocaleString("es-CO")}`;
const playerName = (room, id) => room.players[id]?.name || "Jugador";
function log(game, message) {
  game.log ||= [];
  game.log.push(message);
  if (game.log.length > 40) game.log = game.log.slice(-40);
}
export function startImperio(room, maxTurns = 0) {
  room.game = "imperio";
  room.phase = "imperio-playing";
  room.imperio = {
    turn: room.order[0], stage: "roll", turnCount: 0, maxTurns,
    accounts: Object.fromEntries(room.order.map(id => [id, 1500000])),
    positions: Object.fromEntries(room.order.map(id => [id, 0])),
    jailed: Object.fromEntries(room.order.map(id => [id, 0])),
    assets: {}, log: ["El banco entrega $1.500.000 a cada jugador."], version: 1
  };
}
const asset = (g, index) => g.assets?.[index];
const groupIndices = group => BOARD.flatMap((space, i) => space.type === "property" && space.group === group ? [i] : []);
const groupComplete = (g, group, owner) => groupIndices(group).every(i => asset(g, i)?.owner === owner && !asset(g, i)?.mortgaged);
export function rentFor(g, index, diceTotal = 7) {
  const space = BOARD[index], owned = asset(g, index);
  if (!owned || owned.mortgaged) return 0;
  if (space.type === "transit") {
    const count = BOARD.filter((s, i) => s.type === "transit" && asset(g, i)?.owner === owned.owner && !asset(g, i)?.mortgaged).length;
    return 25000 * 2 ** (count - 1);
  }
  if (space.type === "service") {
    const count = BOARD.filter((s, i) => s.type === "service" && asset(g, i)?.owner === owned.owner && !asset(g, i)?.mortgaged).length;
    return diceTotal * (count === 2 ? 10000 : 4000);
  }
  const level = owned.level || 0;
  return level ? space.rent * [1, 5, 10, 15, 20, 30][level] : space.rent * (groupComplete(g, space.group, owned.owner) ? 2 : 1);
}
export function worth(g, uid) {
  return g.accounts[uid] + BOARD.reduce((sum, space, i) => {
    const item = asset(g, i);
    return item?.owner === uid ? sum + (item.mortgaged ? space.price / 2 : space.price) + (item.level || 0) * (space.build || 0) : sum;
  }, 0);
}
function transfer(room, from, to, amount, description) {
  const g = room.imperio;
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Monto inválido");
  if (from && g.accounts[from] < amount) {
    g.debt = { debtor: from, creditor: to || "bank", amount, description };
    g.stage = "debt";
    log(g, `${playerName(room, from)} debe ${fmt(amount)}: ${description}.`);
    return false;
  }
  if (from) g.accounts[from] -= amount;
  if (to) g.accounts[to] += amount;
  log(g, `${description}: ${from ? playerName(room, from) : "Banco"} → ${to ? playerName(room, to) : "Banco"} ${fmt(amount)}.`);
  return true;
}
function land(room, diceTotal, eventIndex) {
  const g = room.imperio, id = g.turn, index = g.positions[id], space = BOARD[index];
  log(g, `${playerName(room, id)} llega a ${space.name}.`);
  g.stage = "manage";
  if (ownable(space)) {
    const item = asset(g, index);
    if (!item) { g.stage = "buy"; g.pending = index; return; }
    if (item.owner !== id && !item.mortgaged) transfer(room, id, item.owner, rentFor(g, index, diceTotal), `Alquiler de ${space.name}`);
  } else if (space.type === "tax") transfer(room, id, null, space.amount, "Impuesto");
  else if (space.type === "gojail") {
    g.positions[id] = JAIL; g.jailed[id] = 1; g.extra = false; g.doubles = 0;
    log(g, `${playerName(room, id)} va a detención.`);
  } else if (space.type === "event") {
    const event = EVENTS[eventIndex]; log(g, event.text);
    if (event.amount < 0) transfer(room, id, null, -event.amount, event.text);
    else transfer(room, null, id, event.amount, event.text);
  }
}
function finishGame(room, winner, reason) {
  const g = room.imperio;
  g.winner = winner || ""; g.reason = reason; g.stage = "finished";
  room.phase = "imperio-results";
}
export function applyImperio(room, uid, action) {
  const g = room.imperio;
  if (room.phase !== "imperio-playing" || !g || !room.order.includes(uid)) return false;
  const active = uid === g.turn, other = room.order.find(id => id !== uid);
  const spaceIndex = Number(action.index), space = BOARD[spaceIndex], owned = asset(g, spaceIndex);
  if (action.type === "roll") {
    if (!active || g.stage !== "roll" || !Number.isInteger(action.d1) || !Number.isInteger(action.d2) || action.d1 < 1 || action.d1 > 6 || action.d2 < 1 || action.d2 > 6 || !Number.isInteger(action.event) || !EVENTS[action.event]) return false;
    const doubles = action.d1 === action.d2, total = action.d1 + action.d2;
    g.dice = [action.d1, action.d2]; g.extra = doubles; g.doubles = doubles ? (g.doubles || 0) + 1 : 0;
    log(g, `${playerName(room, uid)} lanza ${action.d1} + ${action.d2}.`);
    if (g.jailed[uid]) {
      if (!doubles) {
        g.jailed[uid]++; g.extra = false; g.doubles = 0;
        if (g.jailed[uid] > 3) { g.jailed[uid] = 0; g.stage = "manage"; transfer(room, uid, null, JAIL_FEE, "Salida obligatoria de detención"); }
        else { g.stage = "manage"; log(g, "No hubo dobles; continúa en detención."); }
        return true;
      }
      g.jailed[uid] = 0; g.extra = false; g.doubles = 0; log(g, "Sale de detención con dobles.");
    } else if (g.doubles >= 3) {
      g.positions[uid] = JAIL; g.jailed[uid] = 1; g.extra = false; g.doubles = 0; g.stage = "manage";
      log(g, "Tres dobles consecutivos: va a detención."); return true;
    }
    const old = g.positions[uid], position = (old + total) % BOARD.length;
    if (old + total >= BOARD.length) transfer(room, null, uid, START_BONUS, "Paso por salida");
    g.positions[uid] = position; land(room, total, action.event);
    return true;
  }
  if (action.type === "jail-pay") {
    if (!active || g.stage !== "roll" || !g.jailed[uid] || g.accounts[uid] < JAIL_FEE) return false;
    transfer(room, uid, null, JAIL_FEE, "Salida de detención"); g.jailed[uid] = 0; return true;
  }
  if (action.type === "buy") {
    if (!active || g.stage !== "buy" || asset(g, g.pending) || g.accounts[uid] < BOARD[g.pending].price) return false;
    const index = g.pending, target = BOARD[index];
    transfer(room, uid, null, target.price, `Compra de ${target.name}`);
    g.assets ||= {}; g.assets[index] = { owner: uid, level: 0 }; delete g.pending; g.stage = "manage"; return true;
  }
  if (action.type === "auction-start") {
    if (!active || g.stage !== "buy") return false;
    g.auction = { index: g.pending, bidder: uid, highBid: 0, highBidder: "", passes: 0 }; delete g.pending; g.stage = "auction"; return true;
  }
  if (action.type === "bid") {
    const auction = g.auction, amount = Number(action.amount);
    if (g.stage !== "auction" || auction?.bidder !== uid || !Number.isSafeInteger(amount) || amount < auction.highBid + 10000 || amount % 10000 || amount > g.accounts[uid]) return false;
    auction.highBid = amount; auction.highBidder = uid; auction.bidder = other; auction.passes = 0;
    log(g, `${playerName(room, uid)} ofrece ${fmt(amount)} por ${BOARD[auction.index].name}.`); return true;
  }
  if (action.type === "pass") {
    const auction = g.auction;
    if (g.stage !== "auction" || auction?.bidder !== uid) return false;
    if (!auction.highBidder && !auction.passes) {
      auction.passes = 1; auction.bidder = other;
      log(g, `${playerName(room, uid)} pasa en la subasta.`); return true;
    }
    if (auction.highBidder) {
      transfer(room, auction.highBidder, null, auction.highBid, `Subasta de ${BOARD[auction.index].name}`);
      g.assets ||= {}; g.assets[auction.index] = { owner: auction.highBidder, level: 0 };
    } else log(g, `${playerName(room, uid)} pasa. ${BOARD[auction.index].name} queda sin vender.`);
    delete g.auction; g.stage = "manage"; return true;
  }
  if (["build", "sell", "mortgage", "unmortgage"].includes(action.type)) {
    if (!active || !["manage", "debt"].includes(g.stage) || !space || owned?.owner !== uid) return false;
    const group = space.type === "property" ? groupIndices(space.group) : [];
    const levels = group.map(i => asset(g, i)?.level || 0);
    if (action.type === "build") {
      if (g.stage !== "manage" || space.type !== "property" || !groupComplete(g, space.group, uid) || owned.level >= 5 || owned.level !== Math.min(...levels) || g.accounts[uid] < space.build) return false;
      transfer(room, uid, null, space.build, `Construcción en ${space.name}`); owned.level = (owned.level || 0) + 1;
    } else if (action.type === "sell") {
      if (space.type !== "property" || !owned.level || owned.level !== Math.max(...levels)) return false;
      owned.level--; transfer(room, null, uid, Math.floor(space.build / 2), `Venta de construcción en ${space.name}`);
    } else if (action.type === "mortgage") {
      if (owned.mortgaged || levels.some(level => level > 0)) return false;
      owned.mortgaged = true; transfer(room, null, uid, space.price / 2, `Hipoteca de ${space.name}`);
    } else {
      const cost = Math.ceil(space.price * 0.55);
      if (g.stage !== "manage" || !owned.mortgaged || g.accounts[uid] < cost) return false;
      transfer(room, uid, null, cost, `Cancelar hipoteca de ${space.name}`); owned.mortgaged = false;
    }
    return true;
  }
  if (action.type === "pay-debt") {
    const debt = g.debt;
    if (g.stage !== "debt" || debt?.debtor !== uid || g.accounts[uid] < debt.amount) return false;
    delete g.debt; g.stage = "manage"; transfer(room, uid, debt.creditor === "bank" ? null : debt.creditor, debt.amount, debt.description); return true;
  }
  if (action.type === "bankrupt") {
    const debt = g.debt;
    if (g.stage !== "debt" || debt?.debtor !== uid) return false;
    const available = g.accounts[uid] + BOARD.reduce((sum, s, i) => {
      const item = asset(g, i);
      return item?.owner === uid ? sum + (item.level || 0) * (s.build || 0) / 2 + (item.mortgaged ? 0 : s.price / 2) : sum;
    }, 0);
    if (available >= debt.amount) return false;
    const creditor = debt.creditor === "bank" ? null : debt.creditor;
    const improvements = BOARD.reduce((sum, s, i) => asset(g, i)?.owner === uid ? sum + (asset(g, i).level || 0) * (s.build || 0) / 2 : sum, 0);
    if (creditor) g.accounts[creditor] += g.accounts[uid] + improvements;
    g.accounts[uid] = 0;
    for (const [i, item] of Object.entries(g.assets || {})) if (item?.owner === uid) {
      if (creditor) { item.owner = creditor; item.level = 0; }
      else delete g.assets[i];
    }
    log(g, `${playerName(room, uid)} entra en bancarrota.`); delete g.debt; finishGame(room, other, "bankruptcy"); return true;
  }
  if (action.type === "offer") {
    const give = action.give === "" ? null : Number(action.give), want = action.want === "" ? null : Number(action.want);
    const cash = Number(action.cash);
    if (!active || g.stage !== "manage" || !Number.isSafeInteger(cash) || cash < 0 || cash > g.accounts[uid] || cash % 10000 ||
      (give === null && want === null && !cash) || (give !== null && (asset(g, give)?.owner !== uid || asset(g, give)?.mortgaged || (BOARD[give].type === "property" && groupIndices(BOARD[give].group).some(i => asset(g, i)?.level)))) ||
      (want !== null && (asset(g, want)?.owner !== other || asset(g, want)?.mortgaged || (BOARD[want].type === "property" && groupIndices(BOARD[want].group).some(i => asset(g, i)?.level))))) return false;
    g.offer = { from: uid, to: other, give: give === null ? -1 : give, want: want === null ? -1 : want, cash }; g.stage = "offer"; return true;
  }
  if (action.type === "accept" || action.type === "reject") {
    const offer = g.offer;
    if (g.stage !== "offer" || offer?.to !== uid) return false;
    if (action.type === "accept") {
      if (offer.give >= 0) g.assets[offer.give].owner = uid;
      if (offer.want >= 0) g.assets[offer.want].owner = offer.from;
      if (offer.cash) transfer(room, offer.from, uid, offer.cash, "Intercambio");
      log(g, `${playerName(room, uid)} acepta el intercambio.`);
    } else log(g, `${playerName(room, uid)} rechaza el intercambio.`);
    delete g.offer; g.stage = "manage"; return true;
  }
  if (action.type === "cancel-offer") {
    if (g.stage !== "offer" || g.offer?.from !== uid) return false;
    delete g.offer; g.stage = "manage"; log(g, `${playerName(room, uid)} retiró la oferta.`); return true;
  }
  if (action.type === "end-turn") {
    if (!active || g.stage !== "manage") return false;
    if (g.extra) { g.extra = false; g.stage = "roll"; log(g, "Dobles: vuelve a lanzar."); return true; }
    g.turnCount++; g.doubles = 0;
    if (g.maxTurns && g.turnCount >= g.maxTurns) {
      const [a, b] = room.order, diff = worth(g, a) - worth(g, b);
      finishGame(room, diff > 0 ? a : diff < 0 ? b : "", "limit"); return true;
    }
    g.turn = other; g.stage = "roll"; return true;
  }
  return false;
}
