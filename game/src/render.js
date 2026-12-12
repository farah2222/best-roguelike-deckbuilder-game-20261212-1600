// Emberbound Reliquary — canvas renderer. Everything is drawn in code:
// flooded-reliquary backdrop, procedural creatures, fanned hand of cards,
// branching map. Each frame rebuilds G.regions (clickable hit areas).

import { ACTS, CARD_BY_ID, RELIC_BY_ID, resolveCard } from './data.js';
import { intentLabel, availableNodes, nodeById } from './logic.js';

export const W = 1280, H = 800;
const FONT = '"Palatino Linotype", Palatino, Georgia, serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = 'center', font = SANS, weight = 600) {
  c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, lh, size, color) {
  c.font = `500 ${size}px ${SANS}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = s.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (c.measureText(`${line} ${w}`).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => c.fillText(l, x, y + i * lh));
  return lines.length;
}

// Deterministic pseudo-random for backdrop details (stable between frames).
function prand(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawBackdrop(c, G) {
  const act = ACTS[(G.run?.act || 1) - 1];
  const t = G.time;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, act.sky[0]); g.addColorStop(0.55, act.sky[1]); g.addColorStop(1, act.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Great arch windows with god-rays
  for (let i = 0; i < 5; i++) {
    const x = 110 + i * 265, w = 150, top = 60, bot = 560;
    const wg = c.createLinearGradient(0, top, 0, bot);
    wg.addColorStop(0, 'rgba(255,214,150,0.30)'); wg.addColorStop(1, 'rgba(255,180,90,0.02)');
    c.fillStyle = wg;
    c.beginPath();
    c.moveTo(x, bot); c.lineTo(x, top + w / 2); c.arc(x + w / 2, top + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, bot); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(10,16,24,0.55)'; c.lineWidth = 10; c.stroke();
    c.strokeStyle = 'rgba(255,205,130,0.18)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + w / 2, top); c.lineTo(x + w / 2, bot); c.stroke();
  }
  // Columns
  for (let i = 0; i < 6; i++) {
    const x = 30 + i * 248;
    const cg = c.createLinearGradient(x, 0, x + 54, 0);
    cg.addColorStop(0, 'rgba(6,10,16,0.85)'); cg.addColorStop(0.5, 'rgba(38,52,66,0.75)'); cg.addColorStop(1, 'rgba(6,10,16,0.85)');
    c.fillStyle = cg; c.fillRect(x, 0, 54, 600);
    c.fillRect(x - 8, 84, 70, 22); c.fillRect(x - 8, 540, 70, 26);
  }
  // Flood water with moving reflections
  const wy = 596;
  const water = c.createLinearGradient(0, wy, 0, H);
  water.addColorStop(0, act.water); water.addColorStop(1, '#05090f');
  c.fillStyle = water; c.fillRect(0, wy, W, H - wy);
  c.strokeStyle = 'rgba(255,200,120,0.20)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, wy); c.lineTo(W, wy); c.stroke();
  for (let i = 0; i < 46; i++) {
    const x = prand(i * 3 + 1) * W, y = wy + 8 + prand(i * 7 + 2) * (H - wy - 20);
    const len = 24 + prand(i * 5) * 90, sway = Math.sin(t * 0.9 + i * 1.7) * 7;
    c.strokeStyle = `rgba(255,${190 + Math.floor(prand(i) * 40)},120,${0.05 + prand(i * 11) * 0.13})`;
    c.lineWidth = 2 + prand(i * 13) * 2;
    c.beginPath(); c.moveTo(x + sway, y); c.lineTo(x + sway + len, y); c.stroke();
  }
  // Drifting ember motes
  for (let i = 0; i < 70; i++) {
    const speed = 9 + prand(i * 17) * 22;
    const x = (prand(i * 19) * W + Math.sin(t * 0.6 + i) * 16 + W) % W;
    const y = H - ((prand(i * 23) * H + t * speed) % H);
    const r = 1 + prand(i * 29) * 2.4;
    c.fillStyle = `rgba(255,${150 + Math.floor(prand(i * 31) * 70)},70,${0.25 + 0.45 * Math.abs(Math.sin(t * 1.4 + i * 2.1))})`;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // Vignette
  const v = c.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

function button(c, G, x, y, w, h, label, action, data = null, opts = {}) {
  const hov = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  const dis = opts.disabled;
  const g = c.createLinearGradient(0, y, 0, y + h);
  if (dis) { g.addColorStop(0, '#2a2f38'); g.addColorStop(1, '#1c2027'); }
  else if (opts.primary) { g.addColorStop(0, hov ? '#ffb45e' : '#f08c2e'); g.addColorStop(1, hov ? '#e06f14' : '#b8550d'); }
  else { g.addColorStop(0, hov ? '#3d4c5e' : '#2c3949'); g.addColorStop(1, hov ? '#2a3646' : '#1d2735'); }
  rr(c, x, y, w, h, 12); c.fillStyle = g; c.fill();
  c.strokeStyle = dis ? '#454c58' : opts.primary ? '#ffd9a0' : '#7d93ad'; c.lineWidth = hov && !dis ? 2.5 : 1.5; c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, opts.size || 19, dis ? '#7a828f' : opts.primary ? '#2a1503' : '#eaf2fb', 'center', FONT, 700);
  if (!dis) G.regions.push({ x, y, w, h, action, data });
  return hov;
}

function panel(c, x, y, w, h, alpha = 0.88) {
  rr(c, x, y, w, h, 16);
  c.fillStyle = `rgba(13,20,30,${alpha})`; c.fill();
  c.strokeStyle = 'rgba(255,190,110,0.45)'; c.lineWidth = 1.6; c.stroke();
}

// Small drawn motif icons (no emoji): flame, lantern, shield, wave, star...
export function drawMotif(c, motif, x, y, s, hue) {
  c.save(); c.translate(x, y);
  const col = `hsl(${hue} 85% 62%)`, dark = `hsl(${hue} 70% 34%)`;
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = s * 0.09; c.lineCap = 'round';
  const flame = (fx, fy, fs, fill) => {
    c.fillStyle = fill; c.beginPath();
    c.moveTo(fx, fy - fs); c.bezierCurveTo(fx + fs * 0.75, fy - fs * 0.25, fx + fs * 0.55, fy + fs * 0.7, fx, fy + fs * 0.85);
    c.bezierCurveTo(fx - fs * 0.55, fy + fs * 0.7, fx - fs * 0.75, fy - fs * 0.25, fx, fy - fs); c.fill();
  };
  switch (motif) {
    case 'flame': case 'pyre': case 'coals': flame(0, 0, s * 0.62, col); flame(0, s * 0.18, s * 0.34, '#ffe9b0'); break;
    case 'spark': case 'burst':
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.18, Math.sin(a) * s * 0.18); c.lineTo(Math.cos(a) * s * (i % 2 ? 0.42 : 0.62), Math.sin(a) * s * (i % 2 ? 0.42 : 0.62)); c.stroke(); }
      c.beginPath(); c.arc(0, 0, s * 0.16, 0, 7); c.fill(); break;
    case 'lantern':
      c.strokeRect(-s * 0.3, -s * 0.42, s * 0.6, s * 0.84);
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.42); c.lineTo(0, -s * 0.66); c.lineTo(s * 0.3, -s * 0.42); c.stroke();
      flame(0, s * 0.02, s * 0.3, '#ffd97a'); break;
    case 'shield': case 'door':
      c.beginPath(); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.48, -s * 0.38); c.lineTo(s * 0.48, s * 0.1);
      c.bezierCurveTo(s * 0.48, s * 0.45, s * 0.2, s * 0.6, 0, s * 0.68);
      c.bezierCurveTo(-s * 0.2, s * 0.6, -s * 0.48, s * 0.45, -s * 0.48, s * 0.1); c.lineTo(-s * 0.48, -s * 0.38); c.closePath();
      c.fillStyle = dark; c.fill(); c.stroke(); break;
    case 'wave':
      for (let r = -1; r <= 1; r++) { c.beginPath(); for (let i = -20; i <= 20; i++) { const px = (i / 20) * s * 0.62, py = r * s * 0.3 + Math.sin(i * 0.55 + r) * s * 0.1; i === -20 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); } break;
    case 'heart':
      c.beginPath(); c.moveTo(0, s * 0.55);
      c.bezierCurveTo(-s * 0.75, s * 0.05, -s * 0.5, -s * 0.6, 0, -s * 0.22);
      c.bezierCurveTo(s * 0.5, -s * 0.6, s * 0.75, s * 0.05, 0, s * 0.55); c.fill(); break;
    case 'star': case 'sigil':
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.26 : s * 0.62; const px = Math.cos(a) * r, py = Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); c.fill(); break;
    case 'drop': case 'flask':
      c.beginPath(); c.moveTo(0, -s * 0.62); c.bezierCurveTo(s * 0.5, -s * 0.05, s * 0.45, s * 0.55, 0, s * 0.6);
      c.bezierCurveTo(-s * 0.45, s * 0.55, -s * 0.5, -s * 0.05, 0, -s * 0.62); c.fill(); break;
    case 'crown':
      c.beginPath(); c.moveTo(-s * 0.55, s * 0.4); c.lineTo(-s * 0.55, -s * 0.3); c.lineTo(-s * 0.2, s * 0.05);
      c.lineTo(0, -s * 0.5); c.lineTo(s * 0.2, s * 0.05); c.lineTo(s * 0.55, -s * 0.3); c.lineTo(s * 0.55, s * 0.4); c.closePath(); c.fill(); break;
    case 'coin': case 'seal': case 'lens': case 'mirror': case 'hourglass':
      c.beginPath(); c.arc(0, 0, s * 0.5, 0, 7); c.fillStyle = dark; c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 0, s * 0.3, 0, 7); c.stroke();
      flame(0, 0, s * 0.2, col); break;
    case 'feather':
      c.beginPath(); c.moveTo(-s * 0.4, s * 0.6); c.bezierCurveTo(-s * 0.1, -s * 0.4, s * 0.35, -s * 0.65, s * 0.55, -s * 0.6);
      c.bezierCurveTo(s * 0.5, s * 0.1, s * 0.1, s * 0.5, -s * 0.4, s * 0.6); c.fill();
      c.strokeStyle = dark; c.beginPath(); c.moveTo(-s * 0.4, s * 0.6); c.lineTo(s * 0.45, -s * 0.5); c.stroke(); break;
    case 'hammer': case 'anvil': case 'lance': case 'shard': case 'brand': case 'staff': case 'horn': case 'gear': case 'bone': case 'mat': case 'veil': case 'smoke': case 'rain': case 'wind': case 'statue':
      c.save(); c.rotate(-0.6); c.fillRect(-s * 0.09, -s * 0.1, s * 0.18, s * 0.72); c.restore();
      c.beginPath(); c.moveTo(0, -s * 0.66); c.lineTo(s * 0.3, -s * 0.18); c.lineTo(-s * 0.3, -s * 0.18); c.closePath(); c.fill();
      flame(0, s * 0.34, s * 0.22, '#ffe9b0'); break;
    default: flame(0, 0, s * 0.55, col);
  }
  c.restore();
}

const RARITY = { starter: '#9fb4c8', common: '#c8d6e4', uncommon: '#57c8e8', rare: '#ffb347' };
const TYPE_COL = { attack: '#a63d2a', skill: '#2a5a7a', power: '#5e3a8a' };

export function drawCard(c, inst, x, y, w, h, opts = {}) {
  const card = resolveCard(inst);
  const dim = opts.dim;
  c.save();
  c.translate(x + w / 2, y + h / 2);
  if (opts.rot) c.rotate(opts.rot);
  c.translate(-w / 2, -h / 2);
  c.shadowColor = opts.glow ? 'rgba(255,170,60,0.85)' : 'rgba(0,0,0,0.55)';
  c.shadowBlur = opts.glow ? 26 : 12; c.shadowOffsetY = 5;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, dim ? '#232a33' : '#2e3d4f'); g.addColorStop(1, dim ? '#161c24' : '#18222f');
  rr(c, 0, 0, w, h, 14); c.fillStyle = g; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = RARITY[card.rarity]; c.lineWidth = opts.glow ? 3.4 : 2.2; c.stroke();
  // name banner
  rr(c, 5, 5, w - 10, 30, 9); c.fillStyle = TYPE_COL[card.type]; c.fill();
  text(c, card.name + (card.up ? '+' : ''), w / 2 + 8, 21, Math.min(16, w * 0.105), card.up ? '#aef2b0' : '#fff', 'center', FONT, 700);
  // art window
  const ag = c.createRadialGradient(w / 2, 92, 8, w / 2, 92, 78);
  ag.addColorStop(0, `hsl(${card.hue} 80% ${dim ? 22 : 42}%)`); ag.addColorStop(1, `hsl(${card.hue} 65% 12%)`);
  rr(c, 9, 40, w - 18, 92, 9); c.fillStyle = ag; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.stroke();
  c.save(); rr(c, 9, 40, w - 18, 92, 9); c.clip();
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(255,220,160,${0.12 + prand(i + card.hue) * 0.3})`;
    c.beginPath(); c.arc(14 + prand(i * 3 + card.hue) * (w - 28), 46 + prand(i * 7) * 80, 1.4, 0, 7); c.fill();
  }
  drawMotif(c, card.motif, w / 2, 87, 52, card.hue);
  c.restore();
  // type + rarity line
  text(c, `${card.type.toUpperCase()} · ${card.rarity}`, w / 2, 144, 11, RARITY[card.rarity], 'center', SANS, 700);
  // rules text
  wrap(c, card.text, w / 2, 168, w - 24, 17, 13.5, dim ? '#8b96a5' : '#e8f0f8');
  if (card.fx.exhaust) text(c, 'Exhaust', w / 2, h - 14, 11, '#c9a0e8');
  if (card.fx.retain) text(c, 'Retain', w / 2, h - 14, 11, '#9fe8c0');
  // cost orb
  const og = c.createRadialGradient(17, 15, 2, 21, 19, 19);
  og.addColorStop(0, '#ffe9b0'); og.addColorStop(0.55, '#f5a83d'); og.addColorStop(1, '#b35c0d');
  c.beginPath(); c.arc(21, 19, 17, 0, 7); c.fillStyle = og; c.fill();
  c.strokeStyle = '#fff2d0'; c.lineWidth = 2; c.stroke();
  text(c, String(card.cost), 21, 20, 19, '#331a02', 'center', FONT, 800);
  if (opts.key) {
    c.beginPath(); c.arc(w - 16, h - 16, 11, 0, 7); c.fillStyle = 'rgba(10,16,24,0.85)'; c.fill();
    c.strokeStyle = '#7d93ad'; c.stroke();
    text(c, opts.key, w - 16, h - 15, 12, '#cfe2f2');
  }
  c.restore();
  return card;
}

function hpBar(c, x, y, w, hp, maxHp, block) {
  rr(c, x, y, w, 17, 8); c.fillStyle = 'rgba(8,12,18,0.85)'; c.fill();
  const frac = Math.max(0, hp / maxHp);
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, frac > 0.35 ? '#c93b2e' : '#ff5a3c'); g.addColorStop(1, frac > 0.35 ? '#e85d3d' : '#ff8a5c');
  if (frac > 0) { rr(c, x + 2, y + 2, (w - 4) * frac, 13, 6); c.fillStyle = g; c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; rr(c, x, y, w, 17, 8); c.stroke();
  text(c, `${hp} / ${maxHp}`, x + w / 2, y + 9, 12.5, '#fff', 'center', SANS, 700);
  if (block > 0) {
    c.beginPath(); c.arc(x - 4, y + 8, 15, 0, 7); c.fillStyle = '#3d7ab8'; c.fill();
    c.strokeStyle = '#bfe0ff'; c.lineWidth = 2; c.stroke();
    text(c, String(block), x - 4, y + 9, 13, '#fff', 'center', SANS, 800);
  }
}

function statusPips(c, x, y, list) {
  let cx = x;
  for (const [label, val, col] of list) {
    if (!val) continue;
    const s = `${label} ${val}`;
    c.font = `700 11.5px ${SANS}`;
    const w = c.measureText(s).width + 14;
    rr(c, cx, y, w, 19, 9); c.fillStyle = 'rgba(8,12,18,0.82)'; c.fill();
    c.strokeStyle = col; c.lineWidth = 1.3; c.stroke();
    text(c, s, cx + w / 2, y + 10, 11.5, col);
    cx += w + 5;
  }
  return cx;
}

// Procedural creatures, one silhouette family per shape.
export function drawCreature(c, shape, x, y, s, hue, t, flash = 0) {
  c.save(); c.translate(x, y + Math.sin(t * 1.8 + x * 0.01) * 5);
  const body = flash > 0 ? '#ffffff' : `hsl(${hue} 45% 34%)`;
  const dark = flash > 0 ? '#ffd9d0' : `hsl(${hue} 55% 20%)`;
  const lite = `hsl(${hue} 80% 62%)`;
  const eye = (ex, ey, r = 0.055) => {
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(ex * s, ey * s, r * s, 0, 7); c.fill();
    c.fillStyle = '#201005'; c.beginPath(); c.arc(ex * s, ey * s, r * s * 0.45, 0, 7); c.fill();
  };
  const grad = (r) => { const g = c.createRadialGradient(-s * 0.2, -s * 0.35, s * 0.1, 0, 0, r); g.addColorStop(0, lite); g.addColorStop(0.55, body); g.addColorStop(1, dark); return g; };
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(0, s * 0.92, s * 0.62, s * 0.13, 0, 0, 7); c.fill();

  if (shape === 'wisp' || shape === 'shade' || shape === 'oracle' || shape === 'acolyte' || shape === 'abbot') {
    // hooded floating figure with tattered hem
    c.fillStyle = grad(s * 0.95);
    c.beginPath();
    c.moveTo(0, -s * 0.85);
    c.bezierCurveTo(s * 0.55, -s * 0.8, s * 0.62, -s * 0.1, s * 0.5, s * 0.75);
    for (let i = 4; i >= -4; i--) c.lineTo((i / 4) * s * 0.5, s * (0.75 + (i % 2 ? 0.16 : 0)));
    c.bezierCurveTo(-s * 0.62, -s * 0.1, -s * 0.55, -s * 0.8, 0, -s * 0.85);
    c.fill();
    c.fillStyle = dark; c.beginPath(); c.ellipse(0, -s * 0.42, s * 0.3, s * 0.36, 0, 0, 7); c.fill();
    eye(-0.13, -0.46); eye(0.13, -0.46);
    if (shape === 'abbot' || shape === 'oracle') { // mitre / halo
      c.strokeStyle = '#ffd97a'; c.lineWidth = s * 0.05;
      c.beginPath(); c.ellipse(0, -s * 0.92, s * 0.34, s * 0.11, 0, 0, 7); c.stroke();
    }
    drawMotif(c, 'lantern', s * 0.55, s * 0.25, s * 0.34, 46);
  } else if (shape === 'crab') {
    c.fillStyle = grad(s * 0.8);
    c.beginPath(); c.ellipse(0, s * 0.15, s * 0.72, s * 0.5, 0, 0, 7); c.fill();
    for (const dir of [-1, 1]) {
      c.strokeStyle = dark; c.lineWidth = s * 0.09; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(dir * s * 0.55, s * (0.3 + i * 0.16)); c.lineTo(dir * s * 0.95, s * (0.55 + i * 0.18)); c.stroke(); }
      c.fillStyle = body; c.beginPath(); c.arc(dir * s * 0.82, -s * 0.28, s * 0.3, 0, 7); c.fill();
      c.fillStyle = dark; c.beginPath(); c.moveTo(dir * s * 0.82, -s * 0.28); c.lineTo(dir * s * 1.12, -s * 0.52); c.lineTo(dir * s * 0.95, -s * 0.12); c.closePath(); c.fill();
    }
    eye(-0.2, -0.28, 0.07); eye(0.2, -0.28, 0.07);
    drawMotif(c, 'gem', 0, s * 0.1, s * 0.3, hue);
  } else if (shape === 'eel' || shape === 'serpent' || shape === 'leviathan') {
    c.strokeStyle = body; c.lineCap = 'round';
    for (let seg = 0; seg < 7; seg++) {
      const px = -s * 0.75 + seg * s * 0.24, py = s * 0.55 - Math.sin(seg * 0.9 + t * 2) * s * 0.22 - seg * s * 0.1;
      c.lineWidth = s * (0.34 - seg * 0.02);
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 0.26, s * 0.55 - Math.sin((seg + 1) * 0.9 + t * 2) * s * 0.22 - (seg + 1) * s * 0.1); c.stroke();
    }
    const hx = s * 0.85, hy = -s * 0.42;
    c.fillStyle = grad(s * 0.5); c.beginPath(); c.ellipse(hx, hy, s * 0.42, s * 0.32, -0.3, 0, 7); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); const tx = hx + s * (0.02 + i * 0.11); c.moveTo(tx, hy + s * 0.18); c.lineTo(tx + s * 0.05, hy + s * 0.34); c.lineTo(tx + s * 0.1, hy + s * 0.18); c.fill(); }
    eye(0.78, -0.55, 0.07);
    drawMotif(c, 'lantern', hx - s * 0.1, hy - s * 0.55, s * 0.36, 50);
  } else if (shape === 'fungus' || shape === 'choir') {
    c.fillStyle = grad(s * 0.7);
    c.beginPath(); c.moveTo(-s * 0.28, s * 0.85); c.quadraticCurveTo(-s * 0.34, 0, -s * 0.2, -s * 0.3);
    c.lineTo(s * 0.2, -s * 0.3); c.quadraticCurveTo(s * 0.34, 0, s * 0.28, s * 0.85); c.closePath(); c.fill();
    c.fillStyle = `hsl(${hue} 65% 42%)`;
    c.beginPath(); c.ellipse(0, -s * 0.38, s * 0.78, s * 0.42, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,240,200,0.8)';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-s * 0.5 + prand(i * 3 + hue) * s, -s * 0.45 - prand(i * 7) * s * 0.25, s * 0.07, 0, 7); c.fill(); }
    eye(-0.14, 0.05); eye(0.14, 0.05);
    if (shape === 'choir') { eye(-0.42, 0.3, 0.045); eye(0.42, 0.3, 0.045); }
  } else if (shape === 'moth') {
    for (const dir of [-1, 1]) {
      const flap = Math.sin(t * 6) * 0.25;
      c.fillStyle = `hsla(${hue} 70% 55% / 0.85)`;
      c.beginPath(); c.ellipse(dir * s * 0.55, -s * 0.25, s * 0.58, s * 0.3, dir * (-0.6 + flap), 0, 7); c.fill();
      c.beginPath(); c.ellipse(dir * s * 0.45, s * 0.3, s * 0.45, s * 0.24, dir * (0.7 - flap), 0, 7); c.fill();
      c.fillStyle = 'rgba(255,233,168,0.9)'; c.beginPath(); c.arc(dir * s * 0.72, -s * 0.42, s * 0.11, 0, 7); c.fill();
    }
    c.fillStyle = grad(s * 0.55); c.beginPath(); c.ellipse(0, 0, s * 0.26, s * 0.62, 0, 0, 7); c.fill();
    eye(-0.1, -0.42, 0.06); eye(0.1, -0.42, 0.06);
  } else if (shape === 'bell') {
    const swing = Math.sin(t * 1.6) * 0.08;
    c.rotate(swing);
    c.fillStyle = grad(s * 0.9);
    c.beginPath(); c.moveTo(-s * 0.22, -s * 0.8); c.lineTo(s * 0.22, -s * 0.8);
    c.bezierCurveTo(s * 0.4, -s * 0.2, s * 0.55, s * 0.35, s * 0.72, s * 0.62);
    c.lineTo(-s * 0.72, s * 0.62); c.bezierCurveTo(-s * 0.55, s * 0.35, -s * 0.4, -s * 0.2, -s * 0.22, -s * 0.8); c.fill();
    c.fillStyle = dark; c.fillRect(-s * 0.72, s * 0.5, s * 1.44, s * 0.14);
    c.beginPath(); c.arc(0, s * 0.82, s * 0.17, 0, 7); c.fillStyle = body; c.fill();
    eye(-0.18, -0.05, 0.07); eye(0.18, -0.05, 0.07);
    c.strokeStyle = dark; c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(-s * 0.3, s * 0.3); c.quadraticCurveTo(0, s * 0.12, s * 0.3, s * 0.3); c.stroke();
  } else { // statue / knight / golem — armored humanoid
    c.fillStyle = grad(s * 0.9);
    rr(c, -s * 0.42, -s * 0.25, s * 0.84, s * 1.05, s * 0.18); c.fill(); // torso
    c.beginPath(); c.arc(0, -s * 0.52, s * 0.34, 0, 7); c.fill(); // helm
    c.fillStyle = dark; c.fillRect(-s * 0.3, -s * 0.58, s * 0.6, s * 0.13); // visor
    eye(-0.13, -0.52, 0.05); eye(0.13, -0.52, 0.05);
    if (shape === 'knight') { c.fillStyle = `hsl(${hue} 80% 45%)`; c.beginPath(); c.moveTo(0, -s * 0.86); c.quadraticCurveTo(s * 0.45, -s * 0.95, s * 0.4, -s * 0.55); c.quadraticCurveTo(s * 0.12, -s * 0.72, 0, -s * 0.7); c.fill(); }
    for (const dir of [-1, 1]) {
      c.fillStyle = body; c.beginPath(); c.arc(dir * s * 0.52, -s * 0.18, s * 0.24, 0, 7); c.fill(); // pauldrons
      c.strokeStyle = dark; c.lineWidth = s * 0.17; c.lineCap = 'round';
      c.beginPath(); c.moveTo(dir * s * 0.52, -s * 0.1); c.lineTo(dir * s * 0.66, s * 0.5); c.stroke();
    }
    drawMotif(c, shape === 'golem' ? 'flame' : 'shield', 0, s * 0.28, s * 0.42, hue);
    if (shape === 'statue') { c.strokeStyle = 'rgba(180,220,255,0.75)'; c.lineWidth = s * 0.035; for (const dir of [-1, 1]) { c.beginPath(); c.moveTo(dir * s * 0.13, -s * 0.45); c.lineTo(dir * s * 0.13, -s * 0.05); c.stroke(); } }
  }
  c.restore();
}

function drawPlayer(c, G, x, y) {
  const t = G.time;
  // lantern glow
  const glow = c.createRadialGradient(x + 62, y - 6, 6, x + 62, y - 6, 190);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,150,50,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(x + 62, y - 6, 190, 0, 7); c.fill();
  c.save(); c.translate(x, y + Math.sin(t * 2) * 3);
  c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(0, 108, 62, 13, 0, 0, 7); c.fill();
  const cloak = c.createLinearGradient(0, -110, 0, 110);
  cloak.addColorStop(0, '#7a4a21'); cloak.addColorStop(0.5, '#5e3418'); cloak.addColorStop(1, '#38200e');
  c.fillStyle = cloak;
  c.beginPath(); c.moveTo(0, -104);
  c.bezierCurveTo(48, -96, 56, -10, 46, 104); c.lineTo(-46, 104);
  c.bezierCurveTo(-56, -10, -48, -96, 0, -104); c.fill();
  c.strokeStyle = '#ffb45e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-46, 104); c.lineTo(46, 104); c.stroke();
  c.fillStyle = '#2a1a0c'; c.beginPath(); c.ellipse(0, -66, 27, 32, 0, 0, 7); c.fill();
  c.fillStyle = '#ffe9a8';
  c.beginPath(); c.arc(-10, -70, 4.4, 0, 7); c.arc(10, -70, 4.4, 0, 7); c.fill();
  // scarf + belt
  c.fillStyle = '#c93b2e'; rr(c, -30, -42, 60, 15, 7); c.fill();
  c.fillStyle = '#241407'; c.fillRect(-44, 22, 88, 13);
  c.fillStyle = '#f5a83d'; c.fillRect(-11, 24, 22, 9);
  // arm to lantern
  c.strokeStyle = '#5e3418'; c.lineWidth = 17; c.lineCap = 'round';
  c.beginPath(); c.moveTo(36, -28); c.quadraticCurveTo(66, -18, 62, -30); c.stroke();
  c.restore();
  drawMotif(c, 'lantern', x + 62, y - 2 + Math.sin(t * 2) * 3, 46, 46);
}

function topBar(c, G) {
  const run = G.run;
  c.fillStyle = 'rgba(8,13,20,0.88)'; c.fillRect(0, 0, W, 52);
  c.strokeStyle = 'rgba(255,190,110,0.4)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, 52); c.lineTo(W, 52); c.stroke();
  drawMotif(c, 'heart', 34, 26, 24, 350);
  text(c, `${run.hp} / ${run.maxHp}`, 58, 27, 19, run.hp <= run.maxHp * 0.3 ? '#ff7a5c' : '#fff', 'left', SANS, 800);
  drawMotif(c, 'coin', 196, 26, 24, 50);
  text(c, String(run.gold), 220, 27, 19, '#ffd97a', 'left', SANS, 800);
  text(c, `${ACTS[run.act - 1].name} · Floor ${run.floor + 1}/24`, 330, 27, 16.5, '#cfe2f2', 'left', FONT, 700);
  // relics
  let rx = 700;
  for (const id of run.relics) {
    const r = RELIC_BY_ID[id];
    const hov = Math.abs(G.mouse.x - rx) < 17 && Math.abs(G.mouse.y - 26) < 20;
    c.beginPath(); c.arc(rx, 26, hov ? 19 : 16, 0, 7);
    c.fillStyle = 'rgba(30,42,58,0.95)'; c.fill();
    c.strokeStyle = `hsl(${r.hue} 80% 60%)`; c.lineWidth = 1.8; c.stroke();
    drawMotif(c, r.motif, rx, 26, 22, r.hue);
    if (hov) G.tooltip = `${r.name} — ${r.desc}`;
    rx += 40;
  }
  text(c, `Deck ${run.deck.length}`, 1086, 27, 16, '#cfe2f2', 'right', SANS, 700);
  button(c, G, 1100, 9, 76, 34, 'Deck [D]', 'deck', null, { size: 14 });
  button(c, G, 1184, 9, 84, 34, G.muted ? 'Unmute' : 'Mute [M]', 'mute', null, { size: 14 });
}

function intentBubble(c, e, x, y, t) {
  const m = e.intent;
  const label = intentLabel(e);
  const icons = { attack: 'lance', attackDebuff: 'brand', defend: 'shield', buff: 'crown', debuff: 'smoke' };
  const cols = { attack: '#ff6a4d', attackDebuff: '#ff9a4d', defend: '#6ab8ff', buff: '#ffd97a', debuff: '#c9a0e8' };
  const bob = Math.sin(t * 2.6 + x * 0.02) * 4;
  c.font = `800 17px ${SANS}`;
  const w = Math.max(74, c.measureText(label).width + 52);
  rr(c, x - w / 2, y + bob, w, 38, 19);
  c.fillStyle = 'rgba(10,15,22,0.92)'; c.fill();
  c.strokeStyle = cols[m.kind]; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.moveTo(x - 8, y + 38 + bob); c.lineTo(x + 8, y + 38 + bob); c.lineTo(x, y + 50 + bob); c.closePath();
  c.fillStyle = 'rgba(10,15,22,0.92)'; c.fill();
  drawMotif(c, icons[m.kind], x - w / 2 + 22, y + 19 + bob, 26, m.kind === 'defend' ? 205 : m.kind === 'buff' ? 46 : m.kind === 'debuff' ? 275 : 12);
  text(c, label, x + 14, y + 20 + bob, 17, cols[m.kind], 'center', SANS, 800);
}

function drawCombat(c, G) {
  const { run, combat } = G;
  const p = combat.player;
  topBar(c, G);
  text(c, combat.nodeType === 'boss' ? 'BOSS' : combat.nodeType === 'elite' ? 'ELITE' : `Turn ${combat.turn}`,
    W / 2, 76, 17, combat.nodeType === 'battle' ? '#9fb4c8' : '#ffb45e', 'center', FONT, 800);

  // player
  const px = 215, py = 395;
  drawPlayer(c, G, px, py);
  text(c, 'Lantern-Smith', px, py - 150, 18, '#ffe9c9', 'center', FONT, 700);
  hpBar(c, px - 82, py + 122, 164, run.hp, run.maxHp, p.block);
  statusPips(c, px - 82, py + 146, [
    ['STR', p.str, '#ffb45e'], ['DEX', p.dex, '#8ad8a8'], ['THORN', p.thorns, '#a8e063'],
    ['VULN', p.vuln, '#ff8a6a'], ['WEAK', p.weak, '#c9a0e8'], ['EMBER', p.ember, '#ff7a3c'],
  ]);

  // enemies
  const alive = combat.enemies;
  const slots = alive.length === 1 ? [880] : alive.length === 2 ? [745, 1025] : [640, 880, 1120];
  combat.enemyPos = [];
  alive.forEach((e, i) => {
    const ex = slots[i], ey = e.boss ? 360 : 385, s = e.boss ? 138 : e.elite ? 112 : 96;
    combat.enemyPos.push({ x: ex, y: ey, s });
    if (!e.alive) {
      c.save(); c.globalAlpha = 0.25; drawCreature(c, e.shape, ex, ey + 40, s * 0.8, e.hue, G.time); c.restore();
      text(c, 'slain', ex, ey + 130, 15, '#7a8a9a');
      return;
    }
    const targeted = G.selectedCard !== null && resolveCard(combat.hand[G.selectedCard] || { id: 'strike' }).target === 'enemy';
    if (targeted) {
      c.strokeStyle = `rgba(255,90,60,${0.6 + 0.4 * Math.sin(G.time * 6)})`; c.lineWidth = 3;
      c.setLineDash([8, 7]); c.beginPath(); c.ellipse(ex, ey, s * 0.95, s * 1.05, 0, 0, 7); c.stroke(); c.setLineDash([]);
    }
    const flash = G.flash.get(e) > G.time ? 1 : 0;
    const lunge = G.lunge.get(e) > G.time ? -46 : 0;
    drawCreature(c, e.shape, ex + lunge, ey, s, e.hue, G.time, flash);
    intentBubble(c, e, ex, ey - s - 92, G.time);
    text(c, e.name + (e.boss && e.phase === 2 ? ' — ENRAGED' : ''), ex, ey - s - 22, e.boss ? 21 : 17.5,
      e.boss ? '#ffb45e' : '#f2e8d8', 'center', FONT, 700);
    hpBar(c, ex - 84, ey + s * 0.98, 168, e.hp, e.maxHp, e.block);
    statusPips(c, ex - 84, ey + s * 0.98 + 22, [
      ['STR', e.str, '#ffb45e'], ['VULN', e.vuln, '#ff8a6a'], ['WEAK', e.weak, '#c9a0e8'], ['EMBER', e.ember, '#ff7a3c'],
    ]);
    G.regions.push({ x: ex - s, y: ey - s, w: s * 2, h: s * 2.1, action: 'enemy', data: i });
  });

  // energy orb
  const exx = 92, eyy = 668;
  const og = c.createRadialGradient(exx - 12, eyy - 14, 6, exx, eyy, 52);
  og.addColorStop(0, '#ffe9b0'); og.addColorStop(0.55, '#f5a83d'); og.addColorStop(1, '#9c4f08');
  c.beginPath(); c.arc(exx, eyy, 50, 0, 7); c.fillStyle = og; c.fill();
  c.strokeStyle = '#fff2d0'; c.lineWidth = 3; c.stroke();
  text(c, `${p.energy}/${p.maxEnergy + p.energyPerTurn}`, exx, eyy - 4, 30, '#331a02', 'center', FONT, 800);
  text(c, 'ENERGY', exx, eyy + 24, 12, '#5e3410', 'center', SANS, 800);

  // piles
  const pile = (x, y, label, n, col) => {
    rr(c, x, y, 62, 84, 9); c.fillStyle = 'rgba(20,30,44,0.95)'; c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    drawMotif(c, 'lantern', x + 31, y + 30, 34, 46);
    text(c, String(n), x + 31, y + 62, 18, '#fff', 'center', SANS, 800);
    text(c, label, x + 31, y + 98, 12, '#9fb4c8');
  };
  pile(168, 622, 'Draw', combat.draw.length, '#57c8e8');
  pile(1050, 622, 'Discard', combat.discard.length, '#9fb4c8');
  pile(1130, 622, 'Exhaust', combat.exhaust.length, '#c9a0e8');

  // hand of fanned cards
  const hand = combat.hand, cw = 150, ch = 222;
  const spread = Math.min(143, 720 / Math.max(1, hand.length));
  const startX = W / 2 - ((hand.length - 1) * spread) / 2 - cw / 2;
  G.handPos = [];
  hand.forEach((inst, i) => {
    const card = resolveCard(inst);
    const hov = G.hoverCard === i, sel = G.selectedCard === i;
    const cx = startX + i * spread;
    const cy = 800 - ch + 12 - (hov || sel ? 54 : 0) + Math.abs(i - (hand.length - 1) / 2) * 7;
    const rot = (i - (hand.length - 1) / 2) * 0.045;
    G.handPos.push({ x: cx, y: cy, w: cw, h: ch });
    drawCard(c, inst, cx, cy, cw, ch, { rot: hov || sel ? 0 : rot, dim: card.cost > p.energy, glow: sel || (hov && card.cost <= p.energy), key: String(i + 1) });
    G.regions.push({ x: cx, y: cy, w: cw, h: ch, action: 'card', data: i });
  });
  if (G.selectedCard !== null) {
    const card = resolveCard(hand[G.selectedCard]);
    text(c, card.target === 'enemy' ? 'Choose a target (click an enemy) — Esc to cancel' : 'Click again to play — Esc to cancel',
      W / 2, 548, 17, '#ffd97a', 'center', FONT, 700);
  }

  button(c, G, 1136, 512, 128, 54, 'End Turn [E]', 'endTurn', null, { primary: true, size: 17 });
  if (G.message) text(c, G.message, W / 2, 578, 16.5, '#ffe9c9', 'center', FONT, 600);
  const lastLog = combat.log[combat.log.length - 1];
  if (lastLog) text(c, lastLog, 24, 578, 14, 'rgba(200,216,232,0.75)', 'left');
}

const NODE_STYLE = {
  battle: ['lance', 12, 'Battle'], elite: ['crown', 0, 'ELITE'], rest: ['heart', 350, 'Rest'],
  shop: ['coin', 50, 'Shop'], event: ['star', 275, 'Event'], treasure: ['gem', 160, 'Treasure'], boss: ['flame', 8, 'BOSS'],
};
function drawMap(c, G) {
  const run = G.run;
  topBar(c, G);
  text(c, ACTS[run.act - 1].name, W / 2, 88, 30, '#ffe9c9', 'center', FONT, 800);
  text(c, 'Choose your path through the reliquary', W / 2, 118, 16, '#9fb4c8');
  const map = run.maps[run.act - 1];
  const avail = new Set(availableNodes(run).map((n) => n.id));
  const pos = (n) => ({ x: 150 + n.x * 980, y: 700 - n.floor * 72 });
  // paths
  for (const n of map.nodes) {
    const a = pos(n);
    for (const id of n.next) {
      const m = nodeById(run, id), b = pos(m);
      const live = avail.has(id) && (run.currentNode === n.id || !run.currentNode);
      const walked = run.visited.has(n.id) && run.visited.has(id);
      c.strokeStyle = walked ? 'rgba(255,180,90,0.95)' : live ? 'rgba(255,214,140,0.85)' : 'rgba(150,175,200,0.30)';
      c.lineWidth = walked || live ? 3.4 : 2;
      c.setLineDash(live ? [7, 6] : []);
      c.beginPath(); c.moveTo(a.x, a.y);
      c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 12, b.x, b.y); c.stroke();
      c.setLineDash([]);
    }
  }
  for (const n of map.nodes) {
    const { x, y } = pos(n);
    const [motif, hue, label] = NODE_STYLE[n.type];
    const isAvail = avail.has(n.id), isCur = run.currentNode === n.id, done = run.visited.has(n.id);
    const r = n.type === 'boss' ? 34 : n.type === 'elite' ? 30 : 26;
    const hov = Math.hypot(G.mouse.x - x, G.mouse.y - y) < r + 6;
    if (isAvail) {
      const pulse = 1 + Math.sin(G.time * 4) * 0.09;
      c.beginPath(); c.arc(x, y, (r + 9) * pulse, 0, 7);
      c.strokeStyle = 'rgba(255,200,110,0.85)'; c.lineWidth = 3; c.stroke();
    }
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 4, x, y, r);
    g.addColorStop(0, done ? '#4a4238' : `hsl(${hue} 55% ${hov && isAvail ? 48 : 34}%)`);
    g.addColorStop(1, done ? '#2a251f' : `hsl(${hue} 60% 16%)`);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill();
    c.strokeStyle = isCur ? '#fff2d0' : done ? '#6a5f4c' : `hsl(${hue} 85% 65%)`;
    c.lineWidth = isCur ? 3.6 : 2.2; c.stroke();
    drawMotif(c, motif, x, y, r * 1.05, hue);
    if (done && !isCur) text(c, '✓', x + r * 0.75, y - r * 0.75, 17, '#aef2b0', 'center', SANS, 800);
    if (isCur) text(c, 'YOU', x, y + r + 15, 12.5, '#fff2d0', 'center', SANS, 800);
    else if (n.type === 'boss') text(c, label, x, y - r - 13, 13, '#ffb45e', 'center', SANS, 800);
    else if (hov || n.type === 'elite') text(c, label, x, y + r + 14, 13, '#e8f0f8', 'center', SANS, 700);
    if (isAvail) G.regions.push({ x: x - r - 6, y: y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', data: n.id });
  }
  // legend
  let lx = 70;
  for (const [type, [motif, hue, label]] of Object.entries(NODE_STYLE)) {
    drawMotif(c, motif, lx, 762, 22, hue);
    text(c, label, lx + 16, 763, 13.5, '#cfe2f2', 'left');
    lx += 128;
  }
  if (G.message) text(c, G.message, W / 2, 140, 17, '#ffd97a', 'center', FONT, 700);
}

function drawTitle(c, G) {
  const t = G.time;
  drawPlayer(c, G, 250, 470);
  drawCreature(c, 'leviathan', 1010, 430, 130, 14, t);
  drawCreature(c, 'wisp', 880, 300, 62, 195, t);
  drawCreature(c, 'bell', 1120, 240, 66, 45, t);
  text(c, 'EMBERBOUND', W / 2, 128, 84, '#ffe9c9', 'center', FONT, 800);
  text(c, 'R E L I Q U A R Y', W / 2, 196, 44, '#ffb45e', 'center', FONT, 700);
  text(c, 'A roguelike deckbuilder — descend the flooded reliquary,', W / 2, 244, 19, '#d8e6f2', 'center', FONT, 600);
  text(c, 'build your deck, and relight the Ember Deep.', W / 2, 272, 19, '#d8e6f2', 'center', FONT, 600);
  const m = G.meta;
  button(c, G, W / 2 - 170, 312, 340, 60, 'Begin the Descent', 'newRun', null, { primary: true, size: 23 });
  button(c, G, W / 2 - 170, 386, 340, 52, 'Daily Seed Run', 'dailyRun', null, { size: 19 });
  button(c, G, W / 2 - 170, 450, 164, 48, 'How to Play', 'help', null, { size: 17 });
  button(c, G, W / 2 + 6, 450, 164, 48, G.muted ? 'Unmute' : 'Mute [M]', 'mute', null, { size: 17 });
  // ascension selector
  text(c, `Ascension ${G.ascension}${G.ascension ? ' — harder, richer score' : ' — the gentle flood'}`, W / 2, 532, 16.5, '#ffd97a');
  button(c, G, W / 2 - 150, 548, 52, 40, '−', 'ascDown', null, { size: 22, disabled: G.ascension <= 0 });
  button(c, G, W / 2 + 98, 548, 52, 40, '+', 'ascUp', null, { size: 22, disabled: G.ascension >= m.ascensionUnlocked });
  text(c, `Seed: ${G.seedLabel}   ·   click to reroll`, W / 2, 616, 15, '#9fb4c8');
  G.regions.push({ x: W / 2 - 190, y: 600, w: 380, h: 32, action: 'rerollSeed' });
  panel(c, W / 2 - 330, 644, 660, 104, 0.72);
  text(c, `Runs ${m.runs} · Victories ${m.wins} · Best floor ${m.bestFloor}/24 · Best score ${m.bestScore}`, W / 2, 672, 16.5, '#e8f0f8');
  const unlocks = [...m.unlocked];
  text(c, unlocks.length ? `Unlocked: ${unlocks.map((id) => CARD_BY_ID[id]?.name || RELIC_BY_ID[id]?.name || id).join(', ')}`
    : 'Win runs to unlock new cards, a relic, and higher Ascension.', W / 2, 700, 14.5, '#9fd8b0');
  if (m.history.length) {
    const h = m.history[m.history.length - 1];
    text(c, `Last run: ${h.won ? 'VICTORY' : `fell on floor ${h.floor}`} · score ${h.score} · seed ${h.seed}`, W / 2, 726, 14, '#9fb4c8');
  }
  text(c, 'Keyboard: 1-9 play card · E end turn · D deck · M mute · Esc close', W / 2, 776, 13.5, 'rgba(200,216,232,0.7)');
}

function drawReward(c, G) {
  const { run, reward } = G;
  topBar(c, G);
  text(c, reward.title || 'Victory!', W / 2, 116, 44, '#ffe9c9', 'center', FONT, 800);
  text(c, `Spoils: +${reward.gold} gold${reward.relicName ? ` · Relic found: ${reward.relicName}` : ''}`, W / 2, 158, 19, '#ffd97a');
  if (reward.relicId) {
    const r = RELIC_BY_ID[reward.relicId];
    panel(c, W / 2 - 260, 182, 520, 64);
    drawMotif(c, r.motif, W / 2 - 218, 214, 40, r.hue);
    text(c, r.name, W / 2 + 16, 202, 19, '#fff', 'center', FONT, 700);
    text(c, r.desc, W / 2 + 16, 228, 14.5, '#cfe2f2');
  }
  text(c, 'Choose a card for your deck — or skip to keep it lean', W / 2, 282, 18, '#d8e6f2', 'center', FONT, 600);
  const n = reward.choices.length, cw = 196, ch = 284, gap = 34;
  const startX = W / 2 - (n * cw + (n - 1) * gap) / 2;
  reward.choices.forEach((id, i) => {
    const x = startX + i * (cw + gap), hov = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= 306 && G.mouse.y <= 306 + ch;
    drawCard(c, { id, up: false }, x, 306 - (hov ? 14 : 0), cw, ch, { glow: hov, key: String(i + 1) });
    G.regions.push({ x, y: 292, w: cw, h: ch + 14, action: 'rewardCard', data: i });
  });
  button(c, G, W / 2 - 110, 636, 220, 52, 'Skip card', 'rewardSkip', null, { size: 18 });
  text(c, `Deck: ${run.deck.length} cards · HP ${run.hp}/${run.maxHp}`, W / 2, 722, 15, '#9fb4c8');
}

function drawShop(c, G) {
  const { run, shop } = G;
  topBar(c, G);
  text(c, "The Drowned Merchant's Stall", W / 2, 104, 36, '#ffe9c9', 'center', FONT, 800);
  text(c, `"Everything must go — the water is rising."   Your gold: ${run.gold}`, W / 2, 140, 16.5, '#ffd97a', 'center', FONT, 600);
  shop.cards.forEach((item, i) => {
    const x = 92 + i * 224, y = 176, cw = 192, ch = 278;
    if (item.sold) { panel(c, x, y, cw, ch, 0.5); text(c, 'SOLD', x + cw / 2, y + ch / 2, 26, '#7a8a9a', 'center', FONT, 800); return; }
    const afford = run.gold >= item.price;
    const hov = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= y && G.mouse.y <= y + ch;
    drawCard(c, { id: item.id, up: false }, x, y - (hov && afford ? 10 : 0), cw, ch, { dim: !afford, glow: hov && afford });
    drawMotif(c, 'coin', x + cw / 2 - 34, y + ch + 26, 24, 50);
    text(c, `${item.price} gold`, x + cw / 2 + 12, y + ch + 27, 17, afford ? '#ffd97a' : '#ff8a6a', 'center', SANS, 800);
    if (afford) G.regions.push({ x, y: y - 12, w: cw, h: ch + 52, action: 'shopCard', data: i });
  });
  shop.relics.forEach((item, i) => {
    const x = 300 + i * 380, y = 548;
    panel(c, x, y, 340, 78);
    const r = RELIC_BY_ID[item.id];
    if (item.sold) { text(c, 'SOLD', x + 170, y + 40, 22, '#7a8a9a', 'center', FONT, 800); return; }
    drawMotif(c, r.motif, x + 42, y + 39, 44, r.hue);
    text(c, r.name, x + 76, y + 24, 17.5, '#fff', 'left', FONT, 700);
    text(c, r.desc, x + 76, y + 50, 13, '#cfe2f2', 'left');
    const afford = run.gold >= item.price;
    text(c, `${item.price}g`, x + 316, y + 40, 18, afford ? '#ffd97a' : '#ff8a6a', 'right', SANS, 800);
    if (afford) G.regions.push({ x, y, w: 340, h: 78, action: 'shopRelic', data: i });
  });
  button(c, G, 92, 548, 180, 78, shop.removed ? 'Removal used' : `Remove card · ${shop.removePrice}g`, 'shopRemove', null,
    { size: 16, disabled: shop.removed || run.gold < shop.removePrice });
  button(c, G, W / 2 - 120, 676, 240, 54, 'Leave shop', 'leave', null, { primary: true, size: 19 });
  if (G.message) text(c, G.message, W / 2, 756, 16, '#aef2b0');
}

function drawRest(c, G) {
  topBar(c, G);
  text(c, 'A Dry Alcove', W / 2, 150, 42, '#ffe9c9', 'center', FONT, 800);
  text(c, 'The lantern burns steady here. The water cannot reach you — for now.', W / 2, 196, 18, '#d8e6f2', 'center', FONT, 600);
  drawPlayer(c, G, W / 2, 380);
  const heal = G.restHeal;
  button(c, G, W / 2 - 330, 540, 310, 84, `Rest — heal ${heal} HP`, 'restHeal', null, { primary: true, size: 20 });
  text(c, `HP ${G.run.hp}/${G.run.maxHp} → ${Math.min(G.run.maxHp, G.run.hp + heal)}`, W / 2 - 175, 646, 15, '#9fd8b0');
  button(c, G, W / 2 + 20, 540, 310, 84, 'Smith — upgrade a card', 'restUpgrade', null, { size: 20 });
  text(c, 'Upgraded cards gain stronger numbers (+)', W / 2 + 175, 646, 15, '#9fb4c8');
}

function drawEvent(c, G) {
  topBar(c, G);
  const ev = G.event;
  panel(c, W / 2 - 420, 130, 840, 190);
  text(c, ev.title, W / 2, 178, 36, '#ffe9c9', 'center', FONT, 800);
  wrap(c, ev.body, W / 2, 232, 740, 26, 18, '#d8e6f2');
  if (G.eventResult) {
    text(c, G.eventResult, W / 2, 400, 21, '#aef2b0', 'center', FONT, 700);
    button(c, G, W / 2 - 120, 448, 240, 54, 'Continue', 'leave', null, { primary: true, size: 19 });
    return;
  }
  ev.choices.forEach((ch, i) => {
    const y = 356 + i * 96;
    const dis = ch.needGold && G.run.gold < ch.needGold;
    button(c, G, W / 2 - 340, y, 680, 80, '', 'eventChoice', i, { disabled: dis });
    text(c, ch.label + (dis ? `  (needs ${ch.needGold} gold)` : ''), W / 2, y + 27, 20, dis ? '#7a828f' : '#fff', 'center', FONT, 700);
    text(c, ch.desc, W / 2, y + 55, 15, dis ? '#6a7280' : '#cfe2f2');
  });
}

function drawEnd(c, G) {
  const run = G.run, won = run.won;
  if (won) { drawCreature(c, 'leviathan', W / 2, 300, 110, 14, G.time); }
  text(c, won ? 'THE EMBER DEEP IS RELIT' : 'THE LANTERN GOES OUT', W / 2, 150, 52, won ? '#ffe9c9' : '#c8d6e4', 'center', FONT, 800);
  text(c, won ? 'You climb from the reliquary as dawn breaks over still water.'
    : `The reliquary keeps another lantern. You fell on floor ${run.floor} of 24.`, W / 2, 200, 19, '#d8e6f2', 'center', FONT, 600);
  panel(c, W / 2 - 300, 440, 600, 196);
  const rows = [
    ['Seed', run.seed + (run.daily ? ' (daily)' : '')], ['Ascension', run.ascension],
    ['Floors cleared', `${run.floor}/24`], ['Enemies slain', run.kills], ['Elites felled', run.elites],
    ['Deck size', run.deck.length], ['Relics', run.relics.length], ['Gold', run.gold],
    ['SCORE', G.finalScore],
  ];
  rows.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 270 + col * 300, y = 472 + row * 34;
    text(c, k, x, y, 15.5, '#9fb4c8', 'left');
    text(c, String(v), x + 170, y, k === 'SCORE' ? 22 : 16.5, k === 'SCORE' ? '#ffd97a' : '#fff', 'left', SANS, 800);
  });
  if (G.unlockNote) text(c, G.unlockNote, W / 2, 664, 17, '#aef2b0', 'center', FONT, 700);
  button(c, G, W / 2 - 260, 692, 250, 56, 'Descend Again', 'newRun', null, { primary: true, size: 20 });
  button(c, G, W / 2 + 10, 692, 250, 56, 'Title Screen', 'title', null, { size: 20 });
}

function drawHelp(c, G) {
  panel(c, 190, 70, 900, 660, 0.94);
  text(c, 'How to Play', W / 2, 122, 38, '#ffe9c9', 'center', FONT, 800);
  const lines = [
    'You are the lantern-smith. Cross 3 acts of the flooded reliquary —',
    '8 floors each, a boss at the end of every act — and relight the Ember Deep.',
    '',
    'MAP — Click a glowing node: Battle, Elite (hard, relic reward), Rest',
    '(heal or upgrade a card), Shop (buy / remove cards), Event, Treasure, Boss.',
    '',
    'COMBAT — You have 3 Energy each turn and draw 5 cards. Click a card,',
    'then click an enemy if it needs a target (keys 1-9 work too). Enemies show',
    'their INTENT above their heads: sword = attack damage, shield = Block,',
    'crown = buff, smoke = debuff. Plan around it, then End Turn [E].',
    '',
    'KEYWORDS — Block absorbs damage. Vulnerable: +50% damage taken.',
    'Weak: -25% damage dealt. Ember burns for that much each turn, ignoring',
    'Block. Strength adds to attacks, Dexterity to Block cards. Exhaust removes',
    'a card for the combat; Retain keeps it in hand. Powers last the combat.',
    '',
    'GROW — After battles, draft 1 of 3 cards (or skip). Elites, bosses and',
    'treasure grant relics with passive powers. Rest sites upgrade cards (+).',
    'Same seed = same map, offers and intents. Win to unlock cards & Ascension.',
  ];
  lines.forEach((l, i) => text(c, l, W / 2, 168 + i * 24.5, 16.5, l.startsWith('MAP') || l.startsWith('COMBAT') || l.startsWith('KEYWORDS') || l.startsWith('GROW') ? '#ffd97a' : '#d8e6f2', 'center', SANS, 500));
  button(c, G, W / 2 - 110, 656, 220, 50, 'Back [Esc]', 'closeOverlay', null, { primary: true, size: 18 });
}

function drawDeckOverlay(c, G) {
  c.fillStyle = 'rgba(4,8,13,0.82)'; c.fillRect(0, 0, W, H);
  text(c, G.picker ? G.picker.title : `Your Deck — ${G.run.deck.length} cards`, W / 2, 56, 32, '#ffe9c9', 'center', FONT, 800);
  if (G.picker) text(c, G.picker.sub, W / 2, 90, 16, '#9fb4c8');
  const deck = [...G.run.deck].sort((a, b) => CARD_BY_ID[a.id].cost - CARD_BY_ID[b.id].cost || a.id.localeCompare(b.id));
  const cw = 132, ch = 190, perRow = 8;
  deck.forEach((inst, i) => {
    const x = 76 + (i % perRow) * (cw + 12), y = 112 + Math.floor(i / perRow) * (ch + 14) - (G.deckScroll || 0);
    if (y + ch < 100 || y > H - 60) return;
    const pickable = !G.picker || G.picker.filter(inst);
    const hov = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= y && G.mouse.y <= y + ch;
    drawCard(c, inst, x, y, cw, ch, { dim: !pickable, glow: hov && pickable });
    if (pickable) G.regions.push({ x, y, w: cw, h: ch, action: G.picker ? 'pickCard' : 'noop', data: inst.uid });
  });
  button(c, G, W / 2 - 110, H - 62, 220, 46, G.picker ? 'Cancel [Esc]' : 'Close [Esc]', 'closeOverlay', null, { size: 17 });
}

export function draw(c, G) {
  G.regions = [];
  G.tooltip = null;
  c.save();
  if (G.shake > 0) {
    const s = G.shake * 14;
    c.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackdrop(c, G);
  switch (G.screen) {
    case 'title': drawTitle(c, G); break;
    case 'map': drawMap(c, G); break;
    case 'combat': drawCombat(c, G); break;
    case 'reward': drawReward(c, G); break;
    case 'shop': drawShop(c, G); break;
    case 'rest': drawRest(c, G); break;
    case 'event': drawEvent(c, G); break;
    case 'end': drawEnd(c, G); break;
  }
  // particles + floaters
  for (const pt of G.particles) {
    c.fillStyle = pt.color; c.globalAlpha = Math.max(0, pt.life);
    c.beginPath(); c.arc(pt.x, pt.y, pt.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of G.floaters) {
    c.globalAlpha = Math.min(1, f.life * 1.6);
    text(c, f.text, f.x, f.y, f.size, f.color, 'center', FONT, 800);
  }
  c.globalAlpha = 1;
  if (G.overlay === 'help') drawHelp(c, G);
  if (G.overlay === 'deck' || G.picker) drawDeckOverlay(c, G);
  if (G.tooltip) {
    c.font = `600 14.5px ${SANS}`;
    const w = c.measureText(G.tooltip).width + 26;
    const x = Math.min(W - w - 10, Math.max(10, G.mouse.x - w / 2));
    rr(c, x, 60, w, 34, 9); c.fillStyle = 'rgba(8,13,20,0.95)'; c.fill();
    c.strokeStyle = 'rgba(255,190,110,0.6)'; c.stroke();
    text(c, G.tooltip, x + w / 2, 78, 14.5, '#ffe9c9');
  }
  c.restore();
}
