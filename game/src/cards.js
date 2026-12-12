// cards.js — every card, relic, potion, enemy and event in ASHFALL COVENANT.
// 66 playable cards (20 per covenant faction + 6 shared), 3 curses,
// 28 relics, 6 potions, 18 enemy kinds across 3 acts, 8 events.
// Card text is generated from the effect numbers, so a card can never
// promise damage it does not deal — upgraded and FORGED text included.

function card(id, name, faction, cost, type, rarity, fx, kw = []) {
  return { id, name, faction, cost, type, rarity, fx, kw };
}

export const CARDS = [
  // ---- Shared basics (every covenant starts here) ----
  card('strike', 'Cinder Strike', 'shared', 1, 'attack', 'basic', { dmg: 6 }),
  card('guard', 'Basalt Guard', 'shared', 1, 'skill', 'basic', { block: 6 }),
  card('jab', 'Ash Jab', 'shared', 0, 'attack', 'common', { dmg: 4 }),
  card('brace', 'Brace', 'shared', 0, 'skill', 'common', { block: 4 }, ['retain']),
  card('kindle', 'Kindle', 'shared', 0, 'skill', 'common', { ash: 2 }, ['exhaust']),
  card('heavy', 'Falling Slab', 'shared', 2, 'attack', 'common', { dmg: 14 }),

  // ---- EMBER: damage, burn, strength ----
  card('ember-lash', 'Ember Lash', 'ember', 1, 'attack', 'common', { dmg: 8 }),
  card('twin-coals', 'Twin Coals', 'ember', 1, 'attack', 'common', { dmg: 4, hits: 2 }),
  card('sear', 'Sear', 'ember', 1, 'attack', 'common', { dmg: 5, vuln: 1 }),
  card('coal-shield', 'Coal Shield', 'ember', 1, 'skill', 'common', { block: 7, ash: 1 }),
  card('flare-up', 'Flare Up', 'ember', 0, 'skill', 'common', { energy: 1, ash: 1 }, ['exhaust']),
  card('magma-fist', 'Magma Fist', 'ember', 2, 'attack', 'common', { dmg: 16 }),
  card('spark-rain', 'Spark Rain', 'ember', 1, 'attack', 'common', { dmg: 5, aoe: true }),
  card('stoke', 'Stoke the Furnace', 'ember', 1, 'power', 'uncommon', { strength: 2 }),
  card('wildfire', 'Wildfire', 'ember', 2, 'attack', 'uncommon', { dmg: 9, aoe: true, vuln: 1 }),
  card('pyre-oath', 'Pyre Oath', 'ember', 1, 'skill', 'uncommon', { strength: 3, selfDmg: 3 }, ['exhaust']),
  card('cinder-storm', 'Cinder Storm', 'ember', 2, 'attack', 'uncommon', { dmg: 3, hits: 4 }),
  card('slag-armor', 'Slag Armor', 'ember', 2, 'skill', 'uncommon', { block: 14, thorns: 3 }),
  card('detonate', 'Detonate Ash', 'ember', 1, 'attack', 'uncommon', { dmgPerAsh: 3 }, ['exhaust']),
  card('forge-heart', 'Forge Heart', 'ember', 2, 'power', 'rare', { ashPerTurn: 1, strength: 1 }),
  card('meteor', 'Caldera Meteor', 'ember', 3, 'attack', 'rare', { dmg: 30, aoe: true }, ['exhaust']),
  card('immolate', 'Immolate', 'ember', 2, 'attack', 'rare', { dmg: 22, selfDmg: 4 }),
  card('phoenix', 'Phoenix Covenant', 'ember', 3, 'power', 'rare', { regen: 4, strength: 2 }),
  card('blast-furnace', 'Blast Furnace', 'ember', 2, 'attack', 'uncommon', { dmg: 12, ash: 3 }),
  card('ember-dance', 'Ember Dance', 'ember', 1, 'skill', 'uncommon', { draw: 2, ash: 1 }),
  card('ashen-blade', 'Ashen Blade', 'ember', 1, 'attack', 'rare', { dmg: 7, dmgPerForge: 2 }),

  // ---- TIDE: draw, control, energy ----
  card('tide-slap', 'Tide Slap', 'tide', 1, 'attack', 'common', { dmg: 6, weak: 1 }),
  card('undertow', 'Undertow', 'tide', 1, 'skill', 'common', { block: 5, draw: 1 }),
  card('quick-current', 'Quick Current', 'tide', 0, 'skill', 'common', { draw: 2 }, ['exhaust']),
  card('foam-wall', 'Foam Wall', 'tide', 1, 'skill', 'common', { block: 9 }),
  card('riptide', 'Riptide', 'tide', 2, 'attack', 'common', { dmg: 11, draw: 1 }),
  card('mist-step', 'Mist Step', 'tide', 1, 'skill', 'common', { block: 6, energyNext: 1 }),
  card('drown', 'Drown the Spark', 'tide', 1, 'attack', 'uncommon', { dmg: 7, weak: 2 }),
  card('deep-breath', 'Deep Breath', 'tide', 1, 'skill', 'uncommon', { energy: 2 }, ['exhaust']),
  card('tidal-wave', 'Tidal Wave', 'tide', 2, 'attack', 'uncommon', { dmg: 10, aoe: true, weak: 1 }),
  card('moon-pool', 'Moon Pool', 'tide', 1, 'power', 'uncommon', { drawPerTurn: 1 }),
  card('glass-sea', 'Glass Sea', 'tide', 2, 'skill', 'uncommon', { block: 12, draw: 2 }),
  card('whirlpool', 'Whirlpool', 'tide', 2, 'attack', 'uncommon', { dmg: 5, hits: 3 }),
  card('second-tide', 'Second Tide', 'tide', 0, 'skill', 'uncommon', { draw: 1, ash: 2 }, ['retain']),
  card('pressure', 'Crushing Pressure', 'tide', 2, 'attack', 'rare', { dmg: 18, vuln: 2 }),
  card('leviathan', 'Leviathan Call', 'tide', 3, 'attack', 'rare', { dmg: 24, draw: 3 }, ['exhaust']),
  card('still-water', 'Still Water', 'tide', 1, 'power', 'rare', { dex: 2, drawPerTurn: 0 }),
  card('floodgate', 'Floodgate', 'tide', 2, 'skill', 'rare', { block: 10, energy: 2, draw: 1 }),
  card('siren-song', 'Siren Song', 'tide', 1, 'skill', 'uncommon', { weak: 2, vuln: 1, aoe: true }),
  card('cold-snap', 'Cold Snap', 'tide', 1, 'attack', 'common', { dmg: 9 }, ['ethereal']),
  card('returning-wave', 'Returning Wave', 'tide', 1, 'attack', 'rare', { dmg: 8, draw: 2 }, ['retain']),

  // ---- THORN: poison, armor, patience ----
  card('thorn-prick', 'Thorn Prick', 'thorn', 1, 'attack', 'common', { dmg: 4, poison: 3 }),
  card('briar-wall', 'Briar Wall', 'thorn', 1, 'skill', 'common', { block: 8, thorns: 2 }),
  card('venom-dart', 'Venom Dart', 'thorn', 0, 'attack', 'common', { poison: 4 }, ['exhaust']),
  card('root-guard', 'Root Guard', 'thorn', 1, 'skill', 'common', { block: 7, heal: 2 }),
  card('seed-bomb', 'Seed Bomb', 'thorn', 1, 'attack', 'common', { dmg: 6, aoe: true, poison: 1 }),
  card('overgrow', 'Overgrow', 'thorn', 2, 'skill', 'common', { block: 15 }),
  card('nightshade', 'Nightshade', 'thorn', 1, 'skill', 'uncommon', { poison: 6, weak: 1 }),
  card('thorn-crown', 'Thorn Crown', 'thorn', 1, 'power', 'uncommon', { thorns: 4 }),
  card('strangle-vine', 'Strangle Vine', 'thorn', 2, 'attack', 'uncommon', { dmg: 10, poison: 4 }),
  card('sap', 'Healing Sap', 'thorn', 1, 'skill', 'uncommon', { heal: 7 }, ['exhaust']),
  card('bramble-maw', 'Bramble Maw', 'thorn', 2, 'attack', 'uncommon', { dmg: 7, hits: 2, poison: 2 }),
  card('photosyn', 'Ash Photosynthesis', 'thorn', 1, 'power', 'uncommon', { regen: 2, ashPerTurn: 0 }),
  card('catalyst', 'Catalyst Bloom', 'thorn', 1, 'skill', 'rare', { poisonDouble: true }, ['exhaust']),
  card('ancient-oak', 'Ancient Oak', 'thorn', 3, 'skill', 'rare', { block: 26, thorns: 5 }),
  card('plague-garden', 'Plague Garden', 'thorn', 2, 'skill', 'rare', { poison: 5, aoe: true }),
  card('thorn-lance', 'Thorn Lance', 'thorn', 2, 'attack', 'uncommon', { dmg: 15, poison: 2 }),
  card('bark-skin', 'Bark Skin', 'thorn', 1, 'power', 'rare', { dex: 1, regen: 1, thorns: 2 }),
  card('spore-cloud', 'Spore Cloud', 'thorn', 1, 'skill', 'common', { weak: 1, poison: 2, aoe: true }),
  card('harvest', 'Harvest the Fallen', 'thorn', 1, 'skill', 'uncommon', { draw: 2, heal: 3 }, ['exhaust']),
  card('world-tree', 'World-Tree Wrath', 'thorn', 3, 'attack', 'rare', { dmg: 20, poison: 8 }, ['exhaust']),

  // ---- Curses (unplayable, clog the hand, burn for ash) ----
  card('curse-ash', 'Ashen Regret', 'curse', 99, 'curse', 'curse', {}, ['ethereal']),
  card('curse-debt', 'Covenant Debt', 'curse', 99, 'curse', 'curse', {}, []),
  card('curse-hollow', 'Hollow Name', 'curse', 99, 'curse', 'curse', {}, ['retain']),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const FACTIONS = {
  ember: { name: 'EMBER', title: 'Covenant of the Furnace', blurb: 'Burn bright. Strength, wildfire and ash in abundance.', starterRelic: 'ember-heart' },
  tide: { name: 'TIDE', title: 'Covenant of the Deep', blurb: 'Draw deep. Control the turn, then drown the spire.', starterRelic: 'tide-pearl' },
  thorn: { name: 'THORN', title: 'Covenant of the Briar', blurb: 'Wait, and win. Poison, armor and patient thorns.', starterRelic: 'thorn-seed' },
};

export function starterDeck(faction) {
  const base = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle'];
  const extra = {
    ember: ['ember-lash', 'twin-coals', 'coal-shield'],
    tide: ['tide-slap', 'undertow', 'quick-current'],
    thorn: ['thorn-prick', 'briar-wall', 'venom-dart'],
  }[faction] || [];
  return base.concat(extra);
}

// Effect numbers for a concrete card instance: base, upgraded (+) or FORGED.
export function effectValues(def, upgraded = false, forged = false) {
  const fx = { ...def.fx };
  const scale = (forged ? 2 : 1) * (upgraded ? 1.5 : 1);
  for (const key of ['dmg', 'block', 'poison', 'heal', 'ash', 'thorns', 'regen', 'dmgPerAsh', 'dmgPerForge']) {
    if (fx[key]) fx[key] = Math.round(fx[key] * scale);
  }
  if (upgraded && fx.draw) fx.draw += 0; // draw stays; numbers grow instead
  if (forged && def.type !== 'curse') fx.ash = (fx.ash || 0) + 1;
  return fx;
}

export function cardCost(def, upgraded = false) {
  if (def.type === 'curse') return 99;
  return upgraded && def.cost >= 2 ? def.cost - 1 : def.cost;
}

export function cardText(def, upgraded = false, forged = false) {
  if (def.type === 'curse') return 'Unplayable. Burns to ash at end of turn.';
  const fx = effectValues(def, upgraded, forged);
  const parts = [];
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits ? ' x' + fx.hits : ''} damage${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.dmgPerAsh) parts.push(`Deal ${fx.dmgPerAsh} damage per ash in your ash pile.`);
  if (fx.dmgPerForge) parts.push(`Deal ${fx.dmgPerForge} extra per card forged this combat.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison${fx.aoe && !fx.dmg ? ' to ALL enemies' : ''}.`);
  if (fx.poisonDouble) parts.push('Double an enemy\'s Poison.');
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable${fx.aoe && !fx.dmg ? ' to ALL' : ''}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak${fx.aoe && !fx.dmg ? ' to ALL' : ''}.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.energyNext) parts.push(`Gain ${fx.energyNext} Energy next turn.`);
  if (fx.strength) parts.push(`Gain ${fx.strength} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.thorns) parts.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.regen) parts.push(`Regenerate ${fx.regen} HP each turn.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.ash) parts.push(`Gain ${fx.ash} Ash.`);
  if (fx.ashPerTurn) parts.push(`Gain ${fx.ashPerTurn} Ash each turn.`);
  if (fx.drawPerTurn) parts.push(`Draw ${fx.drawPerTurn} extra card each turn.`);
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  for (const kw of def.kw) {
    if (kw === 'exhaust') parts.push('Exhaust.');
    if (kw === 'retain') parts.push('Retain.');
    if (kw === 'ethereal') parts.push('Ethereal.');
  }
  parts.push('Burns to Ash.');
  return parts.join(' ');
}

export const RELICS = [
  { id: 'ember-heart', name: 'Ember Heart', faction: 'ember', text: 'Start each combat with 2 Ash.', fx: { startAsh: 2 } },
  { id: 'tide-pearl', name: 'Tide Pearl', faction: 'tide', text: 'Draw 1 extra card on turn 1.', fx: { firstDraw: 1 } },
  { id: 'thorn-seed', name: 'Thorn Seed', faction: 'thorn', text: 'Start each combat with 3 Thorns.', fx: { startThorns: 3 } },
  { id: 'ash-sifter', name: 'Ash Sifter', faction: 'shared', text: 'Forging costs 2 Ash instead of 3.', fx: { forgeDiscount: 1 } },
  { id: 'golden-anvil', name: 'Golden Anvil', faction: 'shared', text: 'Forged cards also draw 1 card.', fx: { forgeDraw: 1 } },
  { id: 'basalt-plate', name: 'Basalt Plate', faction: 'shared', text: 'Start each combat with 8 Block.', fx: { startBlock: 8 } },
  { id: 'war-banner', name: 'War Banner', faction: 'ember', text: 'Start each combat with 1 Strength.', fx: { startStrength: 1 } },
  { id: 'deep-lung', name: 'Deep Lung', faction: 'tide', text: '+1 Energy on turn 1.', fx: { firstEnergy: 1 } },
  { id: 'blood-moss', name: 'Blood Moss', faction: 'thorn', text: 'Heal 4 HP after each combat.', fx: { healAfter: 4 } },
  { id: 'coin-purse', name: 'Coin Purse', faction: 'shared', text: '+25% gold from combats.', fx: { goldBonus: 0.25 } },
  { id: 'merchant-seal', name: 'Merchant Seal', faction: 'shared', text: 'Shop prices are 20% lower.', fx: { shopDiscount: 0.2 } },
  { id: 'phoenix-feather', name: 'Phoenix Feather', faction: 'ember', text: 'Once per run, revive at 30% HP.', fx: { revive: 0.3 } },
  { id: 'moon-clock', name: 'Moon Clock', faction: 'tide', text: 'Every 3rd turn, gain 1 Energy.', fx: { clockEnergy: 1 } },
  { id: 'iron-bark', name: 'Iron Bark', faction: 'thorn', text: '+12 Max HP.', fx: { maxHp: 12 } },
  { id: 'cinder-boots', name: 'Cinder Boots', faction: 'ember', text: 'Elites drop an extra relic choice.', fx: { eliteRelic: 1 } },
  { id: 'glass-eye', name: 'Glass Eye', faction: 'tide', text: 'See enemy intents one turn further (buffs revealed).', fx: { foresight: 1 } },
  { id: 'venom-sac', name: 'Venom Sac', faction: 'thorn', text: 'Your first Poison each combat is doubled.', fx: { venomDouble: 1 } },
  { id: 'ash-crown', name: 'Ash Crown', faction: 'shared', text: 'Gain 1 Ash whenever you forge.', fx: { forgeAsh: 1 } },
  { id: 'stone-heart', name: 'Stone Heart', faction: 'shared', text: 'Block does not decay below 5.', fx: { blockFloor: 5 } },
  { id: 'storm-bell', name: 'Storm Bell', faction: 'tide', text: 'Start each combat: apply 1 Weak to all enemies.', fx: { startWeakAll: 1 } },
  { id: 'magma-core', name: 'Magma Core', faction: 'ember', text: 'Attacks deal +2 damage to Vulnerable enemies.', fx: { vulnBonus: 2 } },
  { id: 'briar-charm', name: 'Briar Charm', faction: 'thorn', text: 'Thorns also apply 1 Poison.', fx: { thornPoison: 1 } },
  { id: 'lucky-ember', name: 'Lucky Ember', faction: 'shared', text: 'Drafts offer 4 cards instead of 3.', fx: { draftSize: 1 } },
  { id: 'potion-belt', name: 'Potion Belt', faction: 'shared', text: '+1 potion slot.', fx: { potionSlot: 1 } },
  { id: 'spite-idol', name: 'Spite Idol', faction: 'ember', text: 'When you lose HP, gain 1 Ash.', fx: { spiteAsh: 1 } },
  { id: 'calm-pond', name: 'Calm Pond', faction: 'tide', text: 'Rest sites heal +10 extra HP.', fx: { restHeal: 10 } },
  { id: 'grave-soil', name: 'Grave Soil', faction: 'thorn', text: 'Curses in hand grant 1 Ash at end of turn.', fx: { curseAsh: 1 } },
  { id: 'spire-key', name: 'Spire Key', faction: 'shared', text: 'Bosses start with 2 Vulnerable.', fx: { bossVuln: 2 } },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'fire', name: 'Fire Potion', text: 'Deal 20 damage to an enemy.', fx: { dmg: 20 } },
  { id: 'block', name: 'Stone Potion', text: 'Gain 12 Block.', fx: { block: 12 } },
  { id: 'energy', name: 'Spark Potion', text: 'Gain 2 Energy.', fx: { energy: 2 } },
  { id: 'heal', name: 'Sap Potion', text: 'Heal 12 HP.', fx: { heal: 12 } },
  { id: 'ash', name: 'Ash Potion', text: 'Gain 5 Ash. Forge freely.', fx: { ash: 5 } },
  { id: 'venom', name: 'Venom Potion', text: 'Apply 8 Poison to an enemy.', fx: { poison: 8 } },
];

export const ENEMIES = [
  // Act 1 — The Ashen Foothills
  { id: 'cinder-imp', name: 'Cinder Imp', act: 1, hp: 24, atk: [5, 7], kind: 'imp' },
  { id: 'slag-hound', name: 'Slag Hound', act: 1, hp: 30, atk: [6, 9], kind: 'hound' },
  { id: 'ash-acolyte', name: 'Ash Acolyte', act: 1, hp: 27, atk: [4, 7], kind: 'acolyte', buffs: true },
  { id: 'basalt-brute', name: 'Basalt Brute', act: 1, hp: 44, atk: [8, 11], kind: 'brute' },
  { id: 'ember-wisp', name: 'Ember Wisp', act: 1, hp: 20, atk: [3, 5], kind: 'wisp', multi: 2 },
  // Act 2 — The Drowned Galleries
  { id: 'tide-wraith', name: 'Tide Wraith', act: 2, hp: 44, atk: [7, 10], kind: 'wraith' },
  { id: 'coral-knight', name: 'Coral Knight', act: 2, hp: 60, atk: [8, 12], kind: 'knight', armored: 8 },
  { id: 'drowned-choir', name: 'Drowned Choir', act: 2, hp: 38, atk: [5, 7], kind: 'choir', buffs: true },
  { id: 'glass-eel', name: 'Glass Eel', act: 2, hp: 38, atk: [4, 6], kind: 'eel', multi: 3 },
  { id: 'pressure-golem', name: 'Pressure Golem', act: 2, hp: 78, atk: [10, 13], kind: 'golem', armored: 12 },
  // Act 3 — The Briar Crown
  { id: 'thorn-stalker', name: 'Thorn Stalker', act: 3, hp: 64, atk: [9, 12], kind: 'stalker' },
  { id: 'plague-bloom', name: 'Plague Bloom', act: 3, hp: 62, atk: [7, 10], kind: 'bloom', poisoner: true },
  { id: 'briar-titan', name: 'Briar Titan', act: 3, hp: 108, atk: [11, 15], kind: 'titan', armored: 14 },
  { id: 'hollow-saint', name: 'Hollow Saint', act: 3, hp: 78, atk: [9, 12], kind: 'saint', buffs: true },
  { id: 'ash-seraph', name: 'Ash Seraph', act: 3, hp: 76, atk: [10, 13], kind: 'seraph' },
];

export const ELITES = [
  { id: 'forge-tyrant', name: 'Forge Tyrant', act: 1, hp: 98, atk: [10, 13], kind: 'tyrant', elite: true },
  { id: 'mirror-leviathan', name: 'Mirror Leviathan', act: 2, hp: 126, atk: [11, 14], kind: 'leviathan', elite: true },
  { id: 'crown-of-thorns', name: 'Crown of Thorns', act: 3, hp: 166, atk: [12, 16], kind: 'crown', elite: true },
];

export const BOSSES = [
  { id: 'caldera-heart', name: 'THE CALDERA HEART', act: 1, hp: 158, atk: [10, 14], kind: 'heart', boss: true },
  { id: 'drowned-moon', name: 'THE DROWNED MOON', act: 2, hp: 218, atk: [12, 16], kind: 'moon', boss: true },
  { id: 'ashfall-sovereign', name: 'THE ASHFALL SOVEREIGN', act: 3, hp: 296, atk: [14, 20], kind: 'sovereign', boss: true },
];

export const EVENTS = [
  { id: 'forge-shrine', title: 'The Forge Shrine', body: 'A cold anvil hums with old ash. It remembers every card ever burned here.', choices: [
    { label: 'Offer 8 HP: upgrade a random card', fx: { hp: -8, upgradeRandom: 1 } },
    { label: 'Scoop the ash: gain a relic, take a curse', fx: { relic: 1, curse: 1 } },
    { label: 'Walk away', fx: {} }] },
  { id: 'tide-bargain', title: 'The Tide Bargain', body: 'A drowned merchant counts coins that are not there. "Your memories, for my gold."', choices: [
    { label: 'Sell a memory: remove a card, gain 90 gold', fx: { removeRandom: 1, gold: 90 } },
    { label: 'Buy a memory: gain a rare card, lose 60 gold', fx: { rareCard: 1, gold: -60 } },
    { label: 'Refuse the bargain', fx: {} }] },
  { id: 'briar-nursery', title: 'The Briar Nursery', body: 'Thorn seedlings curl toward your warmth. One of them is already blooming.', choices: [
    { label: 'Plant it in your arm: +10 Max HP, take a curse', fx: { maxHp: 10, curse: 1 } },
    { label: 'Harvest it: heal 18 HP', fx: { heal: 18 } },
    { label: 'Burn the nursery: gain 70 gold', fx: { gold: 70 } }] },
  { id: 'ash-rain', title: 'Ash Rain', body: 'Grey snow falls upward. Your deck feels heavier, and stronger.', choices: [
    { label: 'Stand in it: upgrade 2 random cards', fx: { upgradeRandom: 2 } },
    { label: 'Shelter: heal 12 HP', fx: { heal: 12 } }] },
  { id: 'hollow-bell', title: 'The Hollow Bell', body: 'Ring it, and something in the spire rings back.', choices: [
    { label: 'Ring it: fight an elite for a relic', fx: { eliteFight: 1 } },
    { label: 'Muffle it: gain 50 gold', fx: { gold: 50 } },
    { label: 'Leave it silent', fx: {} }] },
  { id: 'covenant-mirror', title: 'The Covenant Mirror', body: 'Your reflection wears another faction\'s colors. It is smiling.', choices: [
    { label: 'Trade: gain 2 cards of another covenant', fx: { otherCards: 2 } },
    { label: 'Shatter it: gain a relic', fx: { relic: 1 } },
    { label: 'Look away', fx: {} }] },
  { id: 'ember-feast', title: 'The Ember Feast', body: 'A banquet of coals, set for one. The chair is still warm.', choices: [
    { label: 'Eat: heal 25 HP, lose 30 gold', fx: { heal: 25, gold: -30 } },
    { label: 'Steal the silverware: gain 80 gold', fx: { gold: 80 } }] },
  { id: 'sunken-vault', title: 'The Sunken Vault', body: 'A tide-locked vault. The lock is a question: what will you sacrifice?', choices: [
    { label: 'Sacrifice 12 HP: gain a relic and 60 gold', fx: { hp: -12, relic: 1, gold: 60 } },
    { label: 'Sacrifice a card: remove it, gain a rare card', fx: { removeRandom: 1, rareCard: 1 } },
    { label: 'Keep everything. Leave.', fx: {} }] },
];

export const ACT_NAMES = ['', 'ACT I — THE ASHEN FOOTHILLS', 'ACT II — THE DROWNED GALLERIES', 'ACT III — THE BRIAR CROWN'];
