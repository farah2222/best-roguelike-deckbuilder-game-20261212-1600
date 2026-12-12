// Emberbound Reliquary — pure game logic. No DOM, no timers: every function
// takes the run/combat state and mutates it, returning an event list the
// renderer turns into floating numbers, particles and sound. This is what
// the headless smoke test drives to prove full runs can be won and lost.

import { RNG } from './random.js';
import { CARDS, CARD_BY_ID, ENEMIES, BOSSES, ENEMY_BY_ID, RELICS, RELIC_BY_ID, EVENTS, STARTER_DECK, UNLOCK_CARDS, resolveCard } from './data.js';

let uidCounter = 1;
export const mkCard = (id, up = false) => ({ uid: uidCounter++, id, up });
export const FLOORS_PER_ACT = 8;

export function newRun(seed, opts = {}) {
  const rng = new RNG(seed);
  const ascension = opts.ascension || 0;
  const run = {
    seed: String(seed), rng, ascension,
    act: 1, floor: 0, gold: 99, hp: 72, maxHp: 72,
    deck: STARTER_DECK.map((id) => mkCard(id)),
    relics: [], maps: [], currentNode: null, visited: new Set(),
    kills: 0, elites: 0, revived: false, over: false, won: false,
    unlocked: new Set(opts.unlocked || []), daily: !!opts.daily,
  };
  if (ascension >= 1) run.maxHp = run.hp = 64;
  if (ascension >= 3) run.gold = 60;
  for (let a = 1; a <= 3; a++) run.maps.push(genActMap(rng.fork(`act${a}`), a));
  return run;
}

export function relicFx(run, key, fallback = 0) {
  let v = fallback;
  for (const id of run.relics) { const fx = RELIC_BY_ID[id]?.fx; if (fx && key in fx) v = typeof fx[key] === 'boolean' ? fx[key] : v + fx[key]; }
  return v;
}
export const hasRelic = (run, id) => run.relics.includes(id);

export function gainRelic(run, id) {
  if (!id || hasRelic(run, id)) return null;
  run.relics.push(id);
  const fx = RELIC_BY_ID[id].fx;
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; }
  if (fx.goldNow) run.gold += fx.goldNow;
  return RELIC_BY_ID[id];
}
export function randomRelic(run) {
  const pool = RELICS.filter((r) => !hasRelic(run, r.id) && (!r.fx.locked || run.unlocked.has('sunrelic')));
  return pool.length ? run.rng.pick(pool).id : null;
}

// ---------- map generation ----------
export function genActMap(rng, act) {
  const nodes = [];
  const byFloor = [];
  for (let f = 0; f < FLOORS_PER_ACT; f++) {
    const count = f === FLOORS_PER_ACT - 1 ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      const node = {
        id: `a${act}f${f}n${i}`, act, floor: f, col: i,
        x: count === 1 ? 0.5 : 0.12 + (0.76 * i) / (count - 1) + rng.range(-0.03, 0.03),
        type: 'battle', next: [],
      };
      row.push(node); nodes.push(node);
    }
    byFloor.push(row);
  }
  // Edges: each node links to the 1-2 nearest nodes on the next floor;
  // then repair so every next-floor node has at least one incoming edge.
  for (let f = 0; f < FLOORS_PER_ACT - 1; f++) {
    const cur = byFloor[f], nxt = byFloor[f + 1];
    for (const n of cur) {
      const sorted = [...nxt].sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
      n.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) n.next.push(sorted[1].id);
    }
    for (const m of nxt) {
      if (!cur.some((n) => n.next.includes(m.id))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
        nearest.next.push(m.id);
      }
    }
  }
  // Node types with pacing rules.
  for (let f = 0; f < FLOORS_PER_ACT; f++) {
    for (const n of byFloor[f]) {
      if (f === 0) n.type = 'battle';
      else if (f === FLOORS_PER_ACT - 1) n.type = 'boss';
      else if (f === FLOORS_PER_ACT - 2) n.type = rng.chance(0.75) ? 'rest' : 'shop';
      else {
        n.type = rng.weighted([
          ['battle', 46], ['elite', f >= 2 ? 13 : 0], ['event', 16],
          ['rest', 9], ['shop', f >= 2 ? 9 : 3], ['treasure', 7],
        ]);
      }
    }
  }
  // Guarantee at least one shop and one rest per act (before the boss floor).
  const mid = () => nodes.filter((n) => n.floor >= 2 && n.floor <= 5 && n.type !== 'shop' && n.type !== 'rest');
  if (!nodes.some((n) => n.type === 'shop')) rng.pick(mid()).type = 'shop';
  if (!nodes.some((n) => n.type === 'rest' && n.floor < FLOORS_PER_ACT - 2)) rng.pick(mid()).type = 'rest';
  return { act, nodes, byFloor: byFloor.map((r) => r.map((n) => n.id)) };
}

export const nodeById = (run, id) => run.maps[run.act - 1].nodes.find((n) => n.id === id);
export function availableNodes(run) {
  const map = run.maps[run.act - 1];
  if (!run.currentNode) return map.nodes.filter((n) => n.floor === 0);
  const cur = nodeById(run, run.currentNode);
  return cur.next.map((id) => nodeById(run, id));
}

// ---------- encounters ----------
export function encounterFor(run, node) {
  const rng = run.rng;
  if (node.type === 'boss') return [BOSSES[run.act - 1].id];
  if (node.type === 'elite') {
    const elite = rng.pick(ENEMIES.filter((e) => e.elite)).id;
    return run.act >= 3 && rng.chance(0.5) ? [elite, rng.pick(ENEMIES.filter((e) => e.act === run.act)).id] : [elite];
  }
  const pool = ENEMIES.filter((e) => e.act === run.act && !e.elite);
  const count = node.floor === 0 ? rng.int(1, 2) : rng.weighted([[1, 2], [2, 5], [3, 2]]);
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(rng.pick(pool).id);
  if (count === 3 && ids.every((id) => ENEMY_BY_ID[id].hp[1] > 60)) ids.pop();
  return ids;
}

function mkEnemy(run, defId, isBoss) {
  const def = ENEMY_BY_ID[defId];
  const scale = (def.elite ? 0.82 + (run.act - 1) * 0.24 : isBoss ? 1 : 0.70) + (run.ascension >= 2 ? 0.12 : 0);
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * scale);
  const e = {
    defId, name: def.name, shape: def.shape, hue: def.hue, elite: !!def.elite, boss: isBoss,
    hp, maxHp: hp, block: 0, str: run.ascension >= 3 ? 1 : 0, vuln: 0, weak: 0, ember: relicFx(run, 'emberStart'),
    intent: null, lastMove: -1, phase: 1, alive: true,
  };
  chooseIntent(run, e);
  return e;
}

export function chooseIntent(run, e) {
  const def = ENEMY_BY_ID[e.defId];
  let moves = def.moves;
  // Boss phase 2 below half HP: angrier move set, +Strength once.
  if (e.boss && e.phase === 1 && e.hp <= e.maxHp / 2) {
    e.phase = 2; e.str += 3;
    moves = moves.map((m) => (m.kind === 'attack' || m.kind === 'attackDebuff' ? { ...m, amt: m.amt + 3, w: m.w + 2 } : m));
    e.phaseUp = true;
  } else if (e.boss && e.phase === 2) {
    moves = moves.map((m) => (m.kind === 'attack' || m.kind === 'attackDebuff' ? { ...m, amt: m.amt + 3, w: m.w + 2 } : m));
  }
  const idx = run.rng.weighted(moves.map((m, i) => [i, m.w * (i === e.lastMove ? 0.35 : 1)]));
  e.lastMove = idx;
  e.intent = { ...moves[idx] };
  if (e.intent.kind === 'attack' || e.intent.kind === 'attackDebuff') e.intent.amt = Math.max(1, Math.round(e.intent.amt * 0.88));
  return e.intent;
}

export function intentLabel(e) {
  const m = e.intent;
  if (!m) return '';
  const dmg = Math.max(0, Math.floor((m.amt + e.str) * (e.weak > 0 ? 0.75 : 1)));
  switch (m.kind) {
    case 'attack': return m.hits > 1 ? `${dmg}×${m.hits}` : `${dmg}`;
    case 'attackDebuff': return `${dmg}+`;
    case 'defend': return `${m.amt}`;
    case 'buff': return `+${m.amt} STR`;
    case 'debuff': return m.status === 'ember' ? `${m.amt} EMBER` : `${m.amt} ${m.status.toUpperCase()}`;
    default: return '';
  }
}

// ---------- combat ----------
export function startCombat(run, node) {
  const ids = encounterFor(run, node);
  const combat = {
    nodeType: node.type, turn: 0, over: false, won: false,
    player: {
      block: relicFx(run, 'blockStart'), energy: 3, maxEnergy: 3 + relicFx(run, 'energyPerTurn'),
      str: relicFx(run, 'strStart') + (node.type !== 'battle' ? relicFx(run, 'strElite') : 0),
      dex: 0, vuln: 0, weak: 0, ember: 0, thorns: relicFx(run, 'thorns'),
      strPerTurn: 0, blockPerTurn: 0, emberAura: 0, energyPerTurn: 0, drawPerTurn: 0, firstAttackDone: false,
    },
    enemies: ids.map((id) => mkEnemy(run, id, node.type === 'boss')),
    draw: run.rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    log: [], cardsPlayed: 0,
  };
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function drawCards(run, combat, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.draw.length) {
      if (!combat.discard.length) break;
      combat.draw = run.rng.shuffle(combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.draw.pop());
    drawn++;
  }
  return drawn;
}

function beginPlayerTurn(run, combat, first = false) {
  const p = combat.player;
  combat.turn++;
  p.block = first ? p.block : 0;
  p.energy = p.maxEnergy + p.energyPerTurn + (first ? relicFx(run, 'energyFirst') : 0);
  if (!first) {
    if (p.strPerTurn) p.str += p.strPerTurn;
    if (p.blockPerTurn) p.block += p.blockPerTurn;
  }
  if (p.ember > 0) { hurtPlayer(run, combat, p.ember, true); p.ember = Math.max(0, p.ember - 1); }
  if (p.vuln > 0) p.vuln--;
  if (p.weak > 0) p.weak--;
  const events = [];
  if (p.emberAura > 0 && !first) {
    for (const e of combat.enemies) if (e.alive) { e.ember += p.emberAura; events.push({ t: 'status', who: e, text: `+${p.emberAura} Ember` }); }
  }
  drawCards(run, combat, 5 + p.drawPerTurn + (first ? relicFx(run, 'drawFirst') : 0));
  return events;
}

export function hurtPlayer(run, combat, amt, ignoreBlock = false) {
  let dmg = amt;
  if (!ignoreBlock && combat.player.block > 0) {
    const absorbed = Math.min(combat.player.block, dmg);
    combat.player.block -= absorbed; dmg -= absorbed;
  }
  run.hp -= dmg;
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenixfeather') && !run.revived) {
      run.revived = true; run.hp = Math.max(1, Math.floor(run.maxHp * 0.3));
      combat.log.push('The Phoenix Feather flares — you rise again!');
    } else { run.hp = 0; run.over = true; combat.over = true; combat.won = false; }
  }
  return dmg;
}

function damageEnemy(run, combat, e, base, pierce, events) {
  const p = combat.player;
  let dmg = Math.max(0, Math.floor((base + p.str) * (p.weak > 0 ? 0.75 : 1)));
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!pierce && e.block > 0) { const ab = Math.min(e.block, dmg); e.block -= ab; dealt -= ab; }
  e.hp -= dealt;
  events.push({ t: 'dmg', who: e, amt: dealt, blocked: dmg - dealt });
  if (e.hp <= 0 && e.alive) { e.hp = 0; e.alive = false; run.kills++; events.push({ t: 'kill', who: e }); }
  if (combat.enemies.every((x) => !x.alive)) { combat.over = true; combat.won = true; }
  return dealt;
}

export function playableCards(combat) {
  return combat.hand.map((inst) => resolveCard(inst).cost <= combat.player.energy);
}

export function playCard(run, combat, handIdx, targetIdx = 0) {
  const events = [];
  if (combat.over) return { ok: false, reason: 'combat over', events };
  const inst = combat.hand[handIdx];
  if (!inst) return { ok: false, reason: 'no card', events };
  const card = resolveCard(inst);
  const p = combat.player;
  if (card.cost > p.energy) return { ok: false, reason: 'not enough energy', events };
  const alive = combat.enemies.filter((e) => e.alive);
  let target = combat.enemies[targetIdx];
  if (card.target === 'enemy' && (!target || !target.alive)) target = alive[0];
  if (card.target === 'enemy' && !target) return { ok: false, reason: 'no target', events };

  p.energy -= card.cost;
  combat.hand.splice(handIdx, 1);
  combat.cardsPlayed++;
  const fx = card.fx;
  const targets = fx.aoe || card.target === 'all' ? alive : target ? [target] : [];

  if (fx.dmg) {
    for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) if (t.alive) damageEnemy(run, combat, t, fx.dmg, fx.pierce, events);
    if (card.type === 'attack' && !p.firstAttackDone) {
      p.firstAttackDone = true;
      const fw = relicFx(run, 'firstWeak');
      if (fw && targets[0]) { targets[0].weak += fw; events.push({ t: 'status', who: targets[0], text: `+${fw} Weak` }); }
    }
  }
  for (const t of targets) {
    if (!t.alive) continue;
    if (fx.ember) { t.ember += fx.ember; events.push({ t: 'status', who: t, text: `+${fx.ember} Ember` }); }
    if (fx.vuln) { t.vuln += fx.vuln; events.push({ t: 'status', who: t, text: `+${fx.vuln} Vuln` }); }
    if (fx.weak) { t.weak += fx.weak; events.push({ t: 'status', who: t, text: `+${fx.weak} Weak` }); }
  }
  if (fx.block) { const b = fx.block + p.dex; p.block += b; events.push({ t: 'block', amt: b }); }
  if (fx.draw) events.push({ t: 'draw', amt: drawCards(run, combat, fx.draw) });
  if (fx.energy) { p.energy += fx.energy; events.push({ t: 'energy', amt: fx.energy }); }
  if (fx.str) p.str += fx.str;
  if (fx.dex) p.dex += fx.dex;
  if (fx.thorns) p.thorns += fx.thorns;
  if (fx.strPerTurn) p.strPerTurn += fx.strPerTurn;
  if (fx.blockPerTurn) p.blockPerTurn += fx.blockPerTurn;
  if (fx.emberAura) p.emberAura += fx.emberAura;
  if (fx.energyPerTurn) p.energyPerTurn += fx.energyPerTurn;
  if (fx.drawPerTurn) p.drawPerTurn += fx.drawPerTurn;
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); events.push({ t: 'heal', amt: fx.heal }); }
  if (fx.selfDmg) { const d = hurtPlayer(run, combat, fx.selfDmg, true); events.push({ t: 'selfDmg', amt: d }); }

  if (card.type === 'power' || fx.exhaust) combat.exhaust.push(inst);
  else combat.discard.push(inst);
  combat.log.push(`Played ${card.name}${card.up ? '+' : ''}.`);
  return { ok: true, card, events };
}

export function endTurn(run, combat) {
  const events = [];
  if (combat.over) return events;
  // Discard hand except Retain cards.
  combat.hand = combat.hand.filter((inst) => {
    if (resolveCard(inst).fx.retain) return true;
    combat.discard.push(inst); return false;
  });
  for (const e of combat.enemies) {
    if (!e.alive || combat.over) continue;
    e.block = 0;
    if (e.ember > 0) {
      e.hp -= e.ember;
      events.push({ t: 'emberTick', who: e, amt: e.ember });
      e.ember = Math.max(0, e.ember - 1);
      if (e.hp <= 0) { e.hp = 0; e.alive = false; run.kills++; events.push({ t: 'kill', who: e }); continue; }
    }
    const m = e.intent;
    if (m.kind === 'attack' || m.kind === 'attackDebuff') {
      for (let h = 0; h < (m.hits || 1); h++) {
        let dmg = Math.max(0, Math.floor((m.amt + e.str) * (e.weak > 0 ? 0.75 : 1)));
        if (combat.player.vuln > 0) dmg = Math.floor(dmg * 1.5);
        const dealt = hurtPlayer(run, combat, dmg);
        events.push({ t: 'playerDmg', who: e, amt: dealt });
        if (combat.player.thorns > 0 && e.alive) {
          e.hp -= combat.player.thorns;
          events.push({ t: 'thorns', who: e, amt: combat.player.thorns });
          if (e.hp <= 0) { e.hp = 0; e.alive = false; run.kills++; events.push({ t: 'kill', who: e }); }
        }
        if (combat.over) break;
      }
      if (m.kind === 'attackDebuff' && e.alive && !combat.over) applyToPlayer(combat, m.status, m.statusAmt, events);
    } else if (m.kind === 'defend') { e.block += m.amt; events.push({ t: 'enemyBlock', who: e, amt: m.amt }); }
    else if (m.kind === 'buff') { e.str += m.amt; events.push({ t: 'status', who: e, text: `+${m.amt} Str` }); }
    else if (m.kind === 'debuff') applyToPlayer(combat, m.status, m.amt, events);
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    if (e.alive) { chooseIntent(run, e); if (e.phaseUp) { e.phaseUp = false; events.push({ t: 'phase', who: e }); } }
  }
  if (combat.enemies.every((x) => !x.alive)) { combat.over = true; combat.won = true; }
  if (!combat.over) events.push(...beginPlayerTurn(run, combat));
  return events;
}

function applyToPlayer(combat, status, amt, events) {
  const p = combat.player;
  if (status === 'vuln') p.vuln += amt;
  else if (status === 'weak') p.weak += amt;
  else if (status === 'ember') p.ember += amt;
  events.push({ t: 'playerStatus', text: `+${amt} ${status}` });
}

export function finishCombat(run, combat) {
  // Returns reward bundle after a won combat.
  const heal = relicFx(run, 'healAfter');
  if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
  if (combat.nodeType === 'elite') run.elites++;
  const baseGold = combat.nodeType === 'boss' ? run.rng.int(90, 120)
    : combat.nodeType === 'elite' ? run.rng.int(45, 65) : run.rng.int(14, 26);
  const gold = Math.round(baseGold * (1 + relicFx(run, 'goldBonus')));
  run.gold += gold;
  const choices = cardChoices(run, combat.nodeType === 'boss' ? 'rare-boost' : null);
  const relic = (combat.nodeType === 'elite' || combat.nodeType === 'boss') ? randomRelic(run) : null;
  return { gold, choices, relic };
}

export function cardPool(run) {
  return CARDS.filter((c) => c.rarity !== 'starter' && (!UNLOCK_CARDS.includes(c.id) || run.unlocked.has(c.id)));
}
export function cardChoices(run, boost = null) {
  const n = relicFx(run, 'rewardChoices', 3) || 3;
  const pool = cardPool(run);
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const rarity = boost === 'rare-boost'
      ? run.rng.weighted([['common', 20], ['uncommon', 40], ['rare', 40]])
      : run.rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
    const cands = pool.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!cands.length) continue;
    const c = run.rng.pick(cands);
    seen.add(c.id); out.push(c.id);
  }
  return out;
}

// ---------- shop / rest / events / progression ----------
export const cardPrice = (run, id) => {
  const base = { common: 50, uncommon: 80, rare: 150 }[CARD_BY_ID[id].rarity] || 60;
  return Math.round(base * run.rng.range(0.9, 1.1) * (1 - relicFx(run, 'shopDiscount')));
};
export function makeShop(run) {
  const pool = cardPool(run);
  const cards = run.rng.shuffle(pool).slice(0, 5).map((c) => ({ id: c.id, price: cardPrice(run, c.id), sold: false }));
  const relics = [];
  const rp = RELICS.filter((r) => !hasRelic(run, r.id) && (!r.fx.locked || run.unlocked.has('sunrelic')));
  for (const r of run.rng.shuffle(rp).slice(0, 2)) {
    relics.push({ id: r.id, price: Math.round(160 * (1 - relicFx(run, 'shopDiscount'))), sold: false });
  }
  return { cards, relics, removePrice: Math.round(75 * (1 - relicFx(run, 'shopDiscount'))), removed: false };
}
export function restHealAmount(run) {
  return Math.floor(run.maxHp * (relicFx(run, 'restHeal') || 0.3));
}
export function applyEventChoice(run, choice) {
  const fx = choice.fx || {};
  const out = [];
  if (fx.gold) { run.gold = Math.max(0, run.gold + fx.gold); out.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.hp) { run.hp += fx.hp; out.push(`${fx.hp > 0 ? '+' : ''}${fx.hp} HP`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); out.push(`+${fx.heal} HP`); }
  if (fx.healPct) { const h = Math.floor(run.maxHp * fx.healPct); run.hp = Math.min(run.maxHp, run.hp + h); out.push(`+${h} HP`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; out.push(`+${fx.maxHp} Max HP`); }
  if (fx.relic) { const r = gainRelic(run, randomRelic(run)); if (r) out.push(`Relic: ${r.name}`); }
  if (fx.cardRarity) {
    const pool = cardPool(run).filter((c) => fx.cardRarity === 'any' || c.rarity === fx.cardRarity);
    const c = run.rng.pick(pool); run.deck.push(mkCard(c.id)); out.push(`Card added: ${c.name}`);
  }
  const upN = fx.upgradeRandom === true ? 1 : fx.upgradeRandom || 0;
  for (let i = 0; i < upN; i++) {
    const cands = run.deck.filter((c) => !c.up);
    if (!cands.length) break;
    const c = run.rng.pick(cands); c.up = true; out.push(`Upgraded ${CARD_BY_ID[c.id].name}+`);
  }
  if (fx.removeStarter) {
    const i = run.deck.findIndex((c) => CARD_BY_ID[c.id].rarity === 'starter');
    if (i >= 0) out.push(`Removed ${CARD_BY_ID[run.deck.splice(i, 1)[0].id].name}`);
  }
  if (fx.removeRandom && run.deck.length > 5) {
    const i = run.rng.int(0, run.deck.length - 1);
    out.push(`Removed ${CARD_BY_ID[run.deck.splice(i, 1)[0].id].name}`);
  }
  if (fx.gamble) {
    if (run.rng.chance(0.5)) { run.gold += 120; out.push('Heads! +120 gold'); }
    else { run.hp -= 10; out.push('Tails. -10 HP'); }
  }
  if (run.hp <= 0) { run.hp = 0; run.over = true; }
  return out;
}
export const pickEvent = (run) => run.rng.pick(EVENTS);

export function advanceAfterNode(run, node) {
  run.visited.add(node.id);
  run.currentNode = node.id;
  run.floor = (run.act - 1) * FLOORS_PER_ACT + node.floor + 1;
  if (node.type === 'boss') {
    if (run.act >= 3) { run.won = true; run.over = true; return 'victory'; }
    run.act++; run.currentNode = null;
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.35));
    return 'nextAct';
  }
  return 'map';
}

export function runScore(run) {
  return run.floor * 100 + run.kills * 15 + run.elites * 150 + run.gold
    + run.relics.length * 80 + (run.won ? 2000 : 0) + run.hp * 2 + run.ascension * 500;
}
