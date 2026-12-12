// render.js — all vector art for ASHFALL COVENANT: the volcanic spire,
// faction card frames with generated art panels, enemy silhouettes with
// intent-ready poses, and the covenant pilgrim. Sharp at full resolution,
// strict palette, no emoji-as-art, no raster sprites.

import { PALETTE, FACTION_COLOR, W, H, hexA, roundRect, panel, text, bigNumber, wrapText, bar, diamond, drawFlame, drawDrop, drawThorn, factionGlyph } from './theme.js';
import { CARD_BY_ID, cardText, cardCost } from './cards.js';
import { hashSeed } from './rng.js';

export function drawBackdrop(ctx, time, act = 1, intensity = 1) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1D1930');
  grad.addColorStop(0.55, PALETTE.basalt);
  grad.addColorStop(1, '#0E0C16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Ash moon, act-tinted.
  const moonColor = act === 2 ? PALETTE.tide : act === 3 ? PALETTE.thorn : PALETTE.gold;
  const moonGrad = ctx.createRadialGradient(1080, 118, 8, 1080, 118, 150);
  moonGrad.addColorStop(0, hexA(moonColor, 0.5));
  moonGrad.addColorStop(1, hexA(moonColor, 0));
  ctx.fillStyle = moonGrad;
  ctx.fillRect(900, 0, 380, 300);
  ctx.beginPath(); ctx.arc(1080, 118, 46, 0, Math.PI * 2);
  ctx.fillStyle = hexA(moonColor, 0.9); ctx.fill();
  ctx.beginPath(); ctx.arc(1096, 102, 38, 0, Math.PI * 2);
  ctx.fillStyle = hexA('#1D1930', 0.55); ctx.fill();

  // Distant ridges.
  ridge(ctx, 470, '#221E38', 7, 90);
  ridge(ctx, 540, '#1A1729', 11, 70);

  // The spire itself: a basalt fang with lava seams, centre-back.
  const sx = 640;
  ctx.beginPath();
  ctx.moveTo(sx - 300, 640);
  ctx.lineTo(sx - 120, 300); ctx.lineTo(sx - 52, 168); ctx.lineTo(sx, 96);
  ctx.lineTo(sx + 58, 180); ctx.lineTo(sx + 132, 318); ctx.lineTo(sx + 310, 640);
  ctx.closePath();
  const spireGrad = ctx.createLinearGradient(sx - 300, 0, sx + 300, 0);
  spireGrad.addColorStop(0, '#100E1A');
  spireGrad.addColorStop(0.5, '#2A2444');
  spireGrad.addColorStop(1, '#100E1A');
  ctx.fillStyle = spireGrad;
  ctx.fill();
  // Lava seams down the fang.
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const off = (i - 3) * 44;
    ctx.beginPath();
    ctx.moveTo(sx + off * 0.25, 130 + Math.abs(i - 3) * 26);
    ctx.bezierCurveTo(sx + off * 0.7, 300, sx + off * 1.15, 430, sx + off * 1.7, 630);
    ctx.strokeStyle = hexA(i % 2 ? PALETTE.ember : PALETTE.gold, 0.55 * intensity);
    ctx.lineWidth = i === 3 ? 5 : 3;
    ctx.stroke();
  }
  // Crown crater glow.
  const crater = ctx.createRadialGradient(sx, 104, 2, sx, 104, 90);
  crater.addColorStop(0, hexA(PALETTE.gold, 0.85 * intensity));
  crater.addColorStop(0.4, hexA(PALETTE.ember, 0.4 * intensity));
  crater.addColorStop(1, hexA(PALETTE.ember, 0));
  ctx.fillStyle = crater;
  ctx.fillRect(sx - 100, 0, 200, 220);

  // Floor: cracked basalt with ember veins.
  ctx.fillStyle = '#12101D';
  ctx.fillRect(0, 632, W, H - 632);
  ctx.strokeStyle = hexA(PALETTE.ember, 0.35);
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 652 + i * 18;
    ctx.beginPath();
    ctx.moveTo((i * 173) % W, y);
    ctx.lineTo(((i * 173) % W) + 190, y + 7);
    ctx.lineTo(((i * 173) % W) + 330, y - 4);
    ctx.stroke();
  }
  // Rising embers.
  for (let i = 0; i < 46; i++) {
    const seed = hashSeed('ember' + i);
    const speed = 14 + (seed % 26);
    const x = (seed % W) + Math.sin(time * 0.7 + i) * 16;
    const y = H - ((time * speed + (seed % H)) % H);
    const r = 1.4 + (seed % 3);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = hexA(i % 4 === 0 ? PALETTE.gold : PALETTE.ember, 0.35 + 0.4 * Math.abs(Math.sin(time + i)));
    ctx.fill();
  }
}

function ridge(ctx, baseY, color, peaks, amp) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let i = 0; i <= peaks; i++) {
    const x = (W / peaks) * i;
    const y = baseY - ((hashSeed('ridge' + baseY + i) % amp) + amp * 0.3);
    ctx.lineTo(x, y);
    ctx.lineTo(x + W / peaks / 2, baseY + 26);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// ---- Cards ----
export function drawCardArt(ctx, def, x, y, w, h) {
  const color = FACTION_COLOR[def.faction];
  const seed = hashSeed(def.id);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, hexA(color, 0.5));
  grad.addColorStop(0.6, '#241F3D');
  grad.addColorStop(1, PALETTE.basalt);
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.clip();
  // Layered motif by faction: flames / waves / briars / rays.
  if (def.faction === 'ember') {
    for (let i = 0; i < 5; i++) {
      const fx = x + w * (0.16 + i * 0.17);
      const fh = h * (0.5 + ((seed >> i) % 34) / 100);
      drawFlame(ctx, fx, y + h * 0.62, fh * 0.52, hexA(PALETTE.ember, 0.9), hexA(PALETTE.gold, 0.95), PALETTE.bone);
    }
    drawFlame(ctx, x + w / 2, y + h * 0.5, h * 0.42, PALETTE.ember, PALETTE.gold, PALETTE.bone);
    ridgeMini(ctx, x, y + h, w, '#16141F');
  } else if (def.faction === 'tide') {
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      for (let px = 0; px <= w; px += 6) {
        const py = y + h * (0.34 + row * 0.17) + Math.sin(px / 22 + row * 1.7 + seed % 5) * 7;
        px === 0 ? ctx.moveTo(x + px, py) : ctx.lineTo(x + px, py);
      }
      ctx.strokeStyle = hexA(row % 2 ? PALETTE.tide : PALETTE.bone, 0.75 - row * 0.12);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawDrop(ctx, x + w / 2, y + h * 0.34, h * 0.3, hexA(PALETTE.tide, 0.95));
  } else if (def.faction === 'thorn') {
    for (let i = 0; i < 4; i++) {
      drawThorn(ctx, x + w * (0.2 + i * 0.2), y + h * 0.55, h * (0.34 + ((seed >> i) % 20) / 100), hexA(PALETTE.thorn, 0.9));
    }
    ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.26, h * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.blood; ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.26, h * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.gold; ctx.fill();
  } else {
    // Shared / curse: radiating ash rays + central diamond.
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w * 0.62, -7); ctx.lineTo(w * 0.62, 7);
      ctx.closePath();
      ctx.fillStyle = hexA(color, i % 2 ? 0.16 : 0.3);
      ctx.fill();
    }
    ctx.restore();
    diamond(ctx, x + w / 2, y + h / 2, h * 0.3, color);
    diamond(ctx, x + w / 2, y + h / 2, h * 0.17, PALETTE.basalt);
  }
  ctx.restore();
}

function ridgeMini(ctx, x, baseY, w, color) {
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  for (let i = 0; i <= 4; i++) {
    ctx.lineTo(x + (w / 4) * i, baseY - 14 - ((i * 37) % 22));
    ctx.lineTo(x + (w / 4) * i + w / 8, baseY - 4);
  }
  ctx.lineTo(x + w, baseY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

const RARITY_COLOR = { basic: '#8E87AD', common: PALETTE.bone, uncommon: PALETTE.tide, rare: PALETTE.gold, curse: PALETTE.blood };

export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = CARD_BY_ID[inst.defId];
  const color = inst.forged ? PALETTE.gold : FACTION_COLOR[def.faction];
  const playable = opts.playable !== false;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  // Shadow + frame.
  roundRect(ctx, x + 4, y + 7, w, h, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
  if (inst.forged) { frameGrad.addColorStop(0, '#5A4410'); frameGrad.addColorStop(0.5, '#3A2E0E'); frameGrad.addColorStop(1, '#241C08'); }
  else { frameGrad.addColorStop(0, '#2B2547'); frameGrad.addColorStop(1, '#17142A'); }
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = frameGrad; ctx.fill();
  ctx.strokeStyle = opts.selected ? PALETTE.bone : color;
  ctx.lineWidth = opts.selected ? 4 : 3;
  ctx.stroke();
  if (inst.forged) {
    // Gold foil sheen.
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(255,201,60,0)');
    sheen.addColorStop(0.45, 'rgba(255,201,60,0.34)');
    sheen.addColorStop(0.6, 'rgba(255,246,232,0.4)');
    sheen.addColorStop(1, 'rgba(255,201,60,0)');
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = sheen; ctx.fill();
  }
  const pad = w * 0.07;
  // Name plate (shrinks to fit between cost orb and faction glyph).
  const label = def.name + (inst.upgraded ? '+' : '');
  let nameSize = Math.max(13, w * 0.105);
  ctx.font = `900 ${nameSize}px Arial, Helvetica, sans-serif`;
  while (ctx.measureText(label).width > w * 0.64 && nameSize > 10) {
    nameSize -= 1;
    ctx.font = `900 ${nameSize}px Arial, Helvetica, sans-serif`;
  }
  text(ctx, label, x + w * 0.55, y + h * 0.075, nameSize, PALETTE.bone, 'center', 900);
  // Art window.
  drawCardArt(ctx, def, x + pad, y + h * 0.13, w - pad * 2, h * 0.36);
  roundRect(ctx, x + pad, y + h * 0.13, w - pad * 2, h * 0.36, 8);
  ctx.strokeStyle = hexA(color, 0.8); ctx.lineWidth = 2; ctx.stroke();
  // Type + rarity gem.
  diamond(ctx, x + w / 2, y + h * 0.535, w * 0.045, RARITY_COLOR[def.rarity]);
  text(ctx, def.type.toUpperCase() + ' · ' + def.faction.toUpperCase(), x + w / 2, y + h * 0.575, Math.max(10, w * 0.072), hexA(PALETTE.bone, 0.75), 'center', 800);
  // Rules text.
  wrapText(ctx, cardText(def, inst.upgraded, inst.forged), x + w / 2, y + h * 0.65, w - pad * 2.2, h * 0.085, Math.max(11, w * 0.082), PALETTE.bone, 'center', 600);
  // Cost orb.
  const orbR = w * 0.14;
  ctx.beginPath(); ctx.arc(x + orbR * 0.75, y + orbR * 0.75, orbR, 0, Math.PI * 2);
  ctx.fillStyle = def.type === 'curse' ? PALETTE.blood : PALETTE.ember;
  ctx.fill();
  ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 2.5; ctx.stroke();
  bigNumber(ctx, def.type === 'curse' ? 'X' : String(cardCost(def, inst.upgraded)), x + orbR * 0.75, y + orbR * 0.78, orbR * 1.25, PALETTE.bone);
  // Faction glyph top-right.
  factionGlyph(ctx, def.faction, x + w - orbR * 0.8, y + orbR * 0.8, orbR * 0.72);
  if (inst.forged) {
    ctx.save();
    ctx.translate(x + w / 2, y + h * 0.47);
    ctx.rotate(-0.14);
    panel(ctx, -w * 0.34, -h * 0.045, w * 0.68, h * 0.09, PALETTE.gold, PALETTE.bone, 6);
    text(ctx, 'FORGED', 0, 1, Math.max(13, w * 0.11), PALETTE.basalt, 'center', 900);
    ctx.restore();
  }
  if (!playable) {
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(14,12,22,0.55)'; ctx.fill();
  }
  if (opts.keyLabel) {
    panel(ctx, x + w / 2 - 15, y + h - 27, 30, 24, hexA(PALETTE.basalt, 0.9), hexA(color, 0.9), 6);
    text(ctx, opts.keyLabel, x + w / 2, y + h - 14, 15, PALETTE.bone, 'center', 900);
  }
  ctx.restore();
}

// ---- Creatures ----
const KIND_STYLE = {
  imp: { body: '#9A4214', horns: 2, wings: true, bulk: 0.8, eyes: 2 },
  hound: { body: '#3A3358', horns: 0, wings: false, bulk: 1.05, eyes: 2, quadruped: true },
  acolyte: { body: '#4A3F78', horns: 0, wings: false, bulk: 0.85, eyes: 2, hood: true },
  brute: { body: '#38304F', horns: 2, wings: false, bulk: 1.3, eyes: 2 },
  wisp: { body: '#B8860B', horns: 0, wings: true, bulk: 0.6, eyes: 1, flame: true },
  wraith: { body: '#17607E', horns: 0, wings: true, bulk: 0.85, eyes: 2, hood: true },
  knight: { body: '#2E4A66', horns: 2, wings: false, bulk: 1.1, eyes: 2 },
  choir: { body: '#1F5E7A', horns: 0, wings: false, bulk: 0.9, eyes: 3, hood: true },
  eel: { body: '#14708C', horns: 0, wings: false, bulk: 0.7, eyes: 2, serpent: true },
  golem: { body: '#2C3E55', horns: 0, wings: false, bulk: 1.4, eyes: 1 },
  stalker: { body: '#1E5C3A', horns: 2, wings: false, bulk: 0.95, eyes: 2 },
  bloom: { body: '#1E7A4A', horns: 0, wings: false, bulk: 1.0, eyes: 1, flower: true },
  titan: { body: '#274D33', horns: 2, wings: false, bulk: 1.45, eyes: 2 },
  saint: { body: '#5C5470', horns: 0, wings: true, bulk: 0.9, eyes: 2, hood: true },
  seraph: { body: '#6B4A2F', horns: 0, wings: true, bulk: 1.0, eyes: 3 },
  tyrant: { body: '#8A3B12', horns: 2, wings: true, bulk: 1.35, eyes: 2 },
  leviathan: { body: '#12546E', horns: 2, wings: true, bulk: 1.4, eyes: 2, serpent: true },
  crown: { body: '#1B6B41', horns: 2, wings: false, bulk: 1.4, eyes: 3, flower: true },
  heart: { body: PALETTE.blood, horns: 2, wings: false, bulk: 1.6, eyes: 1, flame: true },
  moon: { body: '#155E7A', horns: 0, wings: true, bulk: 1.55, eyes: 3, hood: true },
  sovereign: { body: '#4A2F5C', horns: 2, wings: true, bulk: 1.65, eyes: 3, flame: true },
};

export function drawEnemy(ctx, enemy, cx, groundY, scale, time, flash = 0) {
  const style = KIND_STYLE[enemy.kind] || KIND_STYLE.brute;
  const s = scale * style.bulk;
  const bob = Math.sin(time * 2 + cx * 0.01) * 4;
  const cy = groundY - 92 * s + bob;
  ctx.save();
  // Ground shadow.
  ctx.beginPath(); ctx.ellipse(cx, groundY + 8, 74 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  // Aura for elites and bosses.
  if (enemy.elite || enemy.boss) {
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150 * s);
    aura.addColorStop(0, hexA(enemy.boss ? PALETTE.blood : PALETTE.gold, 0.34));
    aura.addColorStop(1, hexA(PALETTE.gold, 0));
    ctx.fillStyle = aura;
    ctx.fillRect(cx - 160 * s, cy - 160 * s, 320 * s, 320 * s);
  }
  const body = flash > 0 ? PALETTE.bone : style.body;
  // Wings behind.
  if (style.wings) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 22 * s, cy - 26 * s);
      ctx.bezierCurveTo(cx + dir * 118 * s, cy - 96 * s, cx + dir * 138 * s, cy - 8 * s, cx + dir * 96 * s, cy + 30 * s);
      ctx.bezierCurveTo(cx + dir * 70 * s, cy + 4 * s, cx + dir * 44 * s, cy + 12 * s, cx + dir * 24 * s, cy + 34 * s);
      ctx.closePath();
      ctx.fillStyle = hexA(style.body, 0.55);
      ctx.fill();
      ctx.strokeStyle = hexA(PALETTE.bone, 0.35); ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // Dorsal spikes: menace, not mascot.
  ctx.fillStyle = hexA(PALETTE.bone, 0.85);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const sx2 = cx + (t - 0.5) * 92 * s;
    const sy2 = cy - (88 - Math.abs(t - 0.5) * 56) * s;
    ctx.beginPath();
    ctx.moveTo(sx2 - 9 * s, sy2 + 12 * s);
    ctx.lineTo(sx2 + (t - 0.5) * 26 * s, sy2 - 30 * s);
    ctx.lineTo(sx2 + 9 * s, sy2 + 12 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Body: hulking teardrop with shoulders.
  ctx.beginPath();
  ctx.moveTo(cx, cy - 96 * s);
  ctx.bezierCurveTo(cx + 58 * s, cy - 88 * s, cx + 76 * s, cy - 10 * s, cx + 62 * s, cy + 84 * s);
  ctx.lineTo(cx + 26 * s, cy + 66 * s); ctx.lineTo(cx, cy + 88 * s); ctx.lineTo(cx - 26 * s, cy + 66 * s); ctx.lineTo(cx - 62 * s, cy + 84 * s);
  ctx.bezierCurveTo(cx - 76 * s, cy - 10 * s, cx - 58 * s, cy - 88 * s, cx, cy - 96 * s);
  ctx.closePath();
  const bodyGrad = ctx.createLinearGradient(cx - 70 * s, cy - 96 * s, cx + 70 * s, cy + 88 * s);
  bodyGrad.addColorStop(0, body);
  bodyGrad.addColorStop(1, '#141126');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = hexA(PALETTE.bone, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
  // Chest core.
  const coreColor = enemy.boss ? PALETTE.blood : PALETTE.gold;
  const pulse = 1 + Math.sin(time * 4 + cx) * 0.14;
  ctx.beginPath(); ctx.arc(cx, cy + 6 * s, 17 * s * pulse, 0, Math.PI * 2);
  ctx.fillStyle = hexA(coreColor, 0.9); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy + 6 * s, 8 * s * pulse, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.bone; ctx.fill();
  // Arms with claws.
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = body;
    ctx.lineWidth = 17 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + dir * 56 * s, cy - 34 * s);
    ctx.quadraticCurveTo(cx + dir * 96 * s, cy + 8 * s, cx + dir * 84 * s, cy + 56 * s);
    ctx.stroke();
    for (let claw = -1; claw <= 1; claw++) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 84 * s + claw * 9 * s, cy + 58 * s);
      ctx.lineTo(cx + dir * 92 * s + claw * 13 * s, cy + 82 * s);
      ctx.strokeStyle = PALETTE.bone;
      ctx.lineWidth = 4 * s;
      ctx.stroke();
    }
  }
  // Horns.
  if (style.horns) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 30 * s, cy - 84 * s);
      ctx.quadraticCurveTo(cx + dir * 74 * s, cy - 128 * s, cx + dir * 88 * s, cy - 92 * s);
      ctx.quadraticCurveTo(cx + dir * 58 * s, cy - 92 * s, cx + dir * 40 * s, cy - 66 * s);
      ctx.closePath();
      ctx.fillStyle = PALETTE.bone;
      ctx.fill();
    }
  }
  if (style.flower) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 40 * s, cy - 78 * s + Math.sin(a) * 22 * s, 22 * s, 12 * s, a, 0, Math.PI * 2);
      ctx.fillStyle = hexA(PALETTE.blood, 0.85);
      ctx.fill();
    }
  }
  if (style.flame) drawFlame(ctx, cx, cy - 118 * s, 34 * s, PALETTE.ember, PALETTE.gold, PALETTE.bone);
  // Face: glowing eyes + jagged maw.
  const eyeY = cy - 56 * s;
  const eyeOffsets = style.eyes === 1 ? [0] : style.eyes === 3 ? [-26, 0, 26] : [-19, 19];
  for (const off of eyeOffsets) {
    ctx.beginPath(); ctx.arc(cx + off * s, eyeY - (off === 0 && style.eyes === 3 ? 14 * s : 0), 6.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.blood; ctx.fill();
    ctx.beginPath(); ctx.arc(cx + off * s, eyeY - (off === 0 && style.eyes === 3 ? 14 * s : 0), 2.6 * s, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.bone; ctx.fill();
  }
  ctx.beginPath();
  const mawY = cy - 28 * s;
  ctx.moveTo(cx - 26 * s, mawY);
  for (let i = 0; i <= 6; i++) ctx.lineTo(cx - 26 * s + i * (52 / 6) * s, mawY + (i % 2 ? 11 : 0) * s);
  ctx.strokeStyle = PALETTE.bone;
  ctx.lineWidth = 3.5 * s;
  ctx.stroke();
  ctx.restore();
  return { top: cy - 130 * s, cy };
}

export function drawPilgrim(ctx, cx, groundY, scale, faction, time) {
  const color = FACTION_COLOR[faction];
  const s = scale;
  const bob = Math.sin(time * 2.2) * 3;
  const cy = groundY - 88 * s + bob;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, groundY + 8, 62 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130 * s);
  aura.addColorStop(0, hexA(color, 0.32));
  aura.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = aura;
  ctx.fillRect(cx - 140 * s, cy - 140 * s, 280 * s, 280 * s);
  // Cloak.
  ctx.beginPath();
  ctx.moveTo(cx, cy - 104 * s);
  ctx.bezierCurveTo(cx + 52 * s, cy - 70 * s, cx + 58 * s, cy + 30 * s, cx + 66 * s, cy + 88 * s);
  ctx.lineTo(cx + 30 * s, cy + 72 * s); ctx.lineTo(cx, cy + 90 * s); ctx.lineTo(cx - 30 * s, cy + 72 * s); ctx.lineTo(cx - 66 * s, cy + 88 * s);
  ctx.bezierCurveTo(cx - 58 * s, cy + 30 * s, cx - 52 * s, cy - 70 * s, cx, cy - 104 * s);
  ctx.closePath();
  const cloak = ctx.createLinearGradient(cx, cy - 104 * s, cx, cy + 90 * s);
  cloak.addColorStop(0, '#332B57');
  cloak.addColorStop(1, '#17142A');
  ctx.fillStyle = cloak; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  // Hood + shadowed face + glowing eyes.
  ctx.beginPath(); ctx.arc(cx, cy - 66 * s, 34 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#241E42'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy - 62 * s, 24 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#0D0B18'; ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + dir * 10 * s, cy - 64 * s, 3.6 * s, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }
  // Covenant sash + glyph.
  ctx.beginPath();
  ctx.moveTo(cx - 40 * s, cy - 18 * s); ctx.lineTo(cx + 40 * s, cy + 30 * s);
  ctx.lineTo(cx + 40 * s, cy + 48 * s); ctx.lineTo(cx - 40 * s, cy + 0 * s);
  ctx.closePath();
  ctx.fillStyle = hexA(color, 0.85); ctx.fill();
  factionGlyph(ctx, faction, cx, cy + 34 * s, 17 * s);
  // Staff with faction flame.
  ctx.strokeStyle = '#4A3A28';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 58 * s, cy + 86 * s);
  ctx.lineTo(cx + 74 * s, cy - 92 * s);
  ctx.stroke();
  drawFlame(ctx, cx + 76 * s, cy - 112 * s, 24 * s, color, PALETTE.gold, PALETTE.bone);
  // Raised hand channeling ash.
  ctx.strokeStyle = '#332B57';
  ctx.lineWidth = 15 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 44 * s, cy - 20 * s);
  ctx.quadraticCurveTo(cx - 78 * s, cy - 34 * s, cx - 84 * s, cy - 66 * s);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - 84 * s, cy - 72 * s, 10 * s, 0, Math.PI * 2);
  ctx.fillStyle = hexA(PALETTE.gold, 0.9); ctx.fill();
  ctx.restore();
  return { top: cy - 140 * s, cy };
}

export function drawIntentBadge(ctx, enemy, cx, y, time) {
  const intent = enemy.intent;
  if (!intent) return;
  const danger = intent.type === 'attack';
  const color = danger ? PALETTE.blood : intent.type === 'buff' ? PALETTE.gold : intent.type === 'summon' ? PALETTE.thorn : PALETTE.tide;
  const label = intent.label + (danger && enemy.strength && intent.hits === 1 ? '' : '');
  const w = Math.max(92, label.length * 15 + 34);
  const pulse = danger ? 1 + Math.sin(time * 5) * 0.04 : 1;
  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(pulse, pulse);
  panel(ctx, -w / 2, -21, w, 42, hexA(PALETTE.basalt, 0.94), color, 10);
  // Icon: sword / up-arrow / plus / shield / hex.
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const ix = -w / 2 + 22;
  if (intent.type === 'attack') {
    ctx.beginPath(); ctx.moveTo(ix - 8, 10); ctx.lineTo(ix + 9, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ix + 9, -12); ctx.lineTo(ix + 2, -11); ctx.lineTo(ix + 8, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(ix - 11, 4); ctx.lineTo(ix - 3, 12); ctx.stroke();
  } else if (intent.type === 'buff') {
    ctx.beginPath(); ctx.moveTo(ix, 11); ctx.lineTo(ix, -11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ix - 8, -3); ctx.lineTo(ix, -13); ctx.lineTo(ix + 8, -3); ctx.stroke();
  } else if (intent.type === 'summon') {
    ctx.beginPath(); ctx.moveTo(ix - 10, 0); ctx.lineTo(ix + 10, 0); ctx.moveTo(ix, -10); ctx.lineTo(ix, 10); ctx.stroke();
  } else if (intent.type === 'defend') {
    ctx.beginPath();
    ctx.moveTo(ix, -12); ctx.lineTo(ix + 10, -7); ctx.lineTo(ix + 10, 3);
    ctx.quadraticCurveTo(ix + 10, 11, ix, 14);
    ctx.quadraticCurveTo(ix - 10, 11, ix - 10, 3); ctx.lineTo(ix - 10, -7);
    ctx.closePath(); ctx.fill();
  } else {
    diamond(ctx, ix, 0, 11, color);
    diamond(ctx, ix, 0, 5, PALETTE.basalt);
  }
  text(ctx, label, 12, 1, 21, PALETTE.bone, 'center', 900);
  ctx.restore();
}

export function drawStatusPips(ctx, items, cx, y) {
  // items: [[label, color], ...] e.g. ["POISON 6", thorn]
  if (!items.length) return;
  const widths = items.map(([label]) => label.length * 8.4 + 18);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = cx - total / 2;
  items.forEach(([label, color], i) => {
    panel(ctx, x, y - 12, widths[i], 24, hexA(PALETTE.basalt, 0.92), color, 7);
    text(ctx, label, x + widths[i] / 2, y + 1, 13, PALETTE.bone, 'center', 800);
    x += widths[i] + 6;
  });
}

export function drawHpBar(ctx, cx, y, w, hp, maxHp, block) {
  panel(ctx, cx - w / 2 - 4, y - 15, w + 8, 30, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.bone, 0.35), 9);
  bar(ctx, cx - w / 2, y - 10, w, 13, Math.max(0, hp) / maxHp, hp / maxHp > 0.35 ? PALETTE.thorn : PALETTE.blood);
  text(ctx, `${Math.max(0, Math.ceil(hp))} / ${maxHp}`, cx, y + 9, 14, PALETTE.bone, 'center', 900);
  if (block > 0) {
    ctx.beginPath();
    const bx = cx - w / 2 - 22, by = y;
    ctx.moveTo(bx, by - 15); ctx.lineTo(bx + 13, by - 9); ctx.lineTo(bx + 13, by + 4);
    ctx.quadraticCurveTo(bx + 13, by + 14, bx, by + 17);
    ctx.quadraticCurveTo(bx - 13, by + 14, bx - 13, by + 4); ctx.lineTo(bx - 13, by - 9);
    ctx.closePath();
    ctx.fillStyle = PALETTE.tide; ctx.fill();
    ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), bx, by + 1, 15, PALETTE.basalt, 'center', 900);
  }
}
