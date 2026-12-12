// screens.js — every non-combat screen of ASHFALL COVENANT: animated menu,
// covenant oath, the branching spire map, draft, shop, rest, events,
// run summary, help and pile/deck browsers. All dense, all palette-strict.

import { PALETTE, FACTION_COLOR, W, H, hexA, panel, text, bigNumber, wrapText, bar, diamond, drawFlame, factionGlyph } from './theme.js';
import { FACTIONS, CARD_BY_ID, ACT_NAMES, POTIONS } from './cards.js';
import { drawBackdrop, drawCard, drawPilgrim } from './render.js';
import { drawTopBug, drawRelicRow, drawButton } from './hud.js';
import { makeInstance, restHealAmount, reachableNodes } from './run.js';
import { seedLabel } from './rng.js';

export function drawMenu(ctx, G, register, time) {
  drawBackdrop(ctx, time, 1, 1.2);
  // Title block.
  text(ctx, 'ASHFALL', W / 2, 128, 104, PALETTE.bone, 'center', 900);
  text(ctx, 'COVENANT', W / 2, 216, 104, PALETTE.ember, 'center', 900);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(W / 2 - 300, 258, 600, 4);
  text(ctx, 'Every card you play burns. The ash forges stronger ones.', W / 2, 288, 24, PALETTE.gold, 'center', 800);
  text(ctx, 'Descend the volcanic spire · swear to Ember, Tide or Thorn · sacrifice your deck to save it', W / 2, 320, 17, hexA(PALETTE.bone, 0.85), 'center', 600);
  // Three covenant flames.
  ['ember', 'tide', 'thorn'].forEach((f, i) => {
    const x = W / 2 + (i - 1) * 210;
    panel(ctx, x - 88, 352, 176, 118, hexA(PALETTE.basalt, 0.9), FACTION_COLOR[f], 16);
    factionGlyph(ctx, f, x, 396, 30);
    text(ctx, FACTIONS[f].name, x, 442, 22, FACTION_COLOR[f], 'center', 900);
  });
  drawButton(ctx, W / 2 - 190, 502, 380, 64, 'BEGIN THE DESCENT', PALETTE.ember, register, 'menu:start', { hover: G.hover === 'menu:start', size: 24 });
  drawButton(ctx, W / 2 - 190, 582, 182, 48, 'HOW TO PLAY', PALETTE.tide, register, 'menu:help', { hover: G.hover === 'menu:help', size: 17 });
  drawButton(ctx, W / 2 + 8, 582, 182, 48, G.muted ? 'SOUND: OFF' : 'SOUND: ON', PALETTE.thorn, register, 'menu:mute', { hover: G.hover === 'menu:mute', size: 17 });
  // Feature strip: proves depth at a glance.
  const feats = ['66 CARDS', '28 RELICS', '3 ACTS · 45 FLOORS', 'BURN-TO-FORGE', 'SEEDED RUNS'];
  feats.forEach((f, i) => {
    const x = 140 + i * 202;
    panel(ctx, x, 668, 188, 44, hexA(PALETTE.basalt, 0.9), hexA(PALETTE.gold, 0.6), 10);
    text(ctx, f, x + 94, 691, 16, PALETTE.bone, 'center', 900);
  });
  if (G.best) text(ctx, `BEST RUN: ACT ${G.best.act} · FLOOR ${G.best.floor} · ${G.best.forged} FORGED`, W / 2, 744, 15, hexA(PALETTE.bone, 0.7), 'center', 700);
  text(ctx, 'Keyboard + mouse + touch · 1-9 play card · F forge · E end turn · M map · D deck', W / 2, 772, 14, hexA(PALETTE.bone, 0.55), 'center', 600);
}

export function drawCovenant(ctx, G, register, time) {
  drawBackdrop(ctx, time, 1, 0.8);
  text(ctx, 'SWEAR YOUR COVENANT', W / 2, 74, 52, PALETTE.bone, 'center', 900);
  text(ctx, 'Your faction decides your cards, your relic and the boss that waits at the crown.', W / 2, 116, 18, PALETTE.gold, 'center', 700);
  const starters = { ember: ['ember-lash', 'twin-coals', 'coal-shield'], tide: ['tide-slap', 'undertow', 'quick-current'], thorn: ['thorn-prick', 'briar-wall', 'venom-dart'] };
  ['ember', 'tide', 'thorn'].forEach((f, i) => {
    const x = 84 + i * 384;
    const hover = G.hover === 'covenant:' + f;
    panel(ctx, x, 148, 356, 520, hexA(PALETTE.basalt, 0.94), FACTION_COLOR[f], 20);
    if (hover) { ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 4; ctx.stroke(); }
    factionGlyph(ctx, f, x + 178, 212, 40);
    text(ctx, FACTIONS[f].name, x + 178, 282, 40, FACTION_COLOR[f], 'center', 900);
    text(ctx, FACTIONS[f].title, x + 178, 314, 16, hexA(PALETTE.bone, 0.8), 'center', 700);
    wrapText(ctx, FACTIONS[f].blurb, x + 178, 346, 300, 22, 16, PALETTE.bone, 'center', 600);
    starters[f].forEach((id, j) => {
      drawCard(ctx, makeInstance(id), x + 26 + j * 106, 404, 98, 140, {});
    });
    drawButton(ctx, x + 58, 576, 240, 56, 'SWEAR TO ' + FACTIONS[f].name, FACTION_COLOR[f], register, 'covenant:' + f, { hover, size: 19 });
    register(x, 148, 356, 520, 'covenant:' + f);
  });
  text(ctx, 'Starter deck: 12 cards · 80 HP · 99 gold · ' + seedLabel(G.pendingSeed), W / 2, 712, 17, hexA(PALETTE.bone, 0.8), 'center', 700);
  drawButton(ctx, 24, 24, 120, 44, '← BACK', PALETTE.tide, register, 'back:menu', { hover: G.hover === 'back:menu', size: 16 });
}

export function mapNodePos(node, totalInFloor) {
  const left = 300, right = 900;
  const x = totalInFloor === 1 ? (left + right) / 2 : left + (node.col / (totalInFloor - 1)) * (right - left);
  const y = 706 - (node.floor / 14) * 486;
  return { x, y };
}

const NODE_STYLE = {
  combat: { color: PALETTE.ember, label: 'COMBAT' },
  elite: { color: PALETTE.gold, label: 'ELITE' },
  rest: { color: PALETTE.thorn, label: 'REST' },
  shop: { color: PALETTE.tide, label: 'SHOP' },
  event: { color: PALETTE.blood, label: 'EVENT' },
  boss: { color: PALETTE.blood, label: 'BOSS' },
};

export function drawNodeIcon(ctx, type, cx, cy, r, color) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  if (type === 'combat' || type === 'elite' || type === 'boss') {
    // Crossed swords.
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.62, cy + r * 0.66);
      ctx.lineTo(cx - dir * r * 0.62, cy - r * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + dir * r * 0.34, cy + r * 0.4);
      ctx.lineTo(cx + dir * r * 0.78, cy + r * 0.18);
      ctx.stroke();
    }
    if (type !== 'combat') diamond(ctx, cx, cy - r * 0.95, r * 0.34, PALETTE.gold);
  } else if (type === 'rest') {
    drawFlame(ctx, cx, cy, r * 0.72, PALETTE.ember, PALETTE.gold, PALETTE.bone);
  } else if (type === 'shop') {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'G', cx, cy + 1, r * 0.95, PALETTE.basalt, 'center', 900);
  } else {
    text(ctx, '?', cx, cy + 1, r * 1.5, color, 'center', 900);
  }
}

export function drawMap(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, 0.55);
  drawTopBug(ctx, run, null, register);
  drawRelicRow(ctx, run, register, G.hover);
  text(ctx, ACT_NAMES[run.act], 640, 132, 30, PALETTE.bone, 'center', 900);
  text(ctx, run.nodeId ? 'Choose your next room — the gold road is the one you walked.' : 'Choose where the descent begins.', 640, 162, 16, PALETTE.gold, 'center', 700);

  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const visited = new Set(run.visited);
  // Edges first.
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const a = mapNodePos(node, floor.length);
      for (const edgeId of node.edges) {
        const target = run.map.nodes[edgeId];
        const b = mapNodePos(target, run.map.floors[target.floor].length);
        const walked = visited.has(node.id) && visited.has(edgeId);
        const open = reachable.has(edgeId) && (!run.nodeId || node.id === run.nodeId);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 12, b.x, b.y);
        ctx.strokeStyle = walked ? PALETTE.gold : open ? hexA(PALETTE.bone, 0.85) : hexA(PALETTE.bone, 0.2);
        ctx.lineWidth = walked ? 5 : open ? 3.4 : 2;
        ctx.setLineDash(walked || open ? [] : [5, 7]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  // Nodes.
  for (const floor of run.map.floors) {
    for (const node of floor) {
      const { x, y } = mapNodePos(node, floor.length);
      const style = NODE_STYLE[node.type];
      const isReachable = reachable.has(node.id);
      const isHere = node.id === run.nodeId;
      const r = node.type === 'boss' ? 30 : node.type === 'elite' ? 24 : 20;
      const pulse = isReachable ? 1 + Math.sin(time * 4) * 0.1 : 1;
      ctx.beginPath(); ctx.arc(x, y, r * pulse + 5, 0, Math.PI * 2);
      ctx.fillStyle = hexA(style.color, isReachable ? 0.34 : 0.1);
      ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = hexA(PALETTE.basalt, 0.96);
      ctx.fill();
      ctx.strokeStyle = isHere ? PALETTE.bone : style.color;
      ctx.lineWidth = isHere ? 4 : 3;
      ctx.stroke();
      drawNodeIcon(ctx, node.type, x, y, r * 0.72, visited.has(node.id) && !isHere ? hexA(style.color, 0.45) : style.color);
      if (node.type === 'boss') text(ctx, 'THE CROWN →', x + 96, y, 15, PALETTE.blood, 'center', 900);
      if (isReachable) register(x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node:' + node.id);
    }
  }
  // Left panel: covenant + deck summary.
  panel(ctx, 18, 190, 228, 330, hexA(PALETTE.basalt, 0.94), FACTION_COLOR[run.faction], 16);
  factionGlyph(ctx, run.faction, 132, 238, 30);
  text(ctx, FACTIONS[run.faction].name + ' COVENANT', 132, 288, 19, FACTION_COLOR[run.faction], 'center', 900);
  const counts = {};
  for (const c of run.deck) counts[CARD_BY_ID[c.defId].type] = (counts[CARD_BY_ID[c.defId].type] || 0) + 1;
  const rows = [
    ['DECK', run.deck.length + ' cards'],
    ['ATTACKS', counts.attack || 0], ['SKILLS', counts.skill || 0], ['POWERS', counts.power || 0],
    ['CURSES', counts.curse || 0], ['RELICS', run.relics.length],
    ['FORGED', run.stats.forged], ['BURNED', run.stats.burned],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 40, 326 + i * 24, 14, hexA(PALETTE.bone, 0.7), 'left', 800);
    text(ctx, String(v), 224, 326 + i * 24, 15, PALETTE.bone, 'right', 900);
  });
  drawButton(ctx, 40, 548, 184, 46, 'VIEW DECK (D)', PALETTE.tide, register, 'view:deck', { hover: G.hover === 'view:deck', size: 16 });
  // Right legend.
  panel(ctx, 1034, 190, 228, 330, hexA(PALETTE.basalt, 0.94), hexA(PALETTE.gold, 0.7), 16);
  text(ctx, 'THE ROAD AHEAD', 1148, 220, 16, PALETTE.gold, 'center', 900);
  Object.entries(NODE_STYLE).forEach(([type, style], i) => {
    const y = 262 + i * 42;
    ctx.beginPath(); ctx.arc(1082, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = hexA(PALETTE.basalt, 0.96); ctx.fill();
    ctx.strokeStyle = style.color; ctx.lineWidth = 2.6; ctx.stroke();
    drawNodeIcon(ctx, type, 1082, y, 12, style.color);
    text(ctx, style.label, 1114, y, 15, PALETTE.bone, 'left', 900);
  });
  text(ctx, 'Elites and bosses', 1148, 530, 13, hexA(PALETTE.bone, 0.65), 'center', 600);
  text(ctx, 'drop relics.', 1148, 550, 13, hexA(PALETTE.bone, 0.65), 'center', 600);
  // Bottom strip.
  panel(ctx, 300, 742, 680, 42, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.bone, 0.3), 10);
  text(ctx, `${seedLabel(run.seed)} · ACT ${run.act}/3 · FLOOR ${run.floor + 1}/15 · ${run.stats.kills} KILLS · ${run.stats.damage} DAMAGE DEALT`, 640, 764, 15, PALETTE.bone, 'center', 800);
}

export function drawDraft(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, 0.7);
  drawTopBug(ctx, run, null, register);
  drawRelicRow(ctx, run, register, G.hover);
  text(ctx, G.draftTitle || 'CHOOSE A CARD', W / 2, 150, 46, PALETTE.bone, 'center', 900);
  text(ctx, G.draftSub || 'One card joins your deck. The rest burn where they lie.', W / 2, 190, 17, PALETTE.gold, 'center', 700);
  const cards = G.draft;
  const cw = 196, ch = 280;
  const totalW = cards.length * cw + (cards.length - 1) * 34;
  cards.forEach((def, i) => {
    const x = W / 2 - totalW / 2 + i * (cw + 34);
    const hover = G.hover === 'draft:' + i;
    if (hover) {
      ctx.beginPath(); ctx.ellipse(x + cw / 2, 560, cw * 0.62, 26, 0, 0, Math.PI * 2);
      ctx.fillStyle = hexA(FACTION_COLOR[def.faction], 0.4); ctx.fill();
    }
    drawCard(ctx, makeInstance(def.id), x, hover ? 222 : 238, cw, ch, { selected: hover, keyLabel: String(i + 1) });
    register(x, 222, cw, ch + 16, 'draft:' + i);
  });
  if (G.rewardLine) text(ctx, G.rewardLine, W / 2, 566, 19, PALETTE.thorn, 'center', 900);
  drawButton(ctx, W / 2 - 150, 606, 300, 56, 'SKIP — BURN THEM ALL', PALETTE.blood, register, 'draft:skip', { hover: G.hover === 'draft:skip', size: 18 });
  // Deck strip.
  panel(ctx, 190, 692, 900, 76, hexA(PALETTE.basalt, 0.92), hexA(PALETTE.bone, 0.3), 12);
  text(ctx, `YOUR DECK (${run.deck.length})`, 214, 714, 13, hexA(PALETTE.bone, 0.75), 'left', 900);
  run.deck.slice(-18).forEach((inst, i) => {
    const def = CARD_BY_ID[inst.defId];
    panel(ctx, 214 + i * 48, 728, 42, 30, hexA(FACTION_COLOR[def.faction], 0.3), FACTION_COLOR[def.faction], 6);
    text(ctx, String(def.cost > 9 ? 'X' : def.cost), 235 + i * 48, 744, 16, PALETTE.bone, 'center', 900);
  });
}

export function drawShop(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, 0.6);
  drawTopBug(ctx, run, null, register);
  drawRelicRow(ctx, run, register, G.hover);
  text(ctx, 'THE ASH MERCHANT', W / 2, 146, 44, PALETTE.bone, 'center', 900);
  text(ctx, '"Everything here was burned once. Everything can burn again."', W / 2, 184, 17, PALETTE.gold, 'center', 700);
  const cardItems = G.shop.filter((i) => i.kind === 'card');
  cardItems.forEach((item, i) => {
    const x = 70 + i * 196;
    const sold = item.sold;
    const afford = run.gold >= item.price && !sold;
    drawCard(ctx, makeInstance(item.def.id), x, 216, 172, 246, { playable: afford, selected: G.hover === 'shop:' + G.shop.indexOf(item) });
    panel(ctx, x + 26, 472, 120, 38, sold ? hexA(PALETTE.bone, 0.15) : PALETTE.gold, PALETTE.bone, 9);
    text(ctx, sold ? 'SOLD' : item.price + ' GOLD', x + 86, 492, 17, sold ? PALETTE.bone : PALETTE.basalt, 'center', 900);
    if (afford) register(x, 216, 172, 294, 'shop:' + G.shop.indexOf(item));
  });
  // Side offers row.
  const others = G.shop.filter((i) => i.kind !== 'card');
  others.forEach((item, i) => {
    const x = 190 + i * 310;
    const sold = item.sold;
    const afford = run.gold >= item.price && !sold;
    panel(ctx, x, 540, 290, 104, hexA(PALETTE.basalt, 0.94), afford ? PALETTE.tide : hexA(PALETTE.bone, 0.3), 14);
    const title = item.kind === 'relic' ? item.relic.name : item.kind === 'potion' ? item.potion.name : 'CARD REMOVAL';
    const body = item.kind === 'relic' ? item.relic.text : item.kind === 'potion' ? item.potion.text : 'Burn one card from your deck forever.';
    text(ctx, title, x + 145, 566, 18, PALETTE.bone, 'center', 900);
    wrapText(ctx, body, x + 145, 592, 260, 18, 14, hexA(PALETTE.bone, 0.8), 'center', 600);
    panel(ctx, x + 85, 622 - 14, 120, 32, sold ? hexA(PALETTE.bone, 0.15) : PALETTE.gold, PALETTE.bone, 8);
    text(ctx, sold ? 'SOLD' : item.price + ' GOLD', x + 145, 625, 15, sold ? PALETTE.bone : PALETTE.basalt, 'center', 900);
    if (afford) register(x, 540, 290, 104, 'shop:' + G.shop.indexOf(item));
  });
  drawButton(ctx, W / 2 - 150, 676, 300, 56, 'LEAVE THE SHOP →', PALETTE.ember, register, 'shop:leave', { hover: G.hover === 'shop:leave', size: 19 });
  if (G.shopMsg) text(ctx, G.shopMsg, W / 2, 756, 16, PALETTE.thorn, 'center', 800);
}

export function drawRest(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, 0.9);
  drawTopBug(ctx, run, null, register);
  drawRelicRow(ctx, run, register, G.hover);
  drawPilgrim(ctx, 300, 560, 1.25, run.faction, time);
  drawFlame(ctx, 520, 540, 64, PALETTE.ember, PALETTE.gold, PALETTE.bone);
  text(ctx, 'A QUIET LEDGE', W / 2 + 120, 170, 48, PALETTE.bone, 'center', 900);
  text(ctx, 'The spire holds its breath. Choose one.', W / 2 + 120, 212, 18, PALETTE.gold, 'center', 700);
  const heal = restHealAmount(run);
  panel(ctx, 640, 262, 520, 150, hexA(PALETTE.basalt, 0.94), PALETTE.thorn, 18);
  text(ctx, 'REST', 900, 302, 30, PALETTE.thorn, 'center', 900);
  text(ctx, `Heal ${heal} HP  (${Math.ceil(run.hp)} → ${Math.min(run.maxHp, Math.ceil(run.hp) + heal)})`, 900, 340, 19, PALETTE.bone, 'center', 700);
  bar(ctx, 740, 362, 320, 18, run.hp / run.maxHp, PALETTE.thorn);
  drawButton(ctx, 760, 448, 280, 54, 'REST AND HEAL', PALETTE.thorn, register, 'rest:heal', { hover: G.hover === 'rest:heal', size: 19 });
  panel(ctx, 640, 528, 520, 110, hexA(PALETTE.basalt, 0.94), PALETTE.gold, 18);
  text(ctx, 'SMITH', 900, 562, 26, PALETTE.gold, 'center', 900);
  text(ctx, 'Upgrade a card forever (bigger numbers, cheaper 2+ costs).', 900, 596, 16, PALETTE.bone, 'center', 600);
  drawButton(ctx, 760, 660, 280, 54, 'UPGRADE A CARD', PALETTE.gold, register, 'rest:smith', { hover: G.hover === 'rest:smith', size: 19 });
  if (G.restMsg) text(ctx, G.restMsg, W / 2, 756, 17, PALETTE.thorn, 'center', 800);
}

export function drawUpgradePicker(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, 0.6);
  text(ctx, 'CHOOSE A CARD TO UPGRADE', W / 2, 76, 42, PALETTE.bone, 'center', 900);
  text(ctx, 'It keeps the + for the whole run.', W / 2, 114, 16, PALETTE.gold, 'center', 700);
  const pool = run.deck.map((inst, i) => [inst, i]).filter(([inst]) => !inst.upgraded && CARD_BY_ID[inst.defId].type !== 'curse');
  pool.slice(0, 12).forEach(([inst, deckIndex], i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 64 + col * 196, y = 150 + row * 278;
    drawCard(ctx, { ...inst, upgraded: true }, x, y, 172, 246, { selected: G.hover === 'upgrade:' + deckIndex });
    register(x, y, 172, 246, 'upgrade:' + deckIndex);
  });
  drawButton(ctx, W / 2 - 130, 724, 260, 50, '← BACK', PALETTE.tide, register, 'rest:back', { hover: G.hover === 'rest:back', size: 17 });
}

export function drawEvent(ctx, G, register, time) {
  const run = G.run;
  const event = G.event;
  drawBackdrop(ctx, time, run.act, 0.75);
  drawTopBug(ctx, run, null, register);
  drawRelicRow(ctx, run, register, G.hover);
  panel(ctx, 240, 150, 800, 170, hexA(PALETTE.basalt, 0.95), PALETTE.blood, 20);
  diamond(ctx, W / 2, 196, 17, PALETTE.blood);
  text(ctx, event.title.toUpperCase(), W / 2, 240, 38, PALETTE.bone, 'center', 900);
  wrapText(ctx, event.body, W / 2, 284, 700, 24, 18, hexA(PALETTE.bone, 0.88), 'center', 600);
  event.choices.forEach((choice, i) => {
    const y = 356 + i * 92;
    const hover = G.hover === 'event:' + i;
    panel(ctx, 300, y, 680, 76, hover ? hexA(PALETTE.blood, 0.3) : hexA(PALETTE.basalt, 0.94), PALETTE.blood, 14);
    bigNumber(ctx, String(i + 1), 352, y + 39, 34, PALETTE.blood);
    text(ctx, choice.label, 396, y + 39, 19, PALETTE.bone, 'left', 800);
    register(300, y, 680, 76, 'event:' + i);
  });
  if (G.eventMsg) text(ctx, G.eventMsg, W / 2, 668, 18, PALETTE.thorn, 'center', 900);
}

export function drawSummary(ctx, G, register, time) {
  const run = G.run;
  drawBackdrop(ctx, time, run.act, run.won ? 1.3 : 0.4);
  text(ctx, run.won ? 'THE SPIRE IS YOURS' : 'THE ASH TAKES ANOTHER NAME', W / 2, 110, run.won ? 62 : 52, run.won ? PALETTE.gold : PALETTE.blood, 'center', 900);
  text(ctx, run.won ? 'Three covenants bow. The crown burns gold.' : `You fell in ${ACT_NAMES[run.act]} at floor ${run.floor + 1}.`, W / 2, 162, 19, PALETTE.bone, 'center', 700);
  drawPilgrim(ctx, 260, 560, 1.3, run.faction, time);
  const s = run.stats;
  const rows = [
    ['FLOORS CLIMBED', s.floors], ['CARDS DRAFTED', s.drafted], ['CARDS BURNED', s.burned],
    ['CARDS FORGED', s.forged], ['DAMAGE DEALT', s.damage], ['ENEMIES SLAIN', s.kills],
    ['ELITES FELLED', s.elites], ['GOLD EARNED', s.goldEarned],
    ['FINAL DECK', run.deck.length + ' cards'], ['RELICS', run.relics.length],
    ['SEED', seedLabel(run.seed).replace('SEED ', '')],
  ];
  panel(ctx, 470, 206, 560, 440, hexA(PALETTE.basalt, 0.94), PALETTE.gold, 18);
  text(ctx, 'RUN SUMMARY', 750, 240, 22, PALETTE.gold, 'center', 900);
  rows.forEach(([k, v], i) => {
    const y = 282 + i * 33;
    text(ctx, k, 510, y, 16, hexA(PALETTE.bone, 0.75), 'left', 800);
    text(ctx, String(v), 990, y, 19, PALETTE.bone, 'right', 900);
  });
  drawButton(ctx, 500, 676, 300, 58, 'NEW DESCENT', PALETTE.ember, register, 'summary:again', { hover: G.hover === 'summary:again', size: 20 });
  drawButton(ctx, 820, 676, 260, 58, 'MENU', PALETTE.tide, register, 'summary:menu', { hover: G.hover === 'summary:menu', size: 20 });
}

export function drawHelp(ctx, G, register, time) {
  drawBackdrop(ctx, time, 1, 0.5);
  panel(ctx, 90, 56, 1100, 660, hexA(PALETTE.basalt, 0.96), PALETTE.gold, 20);
  text(ctx, 'HOW TO PLAY — ASHFALL COVENANT', W / 2, 104, 36, PALETTE.bone, 'center', 900);
  const lines = [
    ['THE HOOK', 'Every card you play BURNS into your ash pile (+1 Ash). Spend 3 Ash to FORGE a card in hand: gold foil, doubled numbers. Press F, then pick a card.'],
    ['COMBAT', '3 Energy, draw 5. Enemy intent badges show exactly what happens next — ATK 14 means plan your Block now. Click a card, then click an enemy (or keys 1-9). E ends the turn.'],
    ['KEYWORDS', 'Poison ticks each enemy turn · Vulnerable = +50% damage taken · Weak = -25% damage dealt · Exhaust leaves the combat · Retain stays in hand · Ethereal burns unplayed.'],
    ['THE SPIRE', '3 acts, 15 floors each, branching rooms: combat, elite (relic!), rest (heal or upgrade), shop, event, and a phased boss at the crown. M opens the map, D your deck.'],
    ['COVENANTS', 'Ember = damage + strength · Tide = draw + control · Thorn = poison + armor. Drafts favour your faction, but the other two still whisper.'],
    ['WINNING', 'Forge early, forge often. Thin decks burn brighter: remove basics at shops, upgrade your best card at rests, and never waste ash on a card you would not play.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 158 + i * 84;
    text(ctx, head, 140, y, 18, PALETTE.gold, 'left', 900);
    wrapText(ctx, body, 140, y + 28, 1000, 22, 16, PALETTE.bone, 'left', 600);
  });
  drawButton(ctx, W / 2 - 140, 676, 280, 54, 'BACK', PALETTE.ember, register, 'back:menu', { hover: G.hover === 'back:menu', size: 19 });
}

export function drawCardBrowser(ctx, G, register, time, title, instances) {
  drawBackdrop(ctx, time, G.run ? G.run.act : 1, 0.45);
  panel(ctx, 40, 40, 1200, 700, hexA(PALETTE.basalt, 0.96), PALETTE.tide, 20);
  text(ctx, title + ` (${instances.length})`, W / 2, 86, 34, PALETTE.bone, 'center', 900);
  const perRow = 8;
  instances.slice(0, 24).forEach((inst, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    drawCard(ctx, inst, 72 + col * 146, 122 + row * 196, 132, 186, {});
  });
  if (!instances.length) text(ctx, 'Empty. Nothing here yet.', W / 2, 380, 20, hexA(PALETTE.bone, 0.7), 'center', 700);
  if (instances.length > 24) text(ctx, `+ ${instances.length - 24} more cards`, W / 2, 712, 15, hexA(PALETTE.bone, 0.7), 'center', 700);
  drawButton(ctx, W - 190, 664, 140, 48, 'CLOSE (Esc)', PALETTE.ember, register, 'browser:close', { hover: G.hover === 'browser:close', size: 15 });
}

export function drawPause(ctx, G, register) {
  ctx.fillStyle = 'rgba(10,8,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 220, 480, 360, hexA(PALETTE.basalt, 0.98), PALETTE.gold, 20);
  text(ctx, 'PAUSED', W / 2, 282, 46, PALETTE.bone, 'center', 900);
  text(ctx, 'The ash waits for no one. Well — except now.', W / 2, 322, 15, hexA(PALETTE.bone, 0.75), 'center', 600);
  drawButton(ctx, W / 2 - 160, 356, 320, 56, 'RESUME', PALETTE.thorn, register, 'pause:resume', { hover: G.hover === 'pause:resume', size: 20 });
  drawButton(ctx, W / 2 - 160, 428, 320, 56, G.muted ? 'SOUND: OFF' : 'SOUND: ON', PALETTE.tide, register, 'pause:mute', { hover: G.hover === 'pause:mute', size: 18 });
  drawButton(ctx, W / 2 - 160, 500, 320, 56, 'ABANDON RUN', PALETTE.blood, register, 'pause:quit', { hover: G.hover === 'pause:quit', size: 18 });
}
