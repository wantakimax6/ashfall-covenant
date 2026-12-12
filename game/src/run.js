// run.js — pure game logic for ASHFALL COVENANT: spire maps, combat,
// burn-to-forge economy, drafts, shops, rests and events. No DOM here,
// so tests/selftest.mjs can simulate whole runs headlessly.

import { Rng } from './rng.js';
import {
  CARDS, CARD_BY_ID, RELICS, RELIC_BY_ID, POTIONS, ENEMIES, ELITES, BOSSES,
  EVENTS, FACTIONS, starterDeck, effectValues, cardCost,
} from './cards.js';

let UID = 1;
export function makeInstance(defId, upgraded = false) {
  return { uid: UID++, defId, upgraded, forged: false };
}

export function relicFx(run, key) {
  let sum = 0;
  for (const id of run.relics) sum += RELIC_BY_ID[id]?.fx[key] || 0;
  return sum;
}
export function hasRelic(run, id) { return run.relics.includes(id); }
export function forgeCost(run) { return Math.max(1, 3 - relicFx(run, 'forgeDiscount')); }

export function createRun(seed, faction) {
  const rng = new Rng(seed);
  const run = {
    seed, faction, rng,
    act: 1, floor: 0,
    hp: 80, maxHp: 80, gold: 99,
    deck: starterDeck(faction).map((id) => makeInstance(id)),
    relics: [FACTIONS[faction].starterRelic],
    potions: ['fire'],
    map: null, nodeId: null, visited: [],
    stats: { floors: 0, drafted: 0, forged: 0, burned: 0, damage: 0, kills: 0, elites: 0, goldEarned: 0 },
    reviveUsed: false, over: false, won: false,
  };
  run.map = generateMap(rng, 1);
  return run;
}

// ---- The spire map: 15 floors, branching, boss at the crown ----
export function generateMap(rng, act) {
  const FLOORS = 15;
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const width = f === FLOORS - 1 ? 1 : rng.int(3, 5);
    const row = [];
    for (let c = 0; c < width; c++) {
      let type;
      if (f === 0) type = 'combat';
      else if (f === FLOORS - 1) type = 'boss';
      else if (f === FLOORS - 2) type = rng.chance(0.6) ? 'rest' : 'shop';
      else if (f === 7) type = rng.pick(['rest', 'shop', 'event', 'combat']);
      else type = rng.weighted([['combat', 52], ['elite', 13], ['event', 16], ['shop', 9], ['rest', 10]]);
      row.push({ id: `a${act}f${f}c${c}`, floor: f, col: c, type, edges: [] });
    }
    floors.push(row);
  }
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const target = Math.round((node.col / Math.max(1, cur.length - 1)) * (nxt.length - 1));
      const picks = new Set([Math.max(0, Math.min(nxt.length - 1, target))]);
      if (rng.chance(0.65)) picks.add(Math.max(0, Math.min(nxt.length - 1, target + rng.pick([-1, 1]))));
      node.edges = [...picks].map((i) => nxt[i].id);
    }
    // No orphan nodes: every node above must be reachable from below.
    for (const node of nxt) {
      if (!cur.some((n) => n.edges.includes(node.id))) {
        const below = cur[Math.min(cur.length - 1, Math.round((node.col / Math.max(1, nxt.length - 1)) * (cur.length - 1)))];
        below.edges.push(node.id);
      }
    }
  }
  return { act, floors, nodes: Object.fromEntries(floors.flat().map((n) => [n.id, n])) };
}

export function reachableNodes(run) {
  if (!run.nodeId) return run.map.floors[0];
  const cur = run.map.nodes[run.nodeId];
  return cur.edges.map((id) => run.map.nodes[id]);
}

// ---- Combat ----
function spawnEnemy(def, rng, actScale) {
  const hp = Math.round(def.hp * actScale * rng.next() * 0.12 + def.hp * actScale * 0.94);
  return {
    defId: def.id, name: def.name, kind: def.kind, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: def.armored || 0, strength: 0,
    poison: 0, vuln: 0, weak: 0, intent: null, phase: 1, enraged: false,
    atk: def.atk, buffs: !!def.buffs, poisoner: !!def.poisoner, multi: def.multi || 0,
  };
}

export function rollIntent(run, combat, enemy) {
  const rng = run.rng;
  const roll = rng.next();
  if (enemy.boss && enemy.hp < enemy.maxHp * 0.34 && roll < 0.3) {
    enemy.intent = { type: 'summon', label: 'SUMMON', value: 1 };
  } else if (enemy.buffs && roll < 0.28) {
    enemy.intent = { type: 'buff', label: 'BUFF', value: rng.int(2, 3) };
  } else if (roll < 0.14 && combat.enemies.filter((e) => e.hp > 0).length < 4 && !enemy.boss) {
    enemy.intent = { type: 'summon', label: 'SUMMON', value: 1 };
  } else if (roll < 0.26) {
    enemy.intent = { type: 'defend', label: 'DEFEND', value: rng.int(8, 14) };
  } else if (roll < 0.36) {
    enemy.intent = { type: 'debuff', label: enemy.poisoner ? 'POISON' : 'HEX', value: rng.int(1, 2) };
  } else {
    const hits = enemy.multi && rng.chance(0.5) ? enemy.multi : 1;
    const base = rng.int(enemy.atk[0], enemy.atk[1]);
    const per = hits > 1 ? Math.max(3, Math.round(base / hits) + 2) : base;
    enemy.intent = { type: 'attack', label: hits > 1 ? `ATK ${per}x${hits}` : `ATK ${per + enemy.strength}`, value: per, hits };
  }
  return enemy.intent;
}

export function startCombat(run, nodeType) {
  const rng = run.rng;
  const act = run.act;
  let defs;
  if (nodeType === 'boss') defs = [BOSSES[act - 1]];
  else if (nodeType === 'elite') defs = [ELITES[act - 1], ...rng.shuffle(ENEMIES.filter((e) => e.act === act)).slice(0, 1)];
  else {
    const pool = ENEMIES.filter((e) => e.act === act);
    const count = run.floor < 3 ? rng.weighted([[1, 45], [2, 55]]) : rng.weighted([[1, 25], [2, 50], [3, 25]]);
    defs = Array.from({ length: count }, () => rng.pick(pool));
  }
  const scale = 1 + (run.floor * 0.012);
  const combat = {
    nodeType, turn: 1, over: false, won: false,
    player: {
      block: relicFx(run, 'startBlock'), energy: 3, maxEnergy: 3,
      strength: relicFx(run, 'startStrength'), dex: 0,
      thorns: relicFx(run, 'startThorns'), regen: 0,
      poison: 0, vuln: 0, weak: 0, energyNext: 0, ashPerTurn: 0, drawPerTurn: 0,
    },
    ash: relicFx(run, 'startAsh'),
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c, forged: false }))),
    hand: [], discard: [], ashPile: [], exhaustPile: [],
    enemies: defs.map((d) => spawnEnemy(d, rng, scale)),
    log: [], forgedThisCombat: 0, venomUsed: false, powers: [],
  };
  if (nodeType === 'boss' && relicFx(run, 'bossVuln')) combat.enemies[0].vuln += relicFx(run, 'bossVuln');
  if (relicFx(run, 'startWeakAll')) for (const e of combat.enemies) e.weak += 1;
  combat.player.energy += relicFx(run, 'firstEnergy');
  for (const e of combat.enemies) rollIntent(run, combat, e);
  drawCards(run, combat, 5 + relicFx(run, 'firstDraw'));
  logLine(combat, nodeType === 'boss' ? `${combat.enemies[0].name} bars the crown.` :
    nodeType === 'elite' ? `Elite: ${combat.enemies[0].name}. It enrages below 50% HP.` :
    `${combat.enemies.map((e) => e.name).join(' + ')} block the stairs.`);
  return combat;
}

export function logLine(combat, line) {
  combat.log.push(line);
  if (combat.log.length > 30) combat.log.shift();
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      // Burned cards are not gone forever: when the deck runs dry the ash
      // reforms into cards again (the ash meter you banked stays banked).
      if (!combat.discard.length && !combat.ashPile.length) return;
      const reformed = combat.ashPile.length;
      combat.drawPile = run.rng.shuffle([...combat.discard, ...combat.ashPile.map((c) => ({ ...c, forged: false }))]);
      combat.discard = [];
      combat.ashPile = [];
      logLine(combat, reformed ? `The ash reforms: ${reformed} burned cards return to your deck.` : 'Discard reshuffled into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function damageEnemy(run, combat, enemy, raw, events) {
  if (enemy.hp <= 0) return 0;
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.round(dmg * 1.5) + relicFx(run, 'vulnBonus');
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  run.stats.damage += dmg;
  events.push({ type: 'hit', enemy, amount: dmg, blocked });
  if (enemy.elite && !enemy.enraged && enemy.hp > 0 && enemy.hp < enemy.maxHp * 0.5) {
    enemy.enraged = true;
    enemy.strength += 3;
    logLine(combat, `${enemy.name} enrages below 50% HP! +3 Strength.`);
    events.push({ type: 'enrage', enemy });
  }
  if (enemy.boss) {
    const phase = enemy.hp < enemy.maxHp * 0.34 ? 3 : enemy.hp < enemy.maxHp * 0.67 ? 2 : 1;
    if (phase > enemy.phase) {
      enemy.phase = phase;
      enemy.strength += 2;
      enemy.block += 15;
      logLine(combat, `${enemy.name} enters phase ${phase}!`);
      events.push({ type: 'phase', enemy, phase });
    }
  }
  if (enemy.hp <= 0) {
    run.stats.kills++;
    logLine(combat, `${enemy.name} crumbles to ash.`);
    events.push({ type: 'kill', enemy });
  }
  return dmg;
}

function damagePlayer(run, combat, raw, events, source) {
  let dmg = raw;
  if (combat.player.vuln > 0) dmg = Math.round(dmg * 1.5);
  const blocked = Math.min(combat.player.block, dmg);
  combat.player.block -= blocked;
  dmg -= blocked;
  run.hp -= dmg;
  events.push({ type: 'playerHit', amount: dmg, blocked, source });
  if (dmg > 0 && relicFx(run, 'spiteAsh')) { combat.ash += 1; logLine(combat, 'Spite Idol: pain becomes ash.'); }
  if (run.hp <= 0 && hasRelic(run, 'phoenix-feather') && !run.reviveUsed) {
    run.reviveUsed = true;
    run.hp = Math.max(1, Math.round(run.maxHp * 0.3));
    logLine(combat, 'Phoenix Feather! You rise from your own ash.');
    events.push({ type: 'revive' });
  }
  return dmg;
}

export function canPlay(run, combat, inst) {
  const def = CARD_BY_ID[inst.defId];
  return !combat.over && def.type !== 'curse' && cardCost(def, inst.upgraded) <= combat.player.energy;
}

export function playCard(run, combat, handIndex, targetIndex = 0) {
  const events = [];
  const inst = combat.hand[handIndex];
  if (!inst || !canPlay(run, combat, inst)) return { ok: false, events };
  const def = CARD_BY_ID[inst.defId];
  const fx = effectValues(def, inst.upgraded, inst.forged);
  combat.player.energy -= cardCost(def, inst.upgraded);
  combat.hand.splice(handIndex, 1);
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const target = combat.enemies[targetIndex]?.hp > 0 ? combat.enemies[targetIndex] : alive[0];

  if (fx.dmg || fx.dmgPerAsh || fx.dmgPerForge) {
    let per = (fx.dmg || 0) + combat.player.strength;
    if (fx.dmgPerAsh) per += fx.dmgPerAsh * combat.ash;
    if (fx.dmgPerForge) per += fx.dmgPerForge * combat.forgedThisCombat;
    const targets = fx.aoe ? alive : [target].filter(Boolean);
    for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(run, combat, t, per, events);
  }
  const statusTargets = fx.aoe ? alive : [target].filter(Boolean);
  if (fx.poison) for (const t of statusTargets) {
    let p = fx.poison;
    if (hasRelic(run, 'venom-sac') && !combat.venomUsed) { p *= 2; combat.venomUsed = true; logLine(combat, 'Venom Sac doubles the first poison!'); }
    t.poison += p; events.push({ type: 'poison', enemy: t, amount: p });
  }
  if (fx.poisonDouble && target) { target.poison *= 2; logLine(combat, `Catalyst! ${target.name}'s poison doubles to ${target.poison}.`); }
  if (fx.vuln) for (const t of statusTargets) t.vuln += fx.vuln;
  if (fx.weak) for (const t of statusTargets) t.weak += fx.weak;
  if (fx.block) combat.player.block += fx.block + combat.player.dex;
  if (fx.draw) drawCards(run, combat, fx.draw);
  if (fx.energy) combat.player.energy += fx.energy;
  if (fx.energyNext) combat.player.energyNext += fx.energyNext;
  if (fx.strength) combat.player.strength += fx.strength;
  if (fx.dex) combat.player.dex += fx.dex;
  if (fx.thorns) combat.player.thorns += fx.thorns;
  if (fx.regen) combat.player.regen += fx.regen;
  if (fx.ashPerTurn) combat.player.ashPerTurn += fx.ashPerTurn;
  if (fx.drawPerTurn) combat.player.drawPerTurn += fx.drawPerTurn;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.ash) combat.ash += fx.ash;
  if (fx.selfDmg) damagePlayer(run, combat, fx.selfDmg, events, def.name);
  if (def.type === 'power') combat.powers.push(def.name);

  // THE HOOK: played cards BURN. They do not discard — they become ash.
  if (def.kw.includes('exhaust')) combat.exhaustPile.push(inst);
  else {
    combat.ashPile.push(inst);
    combat.ash += 1;
    run.stats.burned++;
  }
  logLine(combat, inst.forged ? `FORGED ${def.name} burns bright!` : `${def.name} burns to ash. (+1 Ash)`);
  events.push({ type: 'play', inst, def });
  checkCombatEnd(run, combat);
  return { ok: true, events };
}

export function forgeCard(run, combat, handIndex) {
  const inst = combat.hand[handIndex];
  const cost = forgeCost(run);
  if (!inst || inst.forged || combat.ash < cost) return { ok: false };
  const def = CARD_BY_ID[inst.defId];
  if (def.type === 'curse') return { ok: false };
  combat.ash -= cost;
  inst.forged = true;
  combat.forgedThisCombat++;
  run.stats.forged++;
  if (relicFx(run, 'forgeDraw')) drawCards(run, combat, relicFx(run, 'forgeDraw'));
  if (relicFx(run, 'forgeAsh')) combat.ash += 1;
  logLine(combat, `Forged ${def.name}+ from ${cost} ash! Numbers doubled.`);
  return { ok: true, inst, cost };
}

export function usePotion(run, combat, potionIndex, targetIndex = 0) {
  const id = run.potions[potionIndex];
  if (!id || combat.over) return { ok: false, events: [] };
  const potion = POTIONS.find((p) => p.id === id);
  const events = [];
  const target = combat.enemies[targetIndex]?.hp > 0 ? combat.enemies[targetIndex] : combat.enemies.find((e) => e.hp > 0);
  if (potion.fx.dmg && target) damageEnemy(run, combat, target, potion.fx.dmg, events);
  if (potion.fx.poison && target) target.poison += potion.fx.poison;
  if (potion.fx.block) combat.player.block += potion.fx.block;
  if (potion.fx.energy) combat.player.energy += potion.fx.energy;
  if (potion.fx.heal) run.hp = Math.min(run.maxHp, run.hp + potion.fx.heal);
  if (potion.fx.ash) combat.ash += potion.fx.ash;
  run.potions.splice(potionIndex, 1);
  logLine(combat, `${potion.name} used.`);
  checkCombatEnd(run, combat);
  return { ok: true, events };
}

export function checkCombatEnd(run, combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true; combat.won = true;
    logLine(combat, 'The stairs are clear.');
  } else if (run.hp <= 0) {
    combat.over = true; combat.won = false;
    run.over = true;
    logLine(combat, 'The ash takes another name.');
  }
  return combat.over;
}

export function endTurn(run, combat) {
  const events = [];
  if (combat.over) return events;
  // Hand: retain stays, ethereal and curses burn, the rest discards.
  const kept = [];
  for (const inst of combat.hand) {
    const def = CARD_BY_ID[inst.defId];
    if (def.kw.includes('retain') && def.type !== 'curse') kept.push(inst);
    else if (def.kw.includes('ethereal') || def.type === 'curse') {
      combat.ashPile.push(inst); combat.ash += 1; run.stats.burned++;
      if (def.type === 'curse' && relicFx(run, 'curseAsh')) combat.ash += 1;
    } else combat.discard.push({ ...inst, forged: false });
  }
  combat.hand = kept;
  if (combat.player.poison > 0) {
    damagePlayer(run, combat, combat.player.poison, events, 'Poison');
    combat.player.poison = Math.max(0, combat.player.poison - 1);
    logLine(combat, 'Poison ticks through your veins.');
  }
  if (checkCombatEnd(run, combat)) return events;

  // Enemy turn: poison first, then the telegraphed intent.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      const tick = enemy.poison;
      enemy.hp -= tick; run.stats.damage += tick;
      enemy.poison = Math.max(0, enemy.poison - 1);
      logLine(combat, `Thorn poison ticks for ${tick} on ${enemy.name}.`);
      events.push({ type: 'poisonTick', enemy, amount: tick });
      if (enemy.hp <= 0) { run.stats.kills++; logLine(combat, `${enemy.name} withers away.`); continue; }
    }
    const intent = enemy.intent;
    if (intent.type === 'attack') {
      for (let h = 0; h < (intent.hits || 1); h++) {
        let dmg = intent.value + enemy.strength;
        if (enemy.weak > 0) dmg = Math.round(dmg * 0.75);
        const dealt = damagePlayer(run, combat, dmg, events, enemy.name);
        if (combat.player.thorns > 0 && enemy.hp > 0) {
          enemy.hp -= combat.player.thorns;
          if (relicFx(run, 'thornPoison')) enemy.poison += 1;
          events.push({ type: 'thorns', enemy, amount: combat.player.thorns });
          if (enemy.hp <= 0) { run.stats.kills++; logLine(combat, `${enemy.name} dies on your thorns.`); }
        }
        logLine(combat, `${enemy.name} hits for ${dealt}.`);
        if (run.hp <= 0) break;
      }
    } else if (intent.type === 'buff') {
      enemy.strength += intent.value; enemy.block += 6;
      logLine(combat, `${enemy.name} stokes itself: +${intent.value} Strength.`);
    } else if (intent.type === 'defend') {
      enemy.block += intent.value;
      logLine(combat, `${enemy.name} raises ${intent.value} Block.`);
    } else if (intent.type === 'debuff') {
      if (enemy.poisoner) { combat.player.poison += intent.value + 1; logLine(combat, `${enemy.name} spores you: +${intent.value + 1} Poison.`); }
      else { combat.player.weak += intent.value; combat.player.vuln += 1; logLine(combat, `${enemy.name} hexes you: Weak + Vulnerable.`); }
    } else if (intent.type === 'summon') {
      const pool = ENEMIES.filter((e) => e.act === run.act);
      const baby = spawnEnemy(run.rng.pick(pool), run.rng, 0.7);
      baby.intent = { type: 'defend', label: 'DEFEND', value: 6 };
      combat.enemies.push(baby);
      logLine(combat, `${enemy.name} summons ${baby.name}!`);
      events.push({ type: 'summon', enemy: baby });
    }
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    if (checkCombatEnd(run, combat)) return events;
  }
  if (checkCombatEnd(run, combat)) return events;

  // New player turn.
  combat.turn++;
  combat.player.block = Math.max(relicFx(run, 'blockFloor'), 0);
  combat.player.energy = combat.player.maxEnergy + combat.player.energyNext;
  combat.player.energyNext = 0;
  if (relicFx(run, 'clockEnergy') && combat.turn % 3 === 0) combat.player.energy += 1;
  if (combat.player.regen) run.hp = Math.min(run.maxHp, run.hp + combat.player.regen);
  if (combat.player.ashPerTurn) combat.ash += combat.player.ashPerTurn;
  if (combat.player.vuln > 0) combat.player.vuln--;
  if (combat.player.weak > 0) combat.player.weak--;
  for (const e of combat.enemies) if (e.hp > 0) rollIntent(run, combat, e);
  drawCards(run, combat, 5 + combat.player.drawPerTurn);
  logLine(combat, `— Turn ${combat.turn} —`);
  return events;
}

// ---- Rewards, draft, shop, rest, events ----
export function draftPool(run) {
  const own = CARDS.filter((c) => c.faction === run.faction && c.rarity !== 'basic');
  const shared = CARDS.filter((c) => c.faction === 'shared' && c.rarity !== 'basic');
  const others = CARDS.filter((c) => c.faction !== run.faction && c.faction !== 'shared' && c.faction !== 'curse');
  return { own, shared, others };
}

export function draftChoices(run, count = 3, forceFactionMix = false) {
  const rng = run.rng;
  const { own, shared, others } = draftPool(run);
  const size = count + relicFx(run, 'draftSize');
  const picks = [];
  const seen = new Set();
  let guard = 0;
  while (picks.length < size && guard++ < 200) {
    let def;
    if (forceFactionMix && picks.length < 3) {
      const factions = ['ember', 'tide', 'thorn'];
      def = rng.pick(CARDS.filter((c) => c.faction === factions[picks.length] && c.rarity !== 'basic'));
    } else {
      const rarity = rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
      const pool = [...own, ...own, ...shared, ...(rng.chance(0.18) ? others : [])].filter((c) => c.rarity === rarity);
      def = rng.pick(pool.length ? pool : own);
    }
    if (seen.has(def.id)) continue;
    seen.add(def.id);
    picks.push(def);
  }
  return picks;
}

export function combatRewards(run, nodeType) {
  const rng = run.rng;
  const base = nodeType === 'boss' ? 120 : nodeType === 'elite' ? rng.int(45, 70) : rng.int(18, 34);
  const gold = Math.round(base * (1 + relicFx(run, 'goldBonus')));
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (relicFx(run, 'healAfter')) run.hp = Math.min(run.maxHp, run.hp + relicFx(run, 'healAfter'));
  if (nodeType === 'elite') run.stats.elites++;
  return { gold, draft: draftChoices(run, 3), relic: nodeType === 'elite' || nodeType === 'boss' ? randomRelic(run) : null,
    potion: rng.chance(0.35) && run.potions.length < 3 + relicFx(run, 'potionSlot') ? rng.pick(POTIONS).id : null };
}

export function randomRelic(run) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function gainRelic(run, relic) {
  if (!relic || run.relics.includes(relic.id)) return false;
  run.relics.push(relic.id);
  if (relic.fx.maxHp) { run.maxHp += relic.fx.maxHp; run.hp += relic.fx.maxHp; }
  return true;
}

export function shopStock(run) {
  const rng = run.rng;
  const discount = 1 - relicFx(run, 'shopDiscount');
  const cards = draftChoices(run, 5).map((def) => ({
    kind: 'card', def,
    price: Math.round((def.rarity === 'rare' ? 150 : def.rarity === 'uncommon' ? 85 : 50) * discount),
  }));
  const relic = randomRelic(run);
  const items = [...cards];
  if (relic) items.push({ kind: 'relic', relic, price: Math.round(160 * discount) });
  items.push({ kind: 'potion', potion: rng.pick(POTIONS), price: Math.round(45 * discount) });
  items.push({ kind: 'remove', price: Math.round(75 * discount) });
  return items;
}

export function restHealAmount(run) {
  return Math.round(run.maxHp * 0.3) + relicFx(run, 'restHeal');
}

export function applyEventChoice(run, event, choiceIndex) {
  const fx = event.choices[choiceIndex].fx;
  const notes = [];
  if (fx.hp) { run.hp += fx.hp; notes.push(`${fx.hp > 0 ? '+' : ''}${fx.hp} HP`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`Healed ${fx.heal}`); }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; notes.push(`+${fx.maxHp} Max HP`); }
  if (fx.gold) { run.gold = Math.max(0, run.gold + fx.gold); notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.curse) { run.deck.push(makeInstance(run.rng.pick(['curse-ash', 'curse-debt', 'curse-hollow']))); notes.push('A curse joins your deck'); }
  if (fx.relic) { const r = randomRelic(run); if (r && gainRelic(run, r)) notes.push(`Relic: ${r.name}`); }
  if (fx.upgradeRandom) {
    for (let i = 0; i < fx.upgradeRandom; i++) {
      const pool = run.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.defId].type !== 'curse');
      if (pool.length) { const c = run.rng.pick(pool); c.upgraded = true; notes.push(`Upgraded ${CARD_BY_ID[c.defId].name}+`); }
    }
  }
  if (fx.removeRandom && run.deck.length > 5) {
    const i = run.rng.int(0, run.deck.length - 1);
    notes.push(`Removed ${CARD_BY_ID[run.deck[i].defId].name}`);
    run.deck.splice(i, 1);
  }
  if (fx.rareCard) {
    const pool = CARDS.filter((c) => c.rarity === 'rare' && (c.faction === run.faction || c.faction === 'shared'));
    const def = run.rng.pick(pool);
    run.deck.push(makeInstance(def.id)); run.stats.drafted++;
    notes.push(`Gained ${def.name}`);
  }
  if (fx.otherCards) {
    const pool = CARDS.filter((c) => c.faction !== run.faction && c.faction !== 'shared' && c.faction !== 'curse' && c.rarity !== 'basic');
    for (let i = 0; i < fx.otherCards; i++) {
      const def = run.rng.pick(pool);
      run.deck.push(makeInstance(def.id)); run.stats.drafted++;
      notes.push(`Gained ${def.name}`);
    }
  }
  if (run.hp <= 0) { run.hp = 1; notes.push('The spire spares you at 1 HP'); }
  return { notes, eliteFight: !!fx.eliteFight };
}

export function advanceAct(run) {
  if (run.act >= 3) { run.won = true; run.over = true; return false; }
  run.act++;
  run.floor = 0;
  run.nodeId = null;
  run.visited = [];
  run.map = generateMap(run.rng, run.act);
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.25));
  return true;
}

// ---- Headless bot: proves a full run can always progress (no soft-locks) ----
export function simulateRun(seed, faction) {
  const run = createRun(seed, faction);
  let steps = 0;
  while (!run.over && steps++ < 4000) {
    const options = reachableNodes(run);
    if (!options.length) return { ok: false, why: 'no reachable node', run };
    // Prefer rest when hurt, elites when healthy, else first option.
    let node = options[0];
    if (run.hp < run.maxHp * 0.45) node = options.find((n) => n.type === 'rest') || node;
    else if (run.hp > run.maxHp * 0.75) node = options.find((n) => n.type === 'elite') || node;
    run.nodeId = node.id;
    run.visited.push(node.id);
    run.floor = node.floor;
    run.stats.floors++;

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, node.type);
      let guard = 0;
      while (!combat.over && guard++ < 300) {
        // Forge the priciest playable card when ash allows.
        const forgeIdx = combat.hand.findIndex((c) => !c.forged && CARD_BY_ID[c.defId].type !== 'curse' && cardCost(CARD_BY_ID[c.defId], c.upgraded) >= 1);
        if (forgeIdx >= 0 && combat.ash >= forgeCost(run) + 1) forgeCard(run, combat, forgeIdx);
        if (run.hp < 25 && run.potions.length) usePotion(run, combat, 0, 0);
        let played = true;
        while (played && !combat.over) {
          played = false;
          const incoming = combat.enemies.filter((e) => e.hp > 0 && e.intent.type === 'attack')
            .reduce((sum, e) => sum + e.intent.value * (e.intent.hits || 1), 0);
          const score = (c) => {
            const fx = CARD_BY_ID[c.defId].fx;
            let v = (fx.dmg || 0) * (fx.hits || 1) + (fx.poison || 0) * 1.6 + (fx.draw || 0) * 4 + (fx.strength || 0) * 5;
            if (incoming > combat.player.block + 4) v += (fx.block || 0) * 1.8;
            else v += (fx.block || 0) * 0.4;
            return v;
          };
          const order = combat.hand.map((c, i) => [c, i]).sort((a, b) => score(b[0]) - score(a[0]));
          for (const [, i] of order) {
            if (canPlay(run, combat, combat.hand[i])) {
              let target = 0, best = Infinity;
              combat.enemies.forEach((e, ei) => { if (e.hp > 0 && e.hp < best) { best = e.hp; target = ei; } });
              playCard(run, combat, i, target);
              played = true;
              break;
            }
          }
        }
        if (!combat.over) endTurn(run, combat);
      }
      if (guard >= 300) return { ok: false, why: 'combat did not end', run };
      if (!combat.won) break;
      const rewards = combatRewards(run, node.type);
      if (rewards.draft.length) { const best = rewards.draft.slice().sort((a,b)=>((b.fx.dmg||0)+(b.rarity==='rare'?20:b.rarity==='uncommon'?10:0))-((a.fx.dmg||0)+(a.rarity==='rare'?20:a.rarity==='uncommon'?10:0)))[0]; run.deck.push(makeInstance(best.id)); run.stats.drafted++; }
      if (rewards.relic) gainRelic(run, rewards.relic);
      if (rewards.potion) run.potions.push(rewards.potion);
      if (node.type === 'boss' && !advanceAct(run)) break;
    } else if (node.type === 'rest') {
      if (run.hp < run.maxHp * 0.7) run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
      else {
        const pool = run.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.defId].type !== 'curse');
        if (pool.length) run.rng.pick(pool).upgraded = true;
      }
    } else if (node.type === 'shop') {
      const stock = shopStock(run);
      const affordable = stock.filter((i) => i.kind === 'card' && i.price <= run.gold);
      if (affordable.length) { run.gold -= affordable[0].price; run.deck.push(makeInstance(affordable[0].def.id)); run.stats.drafted++; }
    } else if (node.type === 'event') {
      const event = run.rng.pick(EVENTS);
      const result = applyEventChoice(run, event, 0);
      if (result.eliteFight) {
        const combat = startCombat(run, 'elite');
        let guard = 0;
        while (!combat.over && guard++ < 300) {
          let played = true;
          while (played && !combat.over) {
            played = false;
            for (let i = 0; i < combat.hand.length; i++) {
              if (canPlay(run, combat, combat.hand[i])) { playCard(run, combat, i, 0); played = true; break; }
            }
          }
          if (!combat.over) endTurn(run, combat);
        }
        if (!combat.won) break;
        const r = randomRelic(run); if (r) gainRelic(run, r);
      }
    }
  }
  return { ok: steps < 4000, why: run.won ? 'won' : run.over ? 'died' : 'step cap', run };
}
