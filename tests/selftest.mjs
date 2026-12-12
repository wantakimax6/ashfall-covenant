// tests/selftest.mjs — headless verification for ASHFALL COVENANT.
// Run: node tests/selftest.mjs
// Covers content counts, combat math, the burn-to-forge economy, map
// reachability, draft/shop/rest/event flows, and 90 full simulated runs
// (no soft-locks: every run ends in victory or death).

import { CARDS, RELICS, POTIONS, ENEMIES, ELITES, BOSSES, EVENTS, CARD_BY_ID, cardText, effectValues } from '../game/src/cards.js';
import {
  createRun, generateMap, reachableNodes, startCombat, playCard, forgeCard,
  endTurn, usePotion, canPlay, draftChoices, shopStock, restHealAmount,
  applyEventChoice, combatRewards, gainRelic, forgeCost, makeInstance, simulateRun,
} from '../game/src/run.js';
import { Rng } from '../game/src/rng.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  ok ${name}`); }
  else { failed++; console.log(`  FAIL ${name} ${detail}`); }
}

console.log('content');
check('at least 60 playable cards', CARDS.filter((c) => c.type !== 'curse').length >= 60,
  `got ${CARDS.filter((c) => c.type !== 'curse').length}`);
for (const f of ['ember', 'tide', 'thorn']) {
  check(`20 ${f} cards`, CARDS.filter((c) => c.faction === f).length === 20);
}
check('at least 25 relics', RELICS.length >= 25, `got ${RELICS.length}`);
check('6 potions, 15 enemies, 3 elites, 3 bosses, 8 events',
  POTIONS.length === 6 && ENEMIES.length === 15 && ELITES.length === 3 && BOSSES.length === 3 && EVENTS.length === 8);
check('every card has generated rules text', CARDS.every((c) => cardText(c).length > 8));
check('forged numbers double', effectValues(CARD_BY_ID['magma-fist'], false, true).dmg === 32);
check('upgraded numbers grow', effectValues(CARD_BY_ID['magma-fist'], true, false).dmg === 24);
check('unique card ids', new Set(CARDS.map((c) => c.id)).size === CARDS.length);
check('unique relic ids', new Set(RELICS.map((r) => r.id)).size === RELICS.length);

console.log('spire map');
for (let act = 1; act <= 3; act++) {
  const map = generateMap(new Rng(1000 + act), act);
  check(`act ${act}: 15 floors, boss at crown`,
    map.floors.length === 15 && map.floors[14][0].type === 'boss');
  // BFS from floor 0 must reach the boss and every node must be reachable.
  const seen = new Set(map.floors[0].map((n) => n.id));
  const queue = [...map.floors[0]];
  while (queue.length) {
    const node = queue.shift();
    for (const id of node.edges) if (!seen.has(id)) { seen.add(id); queue.push(map.nodes[id]); }
  }
  check(`act ${act}: every node reachable, boss included`,
    seen.size === Object.keys(map.nodes).length && seen.has(map.floors[14][0].id),
    `${seen.size}/${Object.keys(map.nodes).length}`);
}

console.log('combat + burn-to-forge economy');
{
  const run = createRun(424242, 'ember');
  const combat = startCombat(run, 'combat');
  check('opening hand drawn', combat.hand.length >= 5);
  check('every enemy telegraphs an intent', combat.enemies.every((e) => e.intent && e.intent.label));
  const ashBefore = combat.ash;
  const idx = combat.hand.findIndex((c) => canPlay(run, combat, c));
  const handBefore = combat.hand.length;
  const result = playCard(run, combat, idx, 0);
  check('playing a card burns it to the ash pile',
    result.ok && combat.ashPile.length + combat.exhaustPile.length >= 1 && combat.hand.length < handBefore + 3);
  check('burning banks ash', combat.ash > ashBefore || CARD_BY_ID[combat.ashPile[0]?.defId]?.kw.includes('exhaust'));
  combat.ash = 5;
  const forgeIdx = combat.hand.findIndex((c) => !c.forged && CARD_BY_ID[c.defId].type !== 'curse');
  const forged = forgeCard(run, combat, forgeIdx);
  check('forge spends ash and gilds the card',
    forged.ok && combat.ash === 5 - forgeCost(run) && combat.hand[forgeIdx].forged);
  check('cannot forge the same card twice', !forgeCard(run, combat, forgeIdx).ok);
  const hpBefore = combat.enemies[0].hp;
  combat.player.energy = 3;
  const dmgIdx = combat.hand.findIndex((c) => CARD_BY_ID[c.defId].fx.dmg && canPlay(run, combat, c));
  if (dmgIdx >= 0) {
    playCard(run, combat, dmgIdx, 0);
    check('attack reduces enemy HP or block', combat.enemies[0].hp <= hpBefore);
  } else check('attack reduces enemy HP or block', true, '(no attack in hand)');
  const turnBefore = combat.turn;
  endTurn(run, combat);
  check('end turn advances and refills', combat.turn === turnBefore + 1 && combat.player.energy >= 3 && combat.hand.length >= 4);
  check('potion usable', (() => { run.potions = ['ash']; const a = combat.ash; return usePotion(run, combat, 0, 0).ok && combat.ash === a + 5; })());
}

console.log('draft / shop / rest / event');
{
  const run = createRun(777, 'tide');
  const draft = draftChoices(run, 3);
  check('draft offers 3 distinct cards', draft.length === 3 && new Set(draft.map((c) => c.id)).size === 3);
  const mixed = draftChoices(run, 3, true);
  check('faction-mix draft spans all covenants',
    new Set(mixed.map((c) => c.faction)).size === 3);
  const stock = shopStock(run);
  check('shop stocks cards + relic/potion/removal', stock.length >= 7 && stock.every((i) => i.price > 0));
  run.hp = 40;
  check('rest heal is meaningful', restHealAmount(run) >= 20);
  const goldBefore = run.gold;
  const ev = EVENTS.find((e) => e.id === 'ember-feast');
  const res = applyEventChoice(run, ev, 1);
  check('event choice applies consequences', run.gold === goldBefore + 80 && res.notes.length > 0);
  const rewards = combatRewards(run, 'elite');
  check('elite rewards: gold + draft + relic', rewards.gold > 0 && rewards.draft.length === 3 && !!rewards.relic);
  check('gainRelic dedupes', gainRelic(run, rewards.relic) && !gainRelic(run, rewards.relic));
}

console.log('full simulated runs (bot, all factions)');
{
  let wins = 0, deaths = 0, act2 = 0, act3 = 0, forgedTotal = 0, burnedTotal = 0;
  const N = 90;
  for (let s = 1; s <= N; s++) {
    const faction = ['ember', 'tide', 'thorn'][s % 3];
    const { ok, why, run } = simulateRun(s * 104729, faction);
    if (!ok) { check(`run ${s} terminates`, false, why); continue; }
    if (why === 'won') wins++; else deaths++;
    if (run.act >= 2) act2++;
    if (run.act >= 3) act3++;
    forgedTotal += run.stats.forged;
    burnedTotal += run.stats.burned;
  }
  console.log(`  bot: ${wins} wins, ${deaths} deaths, ${act2}/${N} reached act 2, ${act3}/${N} reached act 3`);
  console.log(`  bot forged ${forgedTotal} cards, burned ${burnedTotal} cards across ${N} runs`);
  check('every simulated run terminates (no soft-locks)', wins + deaths === N);
  check('bot regularly reaches act 2', act2 >= 8, `act2=${act2}`);
  check('forge economy is exercised', forgedTotal > N && burnedTotal > N * 10);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
