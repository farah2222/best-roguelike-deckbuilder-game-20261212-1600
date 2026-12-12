// Emberbound Reliquary — all content data: cards, enemies, relics, events.
// Original names and numbers. Card effect fields are interpreted by logic.js:
// dmg/hits (attack), block, draw, energy, vuln, weak, str, dex, ember (burning
// poison), heal, selfDmg, aoe (hits every enemy), exhaust, retain, power flags
// (strPerTurn, blockPerTurn, emberAura, thorns). `up` overrides fields when upgraded.

const C = (id, name, cost, type, rarity, target, motif, hue, fx, up, text, upText) =>
  ({ id, name, cost, type, rarity, target, motif, hue, fx, up, text, upText });

export const CARDS = [
  // ---- starter ----
  C('strike', 'Ember Strike', 1, 'attack', 'starter', 'enemy', 'flame', 24, { dmg: 6 }, { dmg: 9 }, 'Deal 6 damage.', 'Deal 9 damage.'),
  C('guard', 'Lantern Guard', 1, 'skill', 'starter', 'none', 'lantern', 44, { block: 5 }, { block: 8 }, 'Gain 5 Block.', 'Gain 8 Block.'),
  C('kindle', 'Kindle', 1, 'skill', 'starter', 'enemy', 'spark', 32, { ember: 3 }, { ember: 5 }, 'Apply 3 Ember.', 'Apply 5 Ember.'),
  // ---- common attacks ----
  C('cinderjab', 'Cinder Jab', 0, 'attack', 'common', 'enemy', 'spark', 18, { dmg: 4 }, { dmg: 6 }, 'Deal 4 damage.', 'Deal 6 damage.'),
  C('twinflames', 'Twin Flames', 1, 'attack', 'common', 'enemy', 'flame', 28, { dmg: 4, hits: 2 }, { dmg: 5, hits: 2 }, 'Deal 4 damage twice.', 'Deal 5 damage twice.'),
  C('sweep', 'Soot Sweep', 1, 'attack', 'common', 'all', 'wave', 14, { dmg: 5, aoe: true }, { dmg: 7, aoe: true }, 'Deal 5 damage to ALL enemies.', 'Deal 7 damage to ALL enemies.'),
  C('brand', 'Searing Brand', 1, 'attack', 'common', 'enemy', 'brand', 8, { dmg: 5, vuln: 1 }, { dmg: 7, vuln: 2 }, 'Deal 5 damage. Apply 1 Vulnerable.', 'Deal 7 damage. Apply 2 Vulnerable.'),
  C('dampen', 'Dampen Wick', 1, 'attack', 'common', 'enemy', 'drop', 200, { dmg: 6, weak: 1 }, { dmg: 8, weak: 2 }, 'Deal 6 damage. Apply 1 Weak.', 'Deal 8 damage. Apply 2 Weak.'),
  C('heavyblow', 'Anvil Blow', 2, 'attack', 'common', 'enemy', 'anvil', 36, { dmg: 14 }, { dmg: 18 }, 'Deal 14 damage.', 'Deal 18 damage.'),
  C('reckless', 'Reckless Stoke', 0, 'attack', 'common', 'enemy', 'flame', 4, { dmg: 8, selfDmg: 2 }, { dmg: 11, selfDmg: 2 }, 'Deal 8 damage. Lose 2 HP.', 'Deal 11 damage. Lose 2 HP.'),
  C('emberrain', 'Ember Rain', 1, 'attack', 'common', 'all', 'rain', 30, { ember: 2, aoe: true }, { ember: 3, aoe: true }, 'Apply 2 Ember to ALL enemies.', 'Apply 3 Ember to ALL enemies.'),
  C('pierce', 'Glass Shard', 1, 'attack', 'common', 'enemy', 'shard', 180, { dmg: 7, pierce: true }, { dmg: 10, pierce: true }, 'Deal 7 damage. Ignores Block.', 'Deal 10 damage. Ignores Block.'),
  // ---- common skills ----
  C('brace', 'Brace the Door', 1, 'skill', 'common', 'none', 'door', 40, { block: 8 }, { block: 11 }, 'Gain 8 Block.', 'Gain 11 Block.'),
  C('secondwind', 'Second Wind', 1, 'skill', 'common', 'none', 'wind', 150, { block: 4, draw: 1 }, { block: 6, draw: 1 }, 'Gain 4 Block. Draw 1 card.', 'Gain 6 Block. Draw 1 card.'),
  C('oilflask', 'Oil Flask', 0, 'skill', 'common', 'enemy', 'flask', 48, { vuln: 2, exhaust: true }, { vuln: 3, exhaust: true }, 'Apply 2 Vulnerable. Exhaust.', 'Apply 3 Vulnerable. Exhaust.'),
  C('smokescreen', 'Smoke Screen', 1, 'skill', 'common', 'all', 'smoke', 220, { weak: 1, aoe: true }, { weak: 2, aoe: true }, 'Apply 1 Weak to ALL enemies.', 'Apply 2 Weak to ALL enemies.'),
  C('salvage', 'Salvage', 0, 'skill', 'common', 'none', 'gear', 52, { draw: 2, exhaust: true }, { draw: 3, exhaust: true }, 'Draw 2 cards. Exhaust.', 'Draw 3 cards. Exhaust.'),
  C('warmth', 'Shared Warmth', 1, 'skill', 'common', 'none', 'heart', 350, { heal: 4, exhaust: true }, { heal: 7, exhaust: true }, 'Heal 4 HP. Exhaust.', 'Heal 7 HP. Exhaust.'),
  C('holdfast', 'Hold Fast', 2, 'skill', 'common', 'none', 'shield', 46, { block: 14, retain: true }, { block: 18, retain: true }, 'Gain 14 Block. Retain.', 'Gain 18 Block. Retain.'),
  // ---- uncommon ----
  C('flurry', 'Spark Flurry', 1, 'attack', 'uncommon', 'enemy', 'spark', 20, { dmg: 3, hits: 3 }, { dmg: 4, hits: 3 }, 'Deal 3 damage 3 times.', 'Deal 4 damage 3 times.'),
  C('immolate', 'Immolate', 2, 'attack', 'uncommon', 'all', 'flame', 12, { dmg: 10, ember: 2, aoe: true }, { dmg: 13, ember: 3, aoe: true }, 'Deal 10 damage and apply 2 Ember to ALL enemies.', 'Deal 13 damage and apply 3 Ember to ALL enemies.'),
  C('executioner', 'Relic Hammer', 2, 'attack', 'uncommon', 'enemy', 'hammer', 38, { dmg: 12, vuln: 2 }, { dmg: 16, vuln: 2 }, 'Deal 12 damage. Apply 2 Vulnerable.', 'Deal 16 damage. Apply 2 Vulnerable.'),
  C('backdraft', 'Backdraft', 1, 'attack', 'uncommon', 'enemy', 'wind', 26, { dmg: 8, draw: 1 }, { dmg: 10, draw: 1 }, 'Deal 8 damage. Draw 1 card.', 'Deal 10 damage. Draw 1 card.'),
  C('furnaceheart', 'Furnace Heart', 1, 'power', 'uncommon', 'none', 'heart', 16, { str: 2 }, { str: 3 }, 'Gain 2 Strength.', 'Gain 3 Strength.'),
  C('ironmantle', 'Iron Mantle', 1, 'power', 'uncommon', 'none', 'shield', 210, { dex: 2 }, { dex: 3 }, 'Gain 2 Dexterity (Block cards +2).', 'Gain 3 Dexterity (Block cards +3).'),
  C('cinderveil', 'Cinder Veil', 1, 'skill', 'uncommon', 'none', 'veil', 280, { block: 6, thorns: 3 }, { block: 8, thorns: 4 }, 'Gain 6 Block. Gain 3 Thorns this combat.', 'Gain 8 Block. Gain 4 Thorns this combat.'),
  C('deepbreath', 'Deep Breath', 0, 'skill', 'uncommon', 'none', 'wind', 160, { energy: 1, exhaust: true }, { energy: 2, exhaust: true }, 'Gain 1 Energy. Exhaust.', 'Gain 2 Energy. Exhaust.'),
  C('tidewall', 'Tide Wall', 2, 'skill', 'uncommon', 'none', 'wave', 195, { block: 16 }, { cost: 1, block: 16 }, 'Gain 16 Block.', 'Gain 16 Block.'),
  C('pyre', 'Funeral Pyre', 2, 'attack', 'uncommon', 'enemy', 'pyre', 6, { ember: 8 }, { ember: 12 }, 'Apply 8 Ember.', 'Apply 12 Ember.'),
  C('mirrorflame', 'Mirror Flame', 1, 'skill', 'uncommon', 'none', 'mirror', 190, { block: 5, draw: 2 }, { block: 7, draw: 2 }, 'Gain 5 Block. Draw 2 cards.', 'Gain 7 Block. Draw 2 cards.'),
  C('stoke', 'Stoke the Coals', 1, 'power', 'uncommon', 'none', 'coals', 22, { strPerTurn: 1 }, { cost: 0, strPerTurn: 1 }, 'At the start of your turn, gain 1 Strength.', 'At the start of your turn, gain 1 Strength.'),
  C('warding', 'Warding Sigil', 1, 'power', 'uncommon', 'none', 'sigil', 260, { blockPerTurn: 4 }, { blockPerTurn: 6 }, 'At the start of your turn, gain 4 Block.', 'At the start of your turn, gain 6 Block.'),
  C('bloodprice', 'Blood Price', 0, 'skill', 'uncommon', 'none', 'drop', 355, { draw: 3, selfDmg: 3 }, { draw: 3, selfDmg: 1 }, 'Lose 3 HP. Draw 3 cards.', 'Lose 1 HP. Draw 3 cards.'),
  // ---- rare ----
  C('cataclysm', 'Cataclysm', 3, 'attack', 'rare', 'all', 'burst', 10, { dmg: 18, aoe: true, exhaust: true }, { dmg: 24, aoe: true, exhaust: true }, 'Deal 18 damage to ALL enemies. Exhaust.', 'Deal 24 damage to ALL enemies. Exhaust.'),
  C('phoenix', 'Phoenix Down', 2, 'skill', 'rare', 'none', 'feather', 34, { heal: 12, block: 8, exhaust: true }, { heal: 16, block: 10, exhaust: true }, 'Heal 12 HP. Gain 8 Block. Exhaust.', 'Heal 16 HP. Gain 10 Block. Exhaust.'),
  C('inferno', 'Living Inferno', 2, 'power', 'rare', 'none', 'flame', 2, { emberAura: 2 }, { emberAura: 3 }, 'At the start of your turn, apply 2 Ember to ALL enemies.', 'At the start of your turn, apply 3 Ember to ALL enemies.'),
  C('colossus', 'Colossus Form', 3, 'power', 'rare', 'none', 'statue', 42, { str: 4, dex: 2 }, { str: 6, dex: 3 }, 'Gain 4 Strength and 2 Dexterity.', 'Gain 6 Strength and 3 Dexterity.'),
  C('timeglass', 'Cracked Hourglass', 1, 'skill', 'rare', 'none', 'hourglass', 275, { draw: 3, energy: 1, exhaust: true }, { draw: 4, energy: 1, exhaust: true }, 'Draw 3 cards. Gain 1 Energy. Exhaust.', 'Draw 4 cards. Gain 1 Energy. Exhaust.'),
  C('doombrand', 'Doom Brand', 2, 'attack', 'rare', 'enemy', 'brand', 320, { dmg: 10, vuln: 3, weak: 2 }, { dmg: 14, vuln: 3, weak: 3 }, 'Deal 10 damage. Apply 3 Vulnerable and 2 Weak.', 'Deal 14 damage. Apply 3 Vulnerable and 3 Weak.'),
  C('aegis', 'Aegis of Tides', 2, 'skill', 'rare', 'none', 'shield', 205, { block: 22, retain: true }, { block: 30, retain: true }, 'Gain 22 Block. Retain.', 'Gain 30 Block. Retain.'),
  C('soulfire', 'Soulfire Lance', 2, 'attack', 'rare', 'enemy', 'lance', 290, { dmg: 16, ember: 6 }, { dmg: 20, ember: 8 }, 'Deal 16 damage. Apply 6 Ember.', 'Deal 20 damage. Apply 8 Ember.'),
  C('unbound', 'Unbound Flame', 0, 'power', 'rare', 'none', 'burst', 18, { energyPerTurn: 1, exhaust: false }, { cost: 0, energyPerTurn: 1, drawPerTurn: 1 }, 'Gain 1 extra Energy each turn.', 'Gain 1 extra Energy and draw 1 extra card each turn.'),
  C('lastlight', 'Last Light', 1, 'attack', 'rare', 'enemy', 'lantern', 50, { dmg: 9, heal: 3 }, { dmg: 13, heal: 5 }, 'Deal 9 damage. Heal 3 HP.', 'Deal 13 damage. Heal 5 HP.'),
  // ---- unlockable (meta-progression) ----
  C('starfall', 'Starfall', 2, 'attack', 'rare', 'all', 'star', 250, { dmg: 7, hits: 2, aoe: true }, { dmg: 9, hits: 2, aoe: true }, 'Deal 7 damage twice to ALL enemies.', 'Deal 9 damage twice to ALL enemies.'),
  C('tidereaver', 'Tide Reaver', 1, 'attack', 'uncommon', 'enemy', 'wave', 185, { dmg: 9, weak: 1, vuln: 1 }, { dmg: 12, weak: 1, vuln: 1 }, 'Deal 9 damage. Apply 1 Weak and 1 Vulnerable.', 'Deal 12 damage. Apply 1 Weak and 1 Vulnerable.'),
  C('embercrown', 'Ember Crown', 1, 'power', 'rare', 'none', 'crown', 45, { str: 1, emberAura: 1, blockPerTurn: 2 }, { str: 2, emberAura: 1, blockPerTurn: 3 }, 'Gain 1 Strength. Each turn: 2 Block, 1 Ember to ALL.', 'Gain 2 Strength. Each turn: 3 Block, 1 Ember to ALL.'),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const UNLOCK_CARDS = ['starfall', 'tidereaver', 'embercrown'];
export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'kindle'];

export function resolveCard(inst) {
  const def = CARD_BY_ID[inst.id];
  if (!inst.up) return { ...def, fx: def.fx, up: false };
  const up = def.up || {};
  return { ...def, cost: up.cost ?? def.cost, fx: { ...def.fx, ...up }, text: def.upText, up: true };
}

// ---- enemies: move = {kind:'attack'|'defend'|'buff'|'debuff'|'attackDebuff', amt, hits, status, w} ----
const E = (id, name, act, hp, shape, hue, moves, elite = false) => ({ id, name, act, hp, shape, hue, moves, elite });
export const ENEMIES = [
  E('wisp', 'Drowned Wisp', 1, [28, 34], 'wisp', 195, [
    { kind: 'attack', amt: 6, w: 3 }, { kind: 'debuff', status: 'weak', amt: 1, w: 1 }, { kind: 'attack', amt: 4, hits: 2, w: 2 }]),
  E('crab', 'Relic Crab', 1, [36, 44], 'crab', 16, [
    { kind: 'attack', amt: 7, w: 3 }, { kind: 'defend', amt: 8, w: 2 }, { kind: 'buff', status: 'str', amt: 2, w: 1 }]),
  E('acolyte', 'Silt Acolyte', 1, [30, 38], 'acolyte', 265, [
    { kind: 'attack', amt: 5, w: 2 }, { kind: 'debuff', status: 'vuln', amt: 2, w: 2 }, { kind: 'buff', status: 'str', amt: 3, w: 1 }]),
  E('eel', 'Lantern Eel', 1, [26, 32], 'eel', 55, [
    { kind: 'attack', amt: 3, hits: 3, w: 3 }, { kind: 'attack', amt: 9, w: 2 }, { kind: 'defend', amt: 6, w: 1 }]),
  E('fungus', 'Spore Cantor', 1, [40, 48], 'fungus', 130, [
    { kind: 'debuff', status: 'ember', amt: 2, w: 2 }, { kind: 'attack', amt: 8, w: 3 }, { kind: 'defend', amt: 10, w: 1 }]),
  E('moth', 'Ash Moth', 2, [44, 54], 'moth', 35, [
    { kind: 'attack', amt: 8, w: 3 }, { kind: 'attackDebuff', amt: 5, status: 'weak', statusAmt: 1, w: 2 }, { kind: 'buff', status: 'str', amt: 2, w: 1 }]),
  E('statue', 'Weeping Statue', 2, [58, 70], 'statue', 210, [
    { kind: 'defend', amt: 14, w: 2 }, { kind: 'attack', amt: 13, w: 3 }, { kind: 'buff', status: 'str', amt: 3, w: 1 }]),
  E('serpent', 'Cistern Serpent', 2, [50, 60], 'serpent', 160, [
    { kind: 'attack', amt: 6, hits: 2, w: 3 }, { kind: 'debuff', status: 'ember', amt: 3, w: 1 }, { kind: 'attack', amt: 14, w: 2 }]),
  E('bell', 'Hollow Bell', 2, [52, 62], 'bell', 45, [
    { kind: 'attackDebuff', amt: 7, status: 'vuln', statusAmt: 1, w: 3 }, { kind: 'defend', amt: 12, w: 2 }, { kind: 'attack', amt: 11, w: 2 }]),
  E('knight', 'Rust Knight', 3, [68, 82], 'knight', 20, [
    { kind: 'attack', amt: 12, w: 3 }, { kind: 'defend', amt: 16, w: 2 }, { kind: 'attack', amt: 7, hits: 2, w: 2 }]),
  E('oracle', 'Flood Oracle', 3, [60, 72], 'oracle', 285, [
    { kind: 'debuff', status: 'vuln', amt: 2, w: 2 }, { kind: 'attack', amt: 15, w: 3 }, { kind: 'buff', status: 'str', amt: 4, w: 1 }]),
  E('leviathan', 'Pale Leviathan', 3, [84, 98], 'serpent', 190, [
    { kind: 'attack', amt: 16, w: 3 }, { kind: 'attack', amt: 8, hits: 2, w: 2 }, { kind: 'defend', amt: 18, w: 1 }]),
  E('golem', 'Kiln Golem', 3, [78, 92], 'golem', 28, [
    { kind: 'attack', amt: 14, w: 3 }, { kind: 'buff', status: 'str', amt: 3, w: 2 }, { kind: 'attackDebuff', amt: 9, status: 'ember', statusAmt: 2, w: 2 }]),
  E('shade', 'Mirror Shade', 2, [46, 56], 'shade', 240, [
    { kind: 'attack', amt: 10, w: 3 }, { kind: 'debuff', status: 'weak', amt: 2, w: 1 }, { kind: 'attack', amt: 5, hits: 2, w: 2 }]),
  // elites (any act, scaled)
  E('warden', 'Gate Warden', 0, [92, 108], 'knight', 0, [
    { kind: 'attack', amt: 13, w: 3 }, { kind: 'defend', amt: 18, w: 2 }, { kind: 'buff', status: 'str', amt: 3, w: 1 }], true),
  E('choir', 'Drowned Choir', 0, [80, 94], 'choir', 220, [
    { kind: 'attack', amt: 6, hits: 3, w: 3 }, { kind: 'debuff', status: 'vuln', amt: 2, w: 2 }, { kind: 'attack', amt: 16, w: 2 }], true),
];
export const BOSSES = [
  E('boss1', 'The Sunken Abbot', 1, [105, 105], 'abbot', 200, [
    { kind: 'attack', amt: 11, w: 3 }, { kind: 'debuff', status: 'weak', amt: 2, w: 1 },
    { kind: 'defend', amt: 16, w: 2 }, { kind: 'attack', amt: 6, hits: 2, w: 2 }]),
  E('boss2', 'Mother of Bells', 2, [148, 148], 'bell', 42, [
    { kind: 'attackDebuff', amt: 12, status: 'vuln', statusAmt: 1, w: 3 }, { kind: 'attack', amt: 9, hits: 2, w: 2 },
    { kind: 'buff', status: 'str', amt: 3, w: 1 }, { kind: 'defend', amt: 20, w: 1 }]),
  E('boss3', 'The Ember Leviathan', 3, [202, 202], 'leviathan', 14, [
    { kind: 'attack', amt: 18, w: 3 }, { kind: 'attack', amt: 9, hits: 3, w: 2 },
    { kind: 'debuff', status: 'ember', amt: 3, w: 1 }, { kind: 'buff', status: 'str', amt: 4, w: 1 }]),
];
export const ENEMY_BY_ID = Object.fromEntries([...ENEMIES, ...BOSSES].map((e) => [e.id, e]));

const R = (id, name, motif, hue, desc, fx) => ({ id, name, motif, hue, desc, fx });
export const RELICS = [
  R('brasslantern', 'Brass Lantern', 'lantern', 46, '+8 Max HP. Heal 8.', { maxHp: 8 }),
  R('everflame', 'Everflame Wick', 'flame', 24, 'Start each combat with 1 Strength.', { strStart: 1 }),
  R('tidecharm', 'Tide Charm', 'wave', 195, 'Start each combat with 8 Block.', { blockStart: 8 }),
  R('emberheart', 'Ember Heart', 'heart', 8, 'Enemies start combat with 3 Ember.', { emberStart: 3 }),
  R('deeppockets', 'Deep Pockets', 'coin', 50, 'Gain 25% more gold.', { goldBonus: 0.25 }),
  R('pilgrimstaff', 'Pilgrim Staff', 'staff', 36, 'Draw 1 extra card on turn 1.', { drawFirst: 1 }),
  R('bloodvial', 'Blood Vial', 'drop', 355, 'Heal 3 HP after each battle.', { healAfter: 3 }),
  R('merchantsseal', "Merchant's Seal", 'seal', 150, 'Shop prices are 20% lower.', { shopDiscount: 0.2 }),
  R('restfulmat', 'Restful Mat', 'mat', 120, 'Resting heals 50% instead of 30%.', { restHeal: 0.5 }),
  R('thorncrown', 'Thorn Crown', 'crown', 95, 'Gain 2 Thorns in every combat.', { thorns: 2 }),
  R('glasslens', 'Glass Lens', 'lens', 180, 'Card rewards offer 4 choices.', { rewardChoices: 4 }),
  R('warhorn', 'War Horn', 'horn', 30, 'Start elite and boss fights with 2 Strength.', { strElite: 2 }),
  R('phoenixfeather', 'Phoenix Feather', 'feather', 34, 'Once per run, revive at 30% HP instead of dying.', { revive: true }),
  R('coalsack', 'Coal Sack', 'coals', 18, 'Start each combat with 1 extra Energy (turn 1).', { energyFirst: 1 }),
  R('saintbone', 'Saint Bone', 'bone', 55, '+12 Max HP.', { maxHp: 12 }),
  R('mirrorcoin', 'Mirror Coin', 'coin', 210, 'Gain 75 gold now.', { goldNow: 75 }),
  R('frostbrand', 'Frost Brand', 'shard', 200, 'Your first attack each combat applies 2 Weak.', { firstWeak: 2 }),
  R('sunrelic', 'Sun Relic', 'star', 48, '+1 Energy every turn. (Unlocked by winning a run.)', { energyPerTurn: 1, locked: true }),
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const ACTS = [
  { name: 'Act I — The Flooded Nave', sky: ['#0b2233', '#123a4d', '#1a5a63'], glow: '#ffb347', water: '#0e3a44' },
  { name: 'Act II — The Bell Galleries', sky: ['#1c1430', '#33204d', '#5a2d5e'], glow: '#ffcf6e', water: '#241a3d' },
  { name: 'Act III — The Ember Deep', sky: ['#260d0d', '#471512', '#7a2410'], glow: '#ff8a3d', water: '#33100c' },
];

export const EVENTS = [
  { id: 'shrine', title: 'A Drowned Shrine', body: 'A stone saint holds out cupped hands. The water in them glows faintly warm.',
    choices: [
      { label: 'Drink deep', desc: 'Heal 25% of Max HP.', fx: { healPct: 0.25 } },
      { label: 'Offer 50 gold', desc: 'Gain a random relic.', fx: { gold: -50, relic: true }, needGold: 50 },
      { label: 'Take the offering coins', desc: 'Gain 60 gold. Lose 6 HP.', fx: { gold: 60, hp: -6 } }] },
  { id: 'smith', title: 'The Ghost Smith', body: 'A translucent smith hammers a blade that is not there. "One edge, sharpened free."',
    choices: [
      { label: 'Sharpen a card', desc: 'Upgrade a random card.', fx: { upgradeRandom: true } },
      { label: 'Melt down a card', desc: 'Remove a random starter card. Gain 40 gold.', fx: { removeStarter: true, gold: 40 } },
      { label: 'Bow and leave', desc: 'Nothing happens.', fx: {} }] },
  { id: 'library', title: 'The Sunken Library', body: 'Waterlogged hymnals drift past. One page still burns with readable fire.',
    choices: [
      { label: 'Read the burning page', desc: 'Add a random rare card to your deck.', fx: { cardRarity: 'rare' } },
      { label: 'Study quietly', desc: 'Upgrade 2 random cards.', fx: { upgradeRandom: 2 } },
      { label: 'Leave the books', desc: 'Heal 8 HP.', fx: { heal: 8 } }] },
  { id: 'gambler', title: 'The Ferryman', body: '"Coin for the crossing, or luck for the crossing. Your choice, lantern-bearer."',
    choices: [
      { label: 'Pay 40 gold', desc: 'Gain a random relic.', fx: { gold: -40, relic: true }, needGold: 40 },
      { label: 'Flip his coin', desc: '50%: gain 120 gold. Else lose 10 HP.', fx: { gamble: true } },
      { label: 'Swim', desc: 'Lose 8 HP. Gain 30 gold found below.', fx: { hp: -8, gold: 30 } }] },
  { id: 'garden', title: 'Ember Garden', body: 'Flowers of living coal bloom under black water. They are warm to the touch.',
    choices: [
      { label: 'Eat a coal blossom', desc: '+6 Max HP. Lose 4 HP.', fx: { maxHp: 6, hp: -4 } },
      { label: 'Gather blossoms', desc: 'Add a random uncommon card.', fx: { cardRarity: 'uncommon' } },
      { label: 'Rest among them', desc: 'Heal 15% of Max HP.', fx: { healPct: 0.15 } }] },
  { id: 'mirror', title: 'The Mirror Pool', body: 'Your reflection is holding a card you do not own. It smiles and offers it.',
    choices: [
      { label: 'Take the card', desc: 'Add a random card. Lose 5 HP.', fx: { cardRarity: 'any', hp: -5 } },
      { label: 'Shatter the pool', desc: 'Gain 55 gold.', fx: { gold: 55 } },
      { label: 'Look away', desc: 'Nothing happens.', fx: {} }] },
  { id: 'confession', title: 'Confessional', body: 'Behind the grille, something breathes. "Confess a card, and be lighter."',
    choices: [
      { label: 'Confess a card', desc: 'Remove a random card from your deck.', fx: { removeRandom: true } },
      { label: 'Confess your fear', desc: 'Heal 12 HP.', fx: { heal: 12 } },
      { label: 'Say nothing', desc: 'Gain 25 gold left in the box.', fx: { gold: 25 } }] },
  { id: 'forge', title: 'Abandoned Forge', body: 'The bellows still sigh on their own. Coals wait, patient as cats.',
    choices: [
      { label: 'Forge yourself', desc: '+8 Max HP.', fx: { maxHp: 8 } },
      { label: 'Forge a card', desc: 'Upgrade a random card. Gain 20 gold.', fx: { upgradeRandom: true, gold: 20 } },
      { label: 'Warm your hands', desc: 'Heal 10 HP.', fx: { heal: 10 } }] },
];
