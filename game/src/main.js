// Emberbound Reliquary — orchestration: screens, input, meta-progression,
// effects. Rules live in logic.js, content in data.js, drawing in render.js.

import { W, H, draw } from './render.js';
import {
  newRun, startCombat, playCard, endTurn, finishCombat, availableNodes, nodeById,
  advanceAfterNode, makeShop, restHealAmount, pickEvent, applyEventChoice,
  gainRelic, randomRelic, mkCard, runScore, cardChoices,
} from './logic.js';
import { CARD_BY_ID, RELIC_BY_ID, resolveCard } from './data.js';
import { dailySeed } from './random.js';
import { initAudio, setMuted, sfx, startMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// ---------- meta-progression (localStorage) ----------
const META_KEY = 'emberbound-reliquary-meta-v1';
function loadMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY));
    if (m && typeof m === 'object') return { runs: 0, wins: 0, bestFloor: 0, bestScore: 0, ascensionUnlocked: 0, unlocked: [], history: [], muted: false, ...m };
  } catch { /* fresh meta */ }
  return { runs: 0, wins: 0, bestFloor: 0, bestScore: 0, ascensionUnlocked: 0, unlocked: [], history: [], muted: false };
}
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(G.meta)); } catch { /* private mode */ } }

const G = {
  screen: 'title', overlay: null, picker: null, run: null, combat: null,
  reward: null, shop: null, event: null, eventResult: null, restHeal: 0,
  meta: loadMeta(), ascension: 0, seedLabel: params.get('seed') || `ember-${Math.floor(Math.random() * 90000 + 10000)}`,
  mouse: { x: -99, y: -99 }, hoverCard: null, selectedCard: null,
  regions: [], particles: [], floaters: [], flash: new Map(), lunge: new Map(),
  shake: 0, time: 0, message: '', finalScore: 0, unlockNote: '', muted: false,
  pendingNode: null, deckScroll: 0, busy: false,
};
G.muted = !!G.meta.muted;
setMuted(G.muted);
const announce = (s) => { if (statusEl) statusEl.textContent = s; };

// ---------- effects ----------
function burst(x, y, color, n = 16, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 3.4, life: 0.9, color });
  }
}
function floater(x, y, text, color = '#ffd97a', size = 26) {
  G.floaters.push({ x, y, text, color, size, life: 1.25 });
}
function enemyXY(e) {
  const i = G.combat.enemies.indexOf(e);
  const pos = G.combat.enemyPos?.[i];
  return pos ? { x: pos.x, y: pos.y } : { x: 880, y: 385 };
}
function applyEvents(events) {
  for (const ev of events) {
    if (ev.t === 'dmg' || ev.t === 'emberTick' || ev.t === 'thorns') {
      const { x, y } = enemyXY(ev.who);
      G.flash.set(ev.who, G.time + 0.16);
      floater(x + (Math.random() - 0.5) * 50, y - 70, ev.amt > 0 ? `-${ev.amt}` : 'Blocked', ev.t === 'emberTick' ? '#ff9a4d' : '#ff6a4d', ev.amt >= 14 ? 36 : 27);
      burst(x, y - 20, ev.t === 'emberTick' ? '#ff8a3d' : '#ffb45e', ev.amt >= 14 ? 26 : 14);
      if (ev.amt >= 14) G.shake = Math.max(G.shake, 0.55);
      sfx.attack();
    } else if (ev.t === 'kill') {
      const { x, y } = enemyXY(ev.who);
      burst(x, y, '#ffd97a', 42, 240); floater(x, y - 90, 'SLAIN', '#ffe9c9', 30); sfx.death();
    } else if (ev.t === 'playerDmg') {
      G.lunge.set(ev.who, G.time + 0.32);
      if (ev.amt > 0) { floater(215, 280, `-${ev.amt}`, '#ff6a4d', 30); G.shake = Math.max(G.shake, 0.4); sfx.hurt(); }
      else { floater(215, 280, 'Blocked', '#8ad8ff', 22); sfx.block(); }
    } else if (ev.t === 'block') { floater(215, 300, `+${ev.amt} Block`, '#8ad8ff', 23); sfx.block(); }
    else if (ev.t === 'heal') { floater(215, 290, `+${ev.amt} HP`, '#aef2b0', 25); sfx.heal(); }
    else if (ev.t === 'selfDmg') floater(215, 300, `-${ev.amt}`, '#ff9a8a', 22);
    else if (ev.t === 'status') { const { x, y } = enemyXY(ev.who); floater(x, y - 118, ev.text, '#c9a0e8', 19); }
    else if (ev.t === 'playerStatus') floater(215, 250, ev.text, '#c9a0e8', 20);
    else if (ev.t === 'enemyBlock') { const { x, y } = enemyXY(ev.who); floater(x, y - 100, `+${ev.amt} Block`, '#8ad8ff', 20); }
    else if (ev.t === 'phase') { const { x, y } = enemyXY(ev.who); floater(x, y - 160, 'ENRAGED!', '#ff5a3c', 34); G.shake = 0.8; sfx.ember(); }
    else if (ev.t === 'draw') sfx.card();
    else if (ev.t === 'energy') floater(92, 596, `+${ev.amt} Energy`, '#ffd97a', 20);
  }
}

// ---------- run flow ----------
function startRun(seed, daily = false) {
  G.run = newRun(seed, { ascension: G.ascension, unlocked: G.meta.unlocked, daily });
  G.combat = null; G.selectedCard = null; G.message = '';
  G.screen = 'map';
  announce(`Run started. Seed ${seed}. Choose a node on the map.`);
  sfx.relic();
}
function enterNode(node) {
  const run = G.run;
  G.pendingNode = node; G.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    G.combat = startCombat(run, node);
    G.screen = 'combat'; G.selectedCard = null;
    announce(`Combat: ${G.combat.enemies.map((e) => e.name).join(', ')}. Your turn.`);
    sfx.turn();
  } else if (node.type === 'rest') { G.restHeal = restHealAmount(run); G.screen = 'rest'; }
  else if (node.type === 'shop') { G.shop = makeShop(run); G.screen = 'shop'; }
  else if (node.type === 'event') { G.event = pickEvent(run); G.eventResult = null; G.screen = 'event'; }
  else if (node.type === 'treasure') {
    const relicId = randomRelic(run);
    const gold = run.rng.int(30, 55);
    run.gold += gold;
    if (relicId) gainRelic(run, relicId);
    G.reward = { gold, choices: cardChoices(run), relicId, relicName: relicId ? RELIC_BY_ID[relicId].name : null, title: 'Treasure!' };
    G.screen = 'reward'; sfx.gold();
  }
}
function afterNode() {
  const run = G.run, node = G.pendingNode;
  G.pendingNode = null; G.combat = null; G.reward = null; G.shop = null; G.event = null;
  if (run.over) return endRun();
  const step = advanceAfterNode(run, node);
  if (step === 'victory') return endRun();
  G.screen = 'map';
  G.message = step === 'nextAct' ? `Act ${run.act} — you recover some strength as you descend.` : '';
  announce(G.message || 'Back to the map. Choose the next node.');
}
function endRun() {
  const run = G.run;
  G.finalScore = runScore(run);
  const m = G.meta;
  m.runs++; if (run.won) m.wins++;
  m.bestFloor = Math.max(m.bestFloor, run.floor);
  m.bestScore = Math.max(m.bestScore, G.finalScore);
  const notes = [];
  const unlock = (id, label) => { if (!m.unlocked.includes(id)) { m.unlocked.push(id); notes.push(label); } };
  if (m.runs >= 1) unlock('tidereaver', 'Tide Reaver card');
  if (run.floor >= 16) unlock('starfall', 'Starfall card');
  if (run.won) {
    unlock('embercrown', 'Ember Crown card');
    unlock('sunrelic', 'Sun Relic');
    if (m.ascensionUnlocked < 3) { m.ascensionUnlocked++; notes.push(`Ascension ${m.ascensionUnlocked}`); }
  }
  G.unlockNote = notes.length ? `Unlocked: ${notes.join(' · ')}` : '';
  m.history.push({ won: run.won, floor: run.floor, score: G.finalScore, seed: run.seed });
  if (m.history.length > 12) m.history = m.history.slice(-12);
  saveMeta();
  G.screen = 'end';
  if (run.won) sfx.victory(); else sfx.defeat();
  announce(run.won ? 'Victory! The Ember Deep is relit.' : 'The lantern goes out. Run over.');
}
function combatWon() {
  const reward = finishCombat(G.run, G.combat);
  if (reward.relic) gainRelic(G.run, reward.relic);
  G.reward = {
    gold: reward.gold, choices: reward.choices, relicId: reward.relic,
    relicName: reward.relic ? RELIC_BY_ID[reward.relic].name : null,
    title: G.combat.nodeType === 'boss' ? 'Boss Felled!' : G.combat.nodeType === 'elite' ? 'Elite Felled!' : 'Victory!',
  };
  G.screen = 'reward';
  sfx.gold(); if (reward.relic) setTimeout(() => sfx.relic(), 250);
  announce(`Victory. ${reward.gold} gold. Choose a card or skip.`);
}

// ---------- actions ----------
function tryPlayCard(i, targetIdx = null) {
  const combat = G.combat;
  const inst = combat.hand[i];
  if (!inst) return;
  const card = resolveCard(inst);
  if (card.cost > combat.player.energy) { G.message = 'Not enough Energy.'; return; }
  if (card.target === 'enemy' && targetIdx === null) {
    if (combat.enemies.filter((e) => e.alive).length === 1) targetIdx = combat.enemies.findIndex((e) => e.alive);
    else { G.selectedCard = G.selectedCard === i ? null : i; sfx.click(); return; }
  }
  const res = playCard(G.run, combat, i, targetIdx ?? 0);
  G.selectedCard = null; G.hoverCard = null;
  if (!res.ok) { G.message = res.reason; return; }
  G.message = '';
  sfx.card();
  applyEvents(res.events);
  if (combat.over) setTimeout(() => (combat.won ? combatWon() : endRun()), 650);
}
function doEndTurn() {
  if (!G.combat || G.combat.over || G.busy) return;
  G.selectedCard = null; G.busy = true;
  sfx.turn();
  const events = endTurn(G.run, G.combat);
  applyEvents(events);
  setTimeout(() => {
    G.busy = false;
    if (G.combat?.over) (G.combat.won ? combatWon() : endRun());
    else announce(`Turn ${G.combat.turn}. Energy ${G.combat.player.energy}.`);
  }, 420);
}

const actions = {
  newRun: () => startRun(G.seedLabel),
  dailyRun: () => { G.seedLabel = dailySeed(); startRun(G.seedLabel, true); },
  rerollSeed: () => { G.seedLabel = `ember-${Math.floor(Math.random() * 90000 + 10000)}`; sfx.click(); },
  title: () => { G.screen = 'title'; G.run = null; G.seedLabel = `ember-${Math.floor(Math.random() * 90000 + 10000)}`; },
  help: () => { G.overlay = 'help'; },
  deck: () => { if (G.run) { G.overlay = 'deck'; G.deckScroll = 0; } },
  closeOverlay: () => { G.overlay = null; G.picker = null; },
  mute: () => { G.muted = !G.muted; G.meta.muted = G.muted; setMuted(G.muted); saveMeta(); },
  ascUp: () => { G.ascension = Math.min(G.meta.ascensionUnlocked, G.ascension + 1); sfx.click(); },
  ascDown: () => { G.ascension = Math.max(0, G.ascension - 1); sfx.click(); },
  node: (id) => { const n = nodeById(G.run, id); if (n && availableNodes(G.run).includes(n)) enterNode(n); },
  card: (i) => tryPlayCard(i),
  enemy: (i) => { if (G.selectedCard !== null) tryPlayCard(G.selectedCard, i); },
  endTurn: () => doEndTurn(),
  rewardCard: (i) => {
    const id = G.reward.choices[i];
    G.run.deck.push(mkCard(id));
    G.message = `${CARD_BY_ID[id].name} added to your deck.`;
    sfx.card(); afterNode();
  },
  rewardSkip: () => afterNode(),
  shopCard: (i) => {
    const item = G.shop.cards[i];
    if (G.run.gold < item.price || item.sold) return;
    G.run.gold -= item.price; item.sold = true;
    G.run.deck.push(mkCard(item.id));
    G.message = `Bought ${CARD_BY_ID[item.id].name}.`; sfx.gold();
  },
  shopRelic: (i) => {
    const item = G.shop.relics[i];
    if (G.run.gold < item.price || item.sold) return;
    G.run.gold -= item.price; item.sold = true;
    gainRelic(G.run, item.id);
    G.message = `Relic gained: ${RELIC_BY_ID[item.id].name}.`; sfx.relic();
  },
  shopRemove: () => {
    if (G.shop.removed || G.run.gold < G.shop.removePrice) return;
    G.picker = {
      title: 'Remove a card', sub: `Costs ${G.shop.removePrice} gold — a leaner deck draws its best cards more often.`,
      filter: () => true,
      onPick: (inst) => {
        G.run.gold -= G.shop.removePrice; G.shop.removed = true;
        G.run.deck = G.run.deck.filter((c) => c.uid !== inst.uid);
        G.message = `Removed ${CARD_BY_ID[inst.id].name}.`; sfx.gold();
      },
    };
  },
  restHeal: () => { G.run.hp = Math.min(G.run.maxHp, G.run.hp + G.restHeal); sfx.heal(); afterNode(); },
  restUpgrade: () => {
    G.picker = {
      title: 'Upgrade a card', sub: 'The smith works by lantern-light. Upgraded cards are stronger forever.',
      filter: (inst) => !inst.up,
      onPick: (inst) => { inst.up = true; sfx.relic(); afterNode(); },
    };
  },
  eventChoice: (i) => {
    const out = applyEventChoice(G.run, G.event.choices[i]);
    G.eventResult = out.length ? out.join(' · ') : 'Nothing happens.';
    sfx.click();
    if (G.run.over) setTimeout(endRun, 900);
  },
  leave: () => afterNode(),
  pickCard: (uid) => {
    const inst = G.run.deck.find((c) => c.uid === uid);
    const picker = G.picker; G.picker = null;
    if (inst && picker) picker.onPick(inst);
  },
  noop: () => {},
};

// ---------- input ----------
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
}
canvas.addEventListener('pointermove', (ev) => {
  G.mouse = toGame(ev);
  G.hoverCard = null;
  if (G.screen === 'combat' && G.handPos) {
    // topmost card wins: hand drawn left-to-right, so scan in reverse
    for (let i = G.handPos.length - 1; i >= 0; i--) {
      const p = G.handPos[i];
      if (G.mouse.x >= p.x && G.mouse.x <= p.x + p.w && G.mouse.y >= p.y && G.mouse.y <= p.y + p.h) { G.hoverCard = i; break; }
    }
  }
});
canvas.addEventListener('pointerdown', (ev) => {
  initAudio(); startMusic();
  G.mouse = toGame(ev);
  for (let i = G.regions.length - 1; i >= 0; i--) {
    const r = G.regions[i];
    if (G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h) {
      actions[r.action]?.(r.data);
      return;
    }
  }
  if (G.screen === 'combat') G.selectedCard = null;
});
canvas.addEventListener('wheel', (ev) => {
  if (G.overlay === 'deck' || G.picker) {
    G.deckScroll = Math.max(0, Math.min(700, (G.deckScroll || 0) + Math.sign(ev.deltaY) * 60));
    ev.preventDefault();
  }
}, { passive: false });

window.addEventListener('keydown', (ev) => {
  initAudio(); startMusic();
  const k = ev.key.toLowerCase();
  if (k === 'escape') {
    if (G.picker || G.overlay) actions.closeOverlay();
    else G.selectedCard = null;
    return;
  }
  if (k === 'm') return actions.mute();
  if (k === 'd' && G.run && G.screen !== 'title') return G.overlay === 'deck' ? actions.closeOverlay() : actions.deck();
  if (G.screen === 'combat' && !G.overlay && !G.picker) {
    if (k === 'e') return doEndTurn();
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 9) return tryPlayCard(n - 1);
  }
  if (G.screen === 'reward') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= G.reward.choices.length) return actions.rewardCard(n - 1);
  }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) actions.newRun();
});

// ---------- screenshot staging (?shot=title|map|combat|reward&seed=7) ----------
// Stages a rich, deterministic mid-run scene for the entry screenshots.
// Normal play never passes ?shot, so this cannot affect a real run.
function stageShot(kind) {
  const seed = params.get('seed') || '7';
  G.meta = { ...G.meta, runs: 14, wins: 3, bestFloor: 24, bestScore: 6840, ascensionUnlocked: 2, unlocked: ['tidereaver', 'starfall'], history: [{ won: true, floor: 24, score: 6840, seed: 'ember-42137' }] };
  G.ascension = 1;
  G.seedLabel = `ember-${seed}4213`;
  if (kind === 'title') { G.screen = 'title'; return; }
  startRun(seed);
  const run = G.run;
  // A believable mid-Act-II run: grown deck, relics, some damage taken.
  run.act = 2; run.floor = 11; run.hp = 54; run.maxHp = 80; run.gold = 187;
  for (const id of ['twinflames', 'brand', 'brace', 'furnaceheart', 'immolate', 'mirrorflame', 'pyre', 'deepbreath']) run.deck.push(mkCard(id));
  run.deck[0].up = true; run.deck[10].up = true; run.deck[14].up = true;
  for (const id of ['brasslantern', 'everflame', 'tidecharm', 'bloodvial', 'pilgrimstaff']) gainRelic(run, id);
  run.hp = 54; run.maxHp = 80;
  const map = run.maps[1];
  const path = [];
  let node = map.nodes.find((n) => n.floor === 0);
  for (let f = 0; f <= 3; f++) { path.push(node); node = nodeById(run, node.next[0]); }
  for (const n of path) run.visited.add(n.id);
  run.currentNode = path[path.length - 1].id;
  if (kind === 'map') { G.screen = 'map'; G.message = 'Act II — the bells are tolling somewhere above the water.'; return; }
  const battleNode = availableNodes(run).find((n) => n.type === 'battle' || n.type === 'elite') || availableNodes(run)[0];
  G.pendingNode = battleNode;
  // Re-roll the encounter (RNG stream advances deterministically) until it
  // stages two enemies, so the shot shows targeting + mixed intents.
  for (let i = 0; i < 40; i++) {
    G.combat = startCombat(run, { ...battleNode, type: 'battle', floor: 4 });
    if (G.combat.enemies.length >= 2) break;
  }
  G.combat.nodeType = 'elite';
  G.combat.enemies[0].intent = { kind: 'attack', amt: 13, w: 1 };
  if (G.combat.enemies[1]) G.combat.enemies[1].intent = { kind: 'defend', amt: 10, w: 1 };
  // Stage a readable hand + statuses for the shot.
  const c = G.combat;
  c.hand = [mkCard('immolate'), mkCard('twinflames', true), mkCard('brace'), mkCard('pyre'), mkCard('deepbreath')];
  c.player.block = 8; c.player.str = 2; c.player.energy = 3;
  c.enemies.forEach((e, i) => { e.ember = i === 0 ? 4 : 0; e.vuln = i === 0 ? 2 : 0; e.hp = Math.floor(e.maxHp * (i === 0 ? 0.62 : 0.85)); });
  G.screen = 'combat';
  G.message = `${G.combat.enemies[0].name} strikes for 13 next turn — Block, burn, or burst it down?`;
  if (kind === 'reward') {
    G.reward = { gold: 58, choices: ['cataclysm', 'furnaceheart', 'aegis'], relicId: 'emberheart', relicName: 'Ember Heart', title: 'Elite Felled!' };
    G.screen = 'reward';
  }
}
if (params.get('shot')) stageShot(params.get('shot'));

// ---------- main loop ----------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  G.shake = Math.max(0, G.shake - dt * 1.8);
  for (const pt of G.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt * 1.15; }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const f of G.floaters) { f.y -= 44 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05090f'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Emberbound Reliquary. Press Enter or click Begin the Descent.');
