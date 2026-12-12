// main.js — ASHFALL COVENANT entry point: screen flow, the dense combat
// scene, mouse / keyboard / touch input, particles, floating damage,
// screen shake, and deterministic screenshot staging (?shot=cover|forge|map|draft).

import { PALETTE, FACTION_COLOR, W, H, hexA, panel, text, bigNumber, bar, diamond, factionGlyph } from './theme.js';
import { CARD_BY_ID, FACTIONS, RELIC_BY_ID, POTIONS, cardCost } from './cards.js';
import {
  createRun, startCombat, playCard, forgeCard, endTurn, usePotion, canPlay,
  combatRewards, gainRelic, randomRelic, shopStock, restHealAmount,
  applyEventChoice, advanceAct, forgeCost, makeInstance,
} from './run.js';
import { EVENTS } from './cards.js';
import { drawBackdrop, drawCard, drawEnemy, drawPilgrim, drawIntentBadge, drawStatusPips, drawHpBar } from './render.js';
import { drawTopBug, drawRelicRow, drawSpireRail, drawEnergyOrbs, drawAshForge, drawPiles, drawTicker, drawButton, drawTooltip } from './hud.js';
import { drawMenu, drawCovenant, drawMap, drawDraft, drawShop, drawRest, drawUpgradePicker, drawEvent, drawSummary, drawHelp, drawCardBrowser, drawPause } from './screens.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';
import { hashSeed } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const G = {
  screen: 'menu', run: null, combat: null, draft: [], draftTitle: '', draftSub: '', rewardLine: '',
  shop: [], shopMsg: '', event: null, eventMsg: '', restMsg: '',
  hover: null, mouse: { x: 0, y: 0 }, selectedCard: -1, forgeMode: false,
  floaters: [], particles: [], shake: 0, enemyFlash: new Map(),
  pendingSeed: hashSeed(params.get('seed') || String(Date.now())),
  paused: false, browser: null, afterCombat: null, forgeBanner: null,
  muted: false, best: loadBest(), time: 0, dragCard: -1,
};
let hitboxes = [];
function register(x, y, w, h, id) { hitboxes.push({ x, y, w, h, id }); }

function loadBest() {
  try { return JSON.parse(localStorage.getItem('ashfall-best') || 'null'); } catch { return null; }
}
function saveBest() {
  const run = G.run;
  if (!run) return;
  const record = { act: run.act, floor: run.floor + 1, forged: run.stats.forged, won: run.won };
  if (!G.best || record.act * 100 + record.floor > G.best.act * 100 + G.best.floor) {
    G.best = record;
    try { localStorage.setItem('ashfall-best', JSON.stringify(record)); } catch { /* private mode */ }
  }
}

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function burst(x, y, color, n = 26, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.9, max: 0.9, color, r: 2 + Math.random() * 4 });
  }
}
function floater(x, y, str, color, size = 30) {
  G.floaters.push({ x, y, str, color, size, t: 0 });
}

// ---------- Run flow ----------
function startRun(faction) {
  G.run = createRun(G.pendingSeed, faction);
  // Meta unlock: reaching Act II in a past run unlocks the Ash Sifter.
  if (G.best && G.best.act >= 2) gainRelic(G.run, RELIC_BY_ID['ash-sifter']);
  G.combat = null;
  G.screen = 'map';
  announce(`Sworn to ${FACTIONS[faction].name}. Choose your first room.`);
  sfx.forge();
}

function enterNode(node) {
  const run = G.run;
  run.nodeId = node.id;
  run.floor = node.floor;
  run.visited.push(node.id);
  run.stats.floors++;
  G.selectedCard = -1; G.forgeMode = false;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    G.combat = startCombat(run, node.type);
    G.afterCombat = node.type;
    G.screen = 'combat';
    announce(G.combat.log[G.combat.log.length - 1]);
  } else if (node.type === 'shop') {
    G.shop = shopStock(run); G.shopMsg = ''; G.screen = 'shop';
  } else if (node.type === 'rest') {
    G.restMsg = ''; G.screen = 'rest';
  } else if (node.type === 'event') {
    G.event = run.rng.pick(EVENTS); G.eventMsg = ''; G.screen = 'event';
  }
}

function finishCombat() {
  const run = G.run;
  const combat = G.combat;
  if (!combat.won) {
    saveBest();
    G.screen = 'summary';
    sfx.defeat();
    return;
  }
  sfx.victory();
  const nodeType = G.afterCombat;
  const rewards = combatRewards(run, nodeType);
  let line = `+${rewards.gold} gold`;
  if (rewards.relic && gainRelic(run, rewards.relic)) line += ` · RELIC: ${rewards.relic.name}`;
  if (rewards.potion) { run.potions.push(rewards.potion); line += ` · ${POTIONS.find((p) => p.id === rewards.potion).name}`; }
  G.rewardLine = line;
  G.draft = rewards.draft;
  G.draftTitle = nodeType === 'boss' ? 'THE CROWN CRACKS OPEN' : nodeType === 'elite' ? 'ELITE FELLED — CHOOSE' : 'CHOOSE A CARD';
  G.draftSub = 'One card joins your deck. The rest burn where they lie.';
  G.pendingBoss = nodeType === 'boss';
  G.screen = 'draft';
  G.combat = null;
}

function afterDraft() {
  const run = G.run;
  if (G.pendingBoss) {
    G.pendingBoss = false;
    if (!advanceAct(run)) { saveBest(); G.screen = 'summary'; return; }
    announce(`Act ${run.act} begins.`);
  }
  G.screen = 'map';
}

// ---------- Combat actions ----------
function enemyPositions() {
  const alive = G.combat.enemies;
  const n = alive.length;
  const spread = n === 1 ? [760] : n === 2 ? [610, 920] : n === 3 ? [500, 730, 955] : [470, 660, 850, 1040];
  return alive.map((enemy, i) => ({
    enemy, index: i, cx: spread[Math.min(i, spread.length - 1)],
    groundY: 492, scale: enemy.boss ? 1.32 : enemy.elite ? 1.14 : 0.98,
  }));
}

function handleCombatEvents(events) {
  const positions = enemyPositions();
  for (const ev of events) {
    if (ev.type === 'hit' || ev.type === 'poisonTick' || ev.type === 'thorns') {
      const pos = positions.find((p) => p.enemy === ev.enemy);
      if (pos) {
        floater(pos.cx, 330, ev.amount > 0 ? '-' + ev.amount : 'BLOCKED', ev.type === 'poisonTick' ? PALETTE.thorn : PALETTE.gold, ev.amount >= 18 ? 44 : 30);
        G.enemyFlash.set(ev.enemy, 0.16);
        burst(pos.cx, 400, PALETTE.ember, ev.amount >= 18 ? 34 : 16);
      }
      sfx.hit(ev.amount >= 18);
      if (ev.amount >= 18) G.shake = Math.max(G.shake, 9);
    } else if (ev.type === 'playerHit') {
      floater(190, 330, ev.amount > 0 ? '-' + ev.amount : 'BLOCKED', ev.amount > 0 ? PALETTE.blood : PALETTE.tide, 34);
      if (ev.amount > 0) { G.shake = Math.max(G.shake, 7); sfx.hit(true); } else sfx.block();
    } else if (ev.type === 'poison') sfx.poison();
    else if (ev.type === 'enrage' || ev.type === 'phase') { sfx.enrage(); G.shake = Math.max(G.shake, 10); }
    else if (ev.type === 'kill') {
      const pos = positions.find((p) => p.enemy === ev.enemy);
      if (pos) burst(pos.cx, 420, PALETTE.gold, 46, 340);
    }
  }
}

function needsTarget(def) {
  return (def.fx.dmg || def.fx.poison || def.fx.poisonDouble) && !def.fx.aoe;
}

function tryPlayCard(handIndex, targetIndex = null) {
  const run = G.run, combat = G.combat;
  const inst = combat.hand[handIndex];
  if (!inst) return;
  if (G.forgeMode) { tryForge(handIndex); return; }
  if (!canPlay(run, combat, inst)) { floater(640, 520, 'NOT ENOUGH ENERGY', PALETTE.blood, 24); return; }
  const def = CARD_BY_ID[inst.defId];
  if (needsTarget(def) && targetIndex === null && combat.enemies.filter((e) => e.hp > 0).length > 1) {
    G.selectedCard = G.selectedCard === handIndex ? -1 : handIndex;
    announce(`Choose a target for ${def.name}.`);
    sfx.click();
    return;
  }
  const target = targetIndex ?? Math.max(0, combat.enemies.findIndex((e) => e.hp > 0));
  const before = combat.ash;
  const result = playCard(run, combat, handIndex, target);
  if (result.ok) {
    G.selectedCard = -1;
    sfx.cardPlay();
    setTimeout(() => sfx.burn(), 90);
    burst(640, 600, PALETTE.ember, 20, 200);
    if (combat.ash > before && combat.ash >= forgeCost(run)) floater(1126, 430, 'FORGE READY', PALETTE.gold, 26);
    handleCombatEvents(result.events);
    if (combat.over) setTimeout(finishCombat, 900);
  }
}

function tryForge(handIndex) {
  const run = G.run, combat = G.combat;
  const result = forgeCard(run, combat, handIndex);
  if (result.ok) {
    G.forgeMode = false;
    G.forgeBanner = { inst: result.inst, t: 0 };
    sfx.forge();
    burst(640, 520, PALETTE.gold, 60, 380);
    floater(640, 430, 'FORGED FROM ASH', PALETTE.gold, 40);
    announce(`${CARD_BY_ID[result.inst.defId].name} forged. Numbers doubled.`);
  } else {
    floater(640, 520, combat.ash < forgeCost(run) ? 'NOT ENOUGH ASH' : 'CANNOT FORGE THAT', PALETTE.blood, 24);
  }
}

function doEndTurn() {
  if (!G.combat || G.combat.over) return;
  G.selectedCard = -1; G.forgeMode = false;
  const events = endTurn(G.run, G.combat);
  handleCombatEvents(events);
  sfx.draw();
  if (G.combat.over) setTimeout(finishCombat, 900);
}

// ---------- Combat scene ----------
function drawCombat(time) {
  const run = G.run, combat = G.combat;
  drawBackdrop(ctx, time, run.act, 1);
  drawTopBug(ctx, run, combat, register);
  drawRelicRow(ctx, run, register, G.hover);
  drawSpireRail(ctx, run);

  // Player panel (left).
  const p = combat.player;
  panel(ctx, 14, 112, 262, 188, hexA(PALETTE.basalt, 0.94), FACTION_COLOR[run.faction], 16);
  factionGlyph(ctx, run.faction, 46, 142, 17);
  text(ctx, 'COVENANT PILGRIM', 74, 136, 17, PALETTE.bone, 'left', 900);
  text(ctx, FACTIONS[run.faction].title, 74, 156, 12, hexA(PALETTE.bone, 0.7), 'left', 700);
  bar(ctx, 30, 172, 230, 22, Math.max(0, run.hp) / run.maxHp, run.hp / run.maxHp > 0.35 ? PALETTE.thorn : PALETTE.blood);
  bigNumber(ctx, `${Math.max(0, Math.ceil(run.hp))} / ${run.maxHp}`, 145, 184, 24, PALETTE.bone);
  // Block shield + stats grid.
  drawShield(52, 224, p.block);
  const stats = [
    ['STR', p.strength], ['DEX', p.dex], ['THORNS', p.thorns], ['REGEN', p.regen],
  ];
  stats.forEach(([k, v], i) => {
    const x = 96 + (i % 2) * 92, y = 216 + Math.floor(i / 2) * 30;
    text(ctx, k, x, y, 12, hexA(PALETTE.bone, 0.65), 'left', 800);
    bigNumber(ctx, String(v), x + 62, y, 20, v > 0 ? PALETTE.gold : hexA(PALETTE.bone, 0.5), 'left');
  });
  const pStatus = [];
  if (p.poison) pStatus.push(['POISON ' + p.poison, PALETTE.thorn]);
  if (p.vuln) pStatus.push(['VULN ' + p.vuln, PALETTE.blood]);
  if (p.weak) pStatus.push(['WEAK ' + p.weak, PALETTE.tide]);
  drawStatusPips(ctx, pStatus, 145, 264);
  if (combat.powers.length) text(ctx, 'POWERS: ' + combat.powers.join(' · '), 30, 288, 12, PALETTE.gold, 'left', 800);

  drawPilgrim(ctx, 212, 552, 0.92, run.faction, time);

  // Enemies with intents.
  for (const pos of enemyPositions()) {
    const enemy = pos.enemy;
    if (enemy.hp <= 0) continue;
    const flash = (G.enemyFlash.get(enemy) || 0) > 0 ? 1 : 0;
    const targeted = G.selectedCard >= 0;
    if (targeted) {
      ctx.beginPath(); ctx.ellipse(pos.cx, pos.groundY + 8, 92 * pos.scale, 20, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.blood; ctx.lineWidth = 3.4; ctx.stroke();
    }
    const drawn = drawEnemy(ctx, enemy, pos.cx, pos.groundY, pos.scale, time, flash);
    drawIntentBadge(ctx, enemy, pos.cx, drawn.top - 6, time);
    text(ctx, enemy.name.toUpperCase() + (enemy.elite ? ' · ELITE' : enemy.boss ? ' · BOSS' : ''), pos.cx, pos.groundY + 34, enemy.boss ? 19 : 16, enemy.elite || enemy.boss ? PALETTE.gold : PALETTE.bone, 'center', 900);
    drawHpBar(ctx, pos.cx, pos.groundY + 62, 168, enemy.hp, enemy.maxHp, enemy.block);
    const status = [];
    if (enemy.poison) status.push(['POISON ' + enemy.poison, PALETTE.thorn]);
    if (enemy.vuln) status.push(['VULN ' + enemy.vuln, PALETTE.blood]);
    if (enemy.weak) status.push(['WEAK ' + enemy.weak, PALETTE.tide]);
    if (enemy.strength) status.push(['STR +' + enemy.strength, PALETTE.ember]);
    drawStatusPips(ctx, status, pos.cx, pos.groundY + 92);
    register(pos.cx - 90, drawn.top - 34, 180, 300, 'enemy:' + pos.index);
  }

  // Target arrow from selected card.
  if (G.selectedCard >= 0) {
    text(ctx, 'CHOOSE A TARGET', 760, 196, 26, PALETTE.blood, 'center', 900);
  }
  if (G.forgeMode) {
    text(ctx, 'FORGE: PICK A CARD IN HAND', 640, 196, 28, PALETTE.gold, 'center', 900);
  }

  drawEnergyOrbs(ctx, combat, 316, 462);
  drawAshForge(ctx, run, combat, forgeCost(run), time, register, G.forgeMode);
  drawButton(ctx, W - 252, 592, 196, 62, 'END TURN (E)', PALETTE.blood, register, 'endturn', { hover: G.hover === 'endturn', size: 20 });
  drawButton(ctx, 14, 310, 124, 42, 'MAP (M)', PALETTE.tide, register, 'view:map', { hover: G.hover === 'view:map', size: 15 });
  drawButton(ctx, 146, 310, 130, 42, 'DECK (D)', PALETTE.thorn, register, 'view:deck', { hover: G.hover === 'view:deck', size: 15 });
  drawPiles(ctx, combat, register);
  drawTicker(ctx, combat);

  // Hand fan.
  const hand = combat.hand;
  const cw = 148, ch = 198;
  const spacing = hand.length <= 1 ? 0 : Math.min(126, 660 / (hand.length - 1));
  const startX = 632 - ((hand.length - 1) * spacing) / 2;
  hand.forEach((inst, i) => {
    const def = CARD_BY_ID[inst.defId];
    const hover = G.hover === 'card:' + i || G.selectedCard === i;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    const x = startX + i * spacing - cw / 2;
    const y = 588 + Math.abs(i - (hand.length - 1) / 2) * 5 - (hover ? 42 : 0);
    drawCard(ctx, inst, x, y, cw, ch, {
      angle: hover ? 0 : angle,
      playable: canPlay(run, combat, inst) || G.forgeMode,
      selected: G.selectedCard === i || (G.forgeMode && !inst.forged && def.type !== 'curse'),
      keyLabel: String(i + 1),
    });
    register(x, y, cw, ch, 'card:' + i);
  });

  // Forge banner moment.
  if (G.forgeBanner) {
    const t = G.forgeBanner.t;
    const scale = SHOT ? 1 : Math.min(1, t * 4);
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,18,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.translate(640, 392);
    ctx.scale(scale, scale);
    drawCard(ctx, G.forgeBanner.inst, -118, -168, 236, 336, { selected: true });
    panel(ctx, -260, 196, 520, 58, PALETTE.gold, PALETTE.bone, 12);
    text(ctx, 'FORGED FROM ASH', 0, 226, 34, PALETTE.basalt, 'center', 900);
    text(ctx, `Ash ${combat.ash + forgeCost(run)} → ${combat.ash} · numbers doubled · burns brighter`, 0, 282, 17, PALETTE.bone, 'center', 800);
    ctx.restore();
  }
}

function drawShield(cx, cy, value) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx + 21, cy - 15); ctx.lineTo(cx + 21, cy + 6);
  ctx.quadraticCurveTo(cx + 21, cy + 22, cx, cy + 27);
  ctx.quadraticCurveTo(cx - 21, cy + 22, cx - 21, cy + 6); ctx.lineTo(cx - 21, cy - 15);
  ctx.closePath();
  ctx.fillStyle = value > 0 ? PALETTE.tide : hexA(PALETTE.bone, 0.18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bone; ctx.lineWidth = 2.4; ctx.stroke();
  bigNumber(ctx, String(value), cx, cy + 2, 24, value > 0 ? PALETTE.basalt : PALETTE.bone);
  text(ctx, 'BLOCK', cx, cy + 40, 11, hexA(PALETTE.bone, 0.7), 'center', 900);
}

// ---------- Remove picker (shop) ----------
function drawRemovePicker(time) {
  drawBackdrop(ctx, time, G.run.act, 0.55);
  text(ctx, 'BURN A CARD FROM YOUR DECK FOREVER', W / 2, 76, 38, PALETTE.bone, 'center', 900);
  text(ctx, 'Thinner decks burn brighter.', W / 2, 114, 16, PALETTE.gold, 'center', 700);
  G.run.deck.slice(0, 12).forEach((inst, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 64 + col * 196, y = 150 + row * 278;
    drawCard(ctx, inst, x, y, 172, 246, { selected: G.hover === 'remove:' + i });
    register(x, y, 172, 246, 'remove:' + i);
  });
  drawButton(ctx, W / 2 - 130, 724, 260, 50, '← BACK TO SHOP', PALETTE.tide, register, 'remove:back', { hover: G.hover === 'remove:back', size: 16 });
}

// ---------- Input ----------
function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}
function hitAt(x, y) {
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const b = hitboxes[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  const pos = toGameCoords(event);
  G.mouse = pos;
  G.hover = hitAt(pos.x, pos.y);
});
canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const pos = toGameCoords(event);
  const id = hitAt(pos.x, pos.y);
  if (id && id.startsWith('card:')) G.dragCard = Number(id.slice(5));
});
canvas.addEventListener('pointerup', (event) => {
  ensureAudio();
  const pos = toGameCoords(event);
  const id = hitAt(pos.x, pos.y);
  // Drag release onto an enemy plays the dragged card at it.
  if (G.dragCard >= 0 && id && id.startsWith('enemy:') && G.screen === 'combat') {
    tryPlayCard(G.dragCard, Number(id.slice(6)));
    G.dragCard = -1;
    return;
  }
  G.dragCard = -1;
  if (id) handleAction(id);
});

function handleAction(id) {
  if (G.paused) {
    if (id === 'pause:resume') G.paused = false;
    else if (id === 'pause:mute') { G.muted = toggleMute(); }
    else if (id === 'pause:quit') { G.paused = false; G.screen = 'menu'; G.run = null; G.combat = null; }
    return;
  }
  if (G.browser) {
    if (id === 'browser:close') G.browser = null;
    return;
  }
  const [kind, arg] = id.split(/:(.*)/s).filter((s) => s !== '');
  switch (kind) {
    case 'menu':
      if (arg === 'start') G.screen = 'covenant';
      else if (arg === 'help') G.screen = 'help';
      else if (arg === 'mute') G.muted = toggleMute();
      break;
    case 'back': G.screen = 'menu'; break;
    case 'covenant': startRun(arg); break;
    case 'node': {
      const node = G.run.map.nodes[arg];
      if (node) { sfx.click(); enterNode(node); }
      break;
    }
    case 'card': tryPlayCard(Number(arg)); break;
    case 'enemy':
      if (G.selectedCard >= 0) tryPlayCard(G.selectedCard, Number(arg));
      break;
    case 'forge':
      if (G.combat.ash >= forgeCost(G.run)) { G.forgeMode = !G.forgeMode; G.selectedCard = -1; sfx.click(); }
      else floater(1126, 430, 'NOT ENOUGH ASH', PALETTE.blood, 22);
      break;
    case 'endturn': doEndTurn(); break;
    case 'potion': {
      if (G.screen === 'combat' && G.combat) {
        const result = usePotion(G.run, G.combat, Number(arg), Math.max(0, G.combat.enemies.findIndex((e) => e.hp > 0)));
        if (result.ok) { sfx.heal(); handleCombatEvents(result.events); if (G.combat.over) setTimeout(finishCombat, 900); }
      }
      break;
    }
    case 'pile': {
      const piles = { draw: G.combat.drawPile, discard: G.combat.discard, ash: G.combat.ashPile, exhaust: G.combat.exhaustPile };
      G.browser = { title: arg.toUpperCase() + ' PILE', cards: piles[arg] || [] };
      break;
    }
    case 'view':
      if (arg === 'deck') G.browser = { title: 'YOUR DECK', cards: G.run.deck };
      else if (arg === 'map' && G.screen === 'combat') G.browser = { title: 'THE SPIRE (M)', cards: [], mapPeek: true };
      break;
    case 'draft':
      if (arg === 'skip') { G.rewardLine = ''; afterDraft(); }
      else {
        const def = G.draft[Number(arg)];
        if (def) {
          G.run.deck.push(makeInstance(def.id));
          G.run.stats.drafted++;
          sfx.gold();
          announce(`${def.name} joins your deck.`);
          afterDraft();
        }
      }
      break;
    case 'shop': {
      if (arg === 'leave') { G.screen = 'map'; break; }
      const item = G.shop[Number(arg)];
      if (!item || item.sold || G.run.gold < item.price) break;
      if (item.kind === 'remove') { G.pendingRemoveItem = item; G.screen = 'remove'; break; }
      G.run.gold -= item.price;
      item.sold = true;
      if (item.kind === 'card') { G.run.deck.push(makeInstance(item.def.id)); G.run.stats.drafted++; G.shopMsg = `${item.def.name} joins your deck.`; }
      else if (item.kind === 'relic') { gainRelic(G.run, item.relic); G.shopMsg = `Relic gained: ${item.relic.name}`; }
      else if (item.kind === 'potion') { G.run.potions.push(item.potion.id); G.shopMsg = `${item.potion.name} pocketed.`; }
      sfx.gold();
      break;
    }
    case 'remove':
      if (arg === 'back') { G.screen = 'shop'; break; }
      {
        const inst = G.run.deck[Number(arg)];
        if (inst && G.pendingRemoveItem) {
          G.run.gold -= G.pendingRemoveItem.price;
          G.pendingRemoveItem.sold = true;
          G.shopMsg = `${CARD_BY_ID[inst.defId].name} burned forever. Deck thinned.`;
          G.run.deck.splice(Number(arg), 1);
          sfx.burn();
        }
        G.screen = 'shop';
      }
      break;
    case 'rest':
      if (arg === 'heal') {
        G.run.hp = Math.min(G.run.maxHp, G.run.hp + restHealAmount(G.run));
        sfx.heal();
        G.screen = 'map';
      } else if (arg === 'smith') G.screen = 'upgrade';
      else if (arg === 'back') G.screen = 'rest';
      break;
    case 'upgrade': {
      const inst = G.run.deck[Number(arg)];
      if (inst) { inst.upgraded = true; sfx.forge(); announce(`${CARD_BY_ID[inst.defId].name}+ upgraded.`); }
      G.screen = 'map';
      break;
    }
    case 'event': {
      const result = applyEventChoice(G.run, G.event, Number(arg));
      G.eventMsg = result.notes.join(' · ') || 'Nothing happens. The spire shrugs.';
      sfx.gold();
      if (result.eliteFight) {
        setTimeout(() => {
          G.combat = startCombat(G.run, 'elite');
          G.afterCombat = 'elite';
          G.screen = 'combat';
        }, 1100);
      } else {
        setTimeout(() => { if (G.screen === 'event') G.screen = 'map'; }, 1500);
      }
      break;
    }
    case 'summary':
      if (arg === 'again') { G.pendingSeed = hashSeed(String(Date.now())); G.screen = 'covenant'; }
      else G.screen = 'menu';
      break;
    case 'relic': break; // tooltip only
    default: break;
  }
}

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (G.browser) G.browser = null;
    else if (G.screen === 'combat' || G.screen === 'map') G.paused = !G.paused;
    else if (G.screen === 'help' || G.screen === 'covenant') G.screen = 'menu';
    return;
  }
  if (G.paused || G.browser) return;
  if (G.screen === 'combat') {
    if (/^[1-9]$/.test(key)) tryPlayCard(Number(key) - 1);
    else if (key === 'e') doEndTurn();
    else if (key === 'f') handleAction('forge');
    else if (key === 'm') handleAction('view:map');
    else if (key === 'd') handleAction('view:deck');
  } else if (G.screen === 'draft' && /^[1-9]$/.test(key)) {
    handleAction('draft:' + (Number(key) - 1));
  } else if (G.screen === 'map' && key === 'd') {
    handleAction('view:deck');
  } else if (key === 'enter' && G.screen === 'menu') {
    G.screen = 'covenant';
  }
});

// ---------- Screenshot staging (deterministic, real renders) ----------
function stageShot(name) {
  const seed = hashSeed('ashfall-cover');
  if (name === 'cover' || name === 'forge') {
    G.run = createRun(seed, 'ember');
    G.run.act = 2; G.run.floor = 7; G.run.hp = 54; G.run.gold = 187;
    for (const id of ['ash-sifter', 'golden-anvil', 'basalt-plate', 'war-banner', 'coin-purse', 'ash-crown']) {
      if (!G.run.relics.includes(id)) G.run.relics.push(id);
    }
    G.run.potions = ['fire', 'ash'];
    G.run.deck.push(makeInstance('magma-fist', true), makeInstance('wildfire'), makeInstance('stoke'));
    G.combat = startCombat(G.run, 'elite');
    const c = G.combat;
    c.turn = 4;
    c.ash = 7;
    c.player.block = 12; c.player.energy = 2; c.player.strength = 2; c.player.thorns = 3;
    c.powers = ['Stoke the Furnace'];
    // Elite + two companions, telegraphed and wounded.
    c.enemies[0].hp = Math.round(c.enemies[0].maxHp * 0.62);
    c.enemies[0].intent = { type: 'attack', label: 'ATK 14', value: 14, hits: 1 };
    c.enemies[0].poison = 6; c.enemies[0].vuln = 2;
    while (c.enemies.length < 3) {
      const extra = { ...c.enemies[c.enemies.length - 1] };
      c.enemies.push(extra);
    }
    c.enemies[1].name = 'Tide Wraith'; c.enemies[1].kind = 'wraith'; c.enemies[1].elite = false;
    c.enemies[1].hp = 31; c.enemies[1].maxHp = 48; c.enemies[1].block = 8;
    c.enemies[1].intent = { type: 'buff', label: 'BUFF', value: 3 }; c.enemies[1].poison = 0; c.enemies[1].vuln = 0;
    c.enemies[2].name = 'Glass Eel'; c.enemies[2].kind = 'eel'; c.enemies[2].elite = false;
    c.enemies[2].hp = 24; c.enemies[2].maxHp = 38; c.enemies[2].block = 0;
    c.enemies[2].intent = { type: 'attack', label: 'ATK 5x3', value: 5, hits: 3 }; c.enemies[2].weak = 1; c.enemies[2].poison = 3; c.enemies[2].vuln = 0;
    const forged = makeInstance('magma-fist', true);
    forged.forged = true;
    c.hand = [makeInstance('ember-lash'), makeInstance('coal-shield'), forged, makeInstance('twin-coals'), makeInstance('sear'), makeInstance('flare-up')];
    c.drawPile = c.drawPile.slice(0, 9);
    c.discard = [makeInstance('strike'), makeInstance('guard'), makeInstance('jab')];
    c.ashPile = [makeInstance('strike'), makeInstance('kindle'), makeInstance('ember-lash'), makeInstance('guard'), makeInstance('spark-rain'), makeInstance('strike'), makeInstance('twin-coals')];
    c.log = ['Forged Magma Fist+ from 3 ash!', 'Thorn poison ticks for 6 on Mirror Leviathan.', 'Elite enrages below 50% HP — finish it now.'];
    G.screen = 'combat';
    if (name === 'forge') {
      G.forgeBanner = { inst: forged, t: 1 };
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2;
        const r = 150 + (i % 5) * 34;
        G.particles.push({ x: 640 + Math.cos(a) * r, y: 392 + Math.sin(a) * r * 0.72, vx: 0, vy: 0, life: 1, max: 1, color: i % 3 ? PALETTE.gold : PALETTE.ember, r: 3 + (i % 4) });
      }
    }
  } else if (name === 'map') {
    G.run = createRun(seed, 'tide');
    G.run.act = 2; G.run.floor = 7; G.run.hp = 63; G.run.gold = 214;
    for (const id of ['deep-lung', 'moon-clock', 'lucky-ember', 'potion-belt']) G.run.relics.push(id);
    G.run.stats = { floors: 22, drafted: 11, forged: 9, burned: 64, damage: 812, kills: 31, elites: 2, goldEarned: 640 };
    // Walk a gold path to floor 7.
    let node = G.run.map.floors[0][1] || G.run.map.floors[0][0];
    for (let f = 0; f <= 7; f++) {
      G.run.visited.push(node.id);
      G.run.nodeId = node.id;
      const next = node.edges.map((id) => G.run.map.nodes[id]);
      node = next[Math.min(1, next.length - 1)] || next[0];
      if (!node) break;
    }
    G.run.floor = 7;
    G.screen = 'map';
  } else if (name === 'draft') {
    G.run = createRun(seed, 'thorn');
    G.run.act = 1; G.run.floor = 5; G.run.hp = 58; G.run.gold = 132;
    for (const id of ['briar-charm', 'blood-moss']) G.run.relics.push(id);
    G.draft = [CARD_BY_ID['immolate'], CARD_BY_ID['leviathan'], CARD_BY_ID['world-tree']];
    G.draftTitle = 'ELITE FELLED — CHOOSE';
    G.draftSub = 'Three covenants offer their finest. One card joins your deck.';
    G.rewardLine = '+64 gold · RELIC: Briar Charm · Ash Potion';
    G.screen = 'draft';
  }
  G.time = 2.4;
}

// ---------- Main loop ----------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
  canvas.width = Math.floor(W * scale * dpr);
  canvas.height = Math.floor(H * scale * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!SHOT) G.time += dt;
  const time = G.time;
  hitboxes = [];

  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    G.shake = Math.max(0, G.shake - dt * 42);
  }

  if (G.screen === 'menu') drawMenu(ctx, G, register, time);
  else if (G.screen === 'covenant') drawCovenant(ctx, G, register, time);
  else if (G.screen === 'help') drawHelp(ctx, G, register, time);
  else if (G.screen === 'map') drawMap(ctx, G, register, time);
  else if (G.screen === 'combat') drawCombat(time);
  else if (G.screen === 'draft') drawDraft(ctx, G, register, time);
  else if (G.screen === 'shop') drawShop(ctx, G, register, time);
  else if (G.screen === 'rest') drawRest(ctx, G, register, time);
  else if (G.screen === 'upgrade') drawUpgradePicker(ctx, G, register, time);
  else if (G.screen === 'remove') drawRemovePicker(time);
  else if (G.screen === 'event') drawEvent(ctx, G, register, time);
  else if (G.screen === 'summary') drawSummary(ctx, G, register, time);

  if (G.browser) {
    if (G.browser.mapPeek && G.run) {
      const keepScreen = G.screen;
      drawMap(ctx, G, register, time);
      drawButton(ctx, W - 190, 664, 140, 48, 'CLOSE (Esc)', PALETTE.ember, register, 'browser:close', { hover: G.hover === 'browser:close', size: 15 });
      G.screen = keepScreen;
    } else {
      drawCardBrowser(ctx, G, register, time, G.browser.title, G.browser.cards);
    }
  }
  if (G.paused) drawPause(ctx, G, register);

  // Particles + floaters.
  for (const p of G.particles) {
    if (!SHOT) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt; }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = hexA(p.color, Math.max(0, p.life / p.max));
    ctx.fill();
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const f of G.floaters) {
    if (!SHOT) f.t += dt;
    bigNumber(ctx, f.str, f.x, f.y - f.t * 56, f.size, f.color);
  }
  G.floaters = G.floaters.filter((f) => f.t < 1.15);
  for (const [enemy, t] of G.enemyFlash) {
    if (t - dt <= 0) G.enemyFlash.delete(enemy); else G.enemyFlash.set(enemy, t - dt);
  }
  if (G.forgeBanner && !SHOT) {
    G.forgeBanner.t += dt;
    if (G.forgeBanner.t > 1.25) G.forgeBanner = null;
  }

  // Relic tooltip on hover.
  if (G.hover && G.hover.startsWith('relic:')) {
    const relic = RELIC_BY_ID[G.hover.slice(6)];
    if (relic) drawTooltip(ctx, relic.name, relic.text, G.mouse.x - 290, 112);
  }
  ctx.restore();
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
announce('ASHFALL COVENANT. Press Enter or click Begin the Descent.');
requestAnimationFrame(frame);
