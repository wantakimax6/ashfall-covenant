// hud.js — broadcast-grade HUD for ASHFALL COVENANT. Every quadrant shows
// a system: score bug top-left, relics + potions top-right, spire rail on
// the right edge, ash meter + forge button, pile counters, event ticker.

import { PALETTE, FACTION_COLOR, W, H, hexA, panel, text, bigNumber, bar, diamond, drawFlame, factionGlyph } from './theme.js';
import { RELIC_BY_ID, POTIONS, ACT_NAMES } from './cards.js';
import { seedLabel } from './rng.js';

export function drawTopBug(ctx, run, combat, register) {
  panel(ctx, 14, 12, 392, 86, hexA(PALETTE.basalt, 0.92), hexA(FACTION_COLOR[run.faction], 0.9), 14);
  factionGlyph(ctx, run.faction, 48, 42, 20);
  text(ctx, ACT_NAMES[run.act].split(' — ')[0] + ' · FLOOR ' + (run.floor + 1) + '/15', 78, 32, 19, PALETTE.bone, 'left', 900);
  text(ctx, run.faction.toUpperCase() + ' COVENANT · ' + seedLabel(run.seed), 78, 54, 13, hexA(PALETTE.bone, 0.72), 'left', 700);
  // HP bar with huge numerals.
  bar(ctx, 78, 66, 190, 16, Math.max(0, run.hp) / run.maxHp, run.hp / run.maxHp > 0.35 ? PALETTE.thorn : PALETTE.blood);
  bigNumber(ctx, `${Math.max(0, Math.ceil(run.hp))}/${run.maxHp}`, 196, 75, 21, PALETTE.bone);
  // Gold.
  ctx.beginPath(); ctx.arc(300, 74, 11, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold; ctx.fill();
  ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'G', 300, 75, 14, PALETTE.basalt, 'center', 900);
  bigNumber(ctx, String(run.gold), 348, 75, 24, PALETTE.gold, 'left');
  if (combat) text(ctx, 'TURN ' + combat.turn, 392, 32, 15, PALETTE.gold, 'right', 900);
  register(14, 12, 392, 86, 'bug');
}

export function drawRelicRow(ctx, run, register, hoverId) {
  const x0 = W - 14;
  const size = 44;
  const total = run.relics.length;
  const startX = x0 - total * (size + 6);
  panel(ctx, startX - 12, 12, total * (size + 6) + 18, 86, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.gold, 0.7), 14);
  text(ctx, 'RELICS ' + total, startX + (total * (size + 6)) / 2, 28, 13, hexA(PALETTE.bone, 0.75), 'center', 900);
  run.relics.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    const x = startX + i * (size + 6);
    const color = FACTION_COLOR[relic.faction] || PALETTE.gold;
    panel(ctx, x, 42, size, size, hexA(color, hoverId === 'relic:' + id ? 0.45 : 0.2), color, 10);
    factionGlyph(ctx, relic.faction, x + size / 2, 42 + size / 2, 15);
    register(x, 42, size, size, 'relic:' + id);
  });
  // Potion slots under relics.
  const slots = 3;
  const px = x0 - slots * 50;
  panel(ctx, px - 10, 106, slots * 50 + 14, 58, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.tide, 0.7), 12);
  text(ctx, 'POTIONS', px + (slots * 50) / 2 - 4, 118, 11, hexA(PALETTE.bone, 0.75), 'center', 900);
  for (let i = 0; i < slots; i++) {
    const x = px + i * 50;
    const potion = POTIONS.find((p) => p.id === run.potions[i]);
    panel(ctx, x, 128, 42, 30, hexA(PALETTE.tide, potion ? 0.3 : 0.08), hexA(PALETTE.tide, potion ? 0.95 : 0.35), 8);
    if (potion) {
      // Flask: neck + round body.
      ctx.fillStyle = PALETTE.tide;
      ctx.fillRect(x + 17, 132, 8, 7);
      ctx.beginPath(); ctx.arc(x + 21, 148, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 18, 145, 3, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.bone; ctx.fill();
      register(x, 128, 42, 30, 'potion:' + i);
    }
  }
  return { relicStartX: startX };
}

export function drawSpireRail(ctx, run) {
  const x = W - 34;
  const top = 190, bottom = 560;
  panel(ctx, x - 16, top - 34, 44, bottom - top + 68, hexA(PALETTE.basalt, 0.88), hexA(PALETTE.bone, 0.3), 12);
  text(ctx, 'SPIRE', x + 6, top - 18, 11, hexA(PALETTE.bone, 0.75), 'center', 900);
  for (let f = 0; f < 15; f++) {
    const y = bottom - (f / 14) * (bottom - top);
    const done = f < run.floor;
    const here = f === run.floor;
    if (f < 14) {
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + 6, bottom - ((f + 1) / 14) * (bottom - top));
      ctx.strokeStyle = done ? PALETTE.gold : hexA(PALETTE.bone, 0.25);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (f === 14) diamond(ctx, x + 6, y, 11, PALETTE.blood);
    else {
      ctx.beginPath(); ctx.arc(x + 6, y, here ? 8 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = here ? PALETTE.gold : done ? PALETTE.ember : hexA(PALETTE.bone, 0.35);
      ctx.fill();
      if (here) { ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 2; ctx.stroke(); }
    }
  }
  text(ctx, 'ACT ' + run.act + '/3', x + 6, bottom + 20, 11, PALETTE.gold, 'center', 900);
}

export function drawEnergyOrbs(ctx, combat, x, y) {
  const p = combat.player;
  panel(ctx, x - 14, y - 52, 150, 104, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.ember, 0.9), 14);
  text(ctx, 'ENERGY', x + 61, y - 36, 13, hexA(PALETTE.bone, 0.8), 'center', 900);
  for (let i = 0; i < Math.max(p.maxEnergy, p.energy); i++) {
    const ox = x + 24 + i * 38;
    ctx.beginPath(); ctx.arc(ox, y, 16, 0, Math.PI * 2);
    if (i < p.energy) {
      const g = ctx.createRadialGradient(ox - 5, y - 6, 2, ox, y, 17);
      g.addColorStop(0, PALETTE.bone); g.addColorStop(0.45, PALETTE.gold); g.addColorStop(1, PALETTE.ember);
      ctx.fillStyle = g;
    } else ctx.fillStyle = hexA(PALETTE.bone, 0.14);
    ctx.fill();
    ctx.strokeStyle = hexA(PALETTE.bone, 0.7); ctx.lineWidth = 2; ctx.stroke();
  }
  bigNumber(ctx, `${p.energy}/${p.maxEnergy}`, x + 61, y + 34, 26, PALETTE.gold);
}

export function drawAshForge(ctx, run, combat, cost, time, register, forgeMode) {
  const x = W - 252, y = 448;
  const ready = combat.ash >= cost;
  const flash = ready && Math.sin(time * 6) > 0;
  panel(ctx, x, y, 196, 128, hexA(PALETTE.basalt, 0.94), flash ? PALETTE.gold : hexA(PALETTE.ember, 0.9), 14);
  drawFlame(ctx, x + 34, y + 36, 20, PALETTE.ember, PALETTE.gold, PALETTE.bone);
  text(ctx, 'ASH PILE', x + 62, y + 24, 14, hexA(PALETTE.bone, 0.8), 'left', 900);
  bigNumber(ctx, String(combat.ash), x + 78, y + 52, 38, PALETTE.gold, 'left');
  text(ctx, 'burned cards', x + 128, y + 52, 13, hexA(PALETTE.bone, 0.7), 'left', 700);
  // Ash meter segments up to forge cost x2.
  const segs = Math.max(6, cost * 2);
  for (let i = 0; i < segs; i++) {
    const sx = x + 16 + i * ((196 - 32) / segs);
    panel(ctx, sx, y + 74, (196 - 32) / segs - 4, 12, i < combat.ash ? PALETTE.gold : hexA(PALETTE.bone, 0.16), null, 4);
  }
  const label = forgeMode ? 'PICK A CARD TO FORGE' : ready ? `FORGE READY (F) · ${cost} ASH` : `FORGE NEEDS ${cost} ASH`;
  panel(ctx, x + 12, y + 94, 172, 26, ready ? PALETTE.gold : hexA(PALETTE.bone, 0.14), ready ? PALETTE.bone : hexA(PALETTE.bone, 0.3), 8);
  text(ctx, label, x + 98, y + 108, 12.5, ready ? PALETTE.basalt : hexA(PALETTE.bone, 0.65), 'center', 900);
  register(x, y, 196, 128, 'forge');
  return { x, y, w: 196, h: 128 };
}

export function drawPiles(ctx, combat, register) {
  const piles = [
    ['DRAW', combat.drawPile.length, PALETTE.tide, 'pile:draw'],
    ['DISCARD', combat.discard.length, hexA(PALETTE.bone, 0.8), 'pile:discard'],
    ['ASH', combat.ashPile.length, PALETTE.ember, 'pile:ash'],
    ['EXHAUST', combat.exhaustPile.length, PALETTE.blood, 'pile:exhaust'],
  ];
  let idx = 0;
  for (const [label, count, color, id] of piles) {
    const x = 14 + (idx % 2) * 82;
    const y = 362 + Math.floor(idx / 2) * 100;
    idx++;
    panel(ctx, x, y, 74, 92, hexA(PALETTE.basalt, 0.92), color, 12);
    // Mini card stack.
    for (let i = 2; i >= 0; i--) {
      panel(ctx, x + 18 + i * 3, y + 12 - i * 2, 34, 46, hexA(color, 0.28 + i * 0.18), color, 5);
    }
    factionGlyph(ctx, label === 'ASH' ? 'ember' : label === 'DRAW' ? 'tide' : 'shared', x + 38, y + 36, 11);
    bigNumber(ctx, String(count), x + 37, y + 70, 22, PALETTE.bone);
    text(ctx, label, x + 37, y + 86, 10, hexA(PALETTE.bone, 0.75), 'center', 900);
    register(x, y, 74, 92, id);
  }
}

export function drawTicker(ctx, combat) {
  const x = 422, y = 12, w = 452;
  panel(ctx, x, y, w, 40, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.bone, 0.3), 10);
  panel(ctx, x + 6, y + 7, 74, 26, PALETTE.blood, null, 6);
  text(ctx, 'SPIRE LIVE', x + 43, y + 21, 12, PALETTE.bone, 'center', 900);
  const lines = combat.log.slice(-2);
  lines.forEach((line, i) => {
    text(ctx, line, x + 92, y + 14 + i * 16, 13.5, i === lines.length - 1 ? PALETTE.bone : hexA(PALETTE.bone, 0.55), 'left', 700);
  });
}

export function drawButton(ctx, x, y, w, h, label, color, register, id, opts = {}) {
  const hover = opts.hover;
  panel(ctx, x, y, w, h, hover ? color : hexA(PALETTE.basalt, 0.94), color, 12);
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, hover ? PALETTE.basalt : PALETTE.bone, 'center', 900);
  if (register && id) register(x, y, w, h, id);
}

export function drawTooltip(ctx, title, body, x, y) {
  const w = 300;
  const lines = Math.ceil(body.length / 38);
  const h = 52 + lines * 19;
  const tx = Math.min(x, W - w - 16);
  const ty = Math.max(110, Math.min(y, H - h - 16));
  panel(ctx, tx, ty, w, h, hexA('#1E1936', 0.98), PALETTE.gold, 12);
  text(ctx, title, tx + 16, ty + 24, 17, PALETTE.gold, 'left', 900);
  // Simple wrap.
  const words = body.split(' ');
  let line = '', ly = ty + 50;
  ctx.font = '600 15px Arial';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > w - 32 && line) {
      text(ctx, line, tx + 16, ly, 15, PALETTE.bone, 'left', 600);
      ly += 19; line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) text(ctx, line, tx + 16, ly, 15, PALETTE.bone, 'left', 600);
}
