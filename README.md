# ASHFALL COVENANT

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/wantakimax6/ashfall-covenant/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/wantakimax6/ashfall-covenant/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Every card you play burns. The ash forges stronger ones.** Descend a
volcanic spire, swear to one of three covenants — Ember, Tide or Thorn —
and decide what your deck is willing to sacrifice.

![Cover — mid-combat vs an elite, FORGED Magma Fist in hand, FORGE READY](screenshots/1-cover.jpg)

## The hook

- **Burn-to-forge** — played cards go to an ASH pile, not discard. Spend
  3 ash mid-combat to forge a card in hand: gold foil, doubled numbers,
  FORGED stamp. When the deck runs dry, the ash reforms into cards.
- **Covenant** — Ember (damage + strength), Tide (draw + control) or
  Thorn (poison + armor). Faction cards, starter relic and drafts change.
- **The spire map** — a branching node map (combat / elite / rest / shop /
  event / boss), 15 floors per act, 3 acts, gold road showing your path.
- **Intent telegraphs** — every enemy shows its next move (ATK 14, BUFF,
  SUMMON) above its head, so every turn is a real tactical decision.

![The forge moment](screenshots/2-forge.jpg)
![The branching spire map](screenshots/3-spire.jpg)
![Draft: three covenants offer their finest](screenshots/4-draft.jpg)

## What's inside

- **66 cards** (20 per faction + 6 shared) plus 3 curses: attacks, skills,
  powers; Burn, Forge, Exhaust, Retain, Ethereal, Poison, Vulnerable,
  Weak, Strength, Block. Upgrades (+) at rest sites.
- **28 relics, 6 potions, 15 enemy kinds, 3 elites, 3 phased bosses,**
  8 events with real choices, shop with card removal, seeded runs.
- **Broadcast HUD** — score bug, relic row, potion slots, energy orbs,
  ash meter with FORGE READY flash, pile counters, spire rail, live ticker.
- **Synthesised sound** — WebAudio card whoosh, burn crackle, forge anvil
  ring, hit thuds, poison drip, victory sting, volcanic rumble. Mute toggle.
- **Controls** — mouse click/drag + touch; keyboard 1-9 play card,
  F forge, E end turn, M map, D deck, Esc pause. Animated menu, how-to-play,
  damage floaters, screen shake, forge particle burst, run summary with
  best-run records in localStorage and an unlockable starting relic.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # http://localhost:8080
# or open game/index.html through any static server
```

Screenshot staging (deterministic, real renders): `?shot=cover|forge|map|draft`.

Hand-in program (copies `game/` + `screenshots/` to the output directory and
writes `dossier.json` with the kit's vendored library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verify it

```sh
node tests/selftest.mjs
```

36 checks: content counts (66 cards, 28 relics), combat math, the
burn-to-forge economy, map reachability for all 3 acts, draft/shop/rest/
event flows, and 90 full simulated bot runs with no soft-locks.

## Structure

| File | Job |
| --- | --- |
| `game/src/cards.js` | 66 cards, 28 relics, potions, enemies, events (text generated from numbers) |
| `game/src/run.js` | Pure logic: spire maps, combat, forge economy, draft/shop/rest/events, bot |
| `game/src/render.js` | Vector art: spire backdrop, card frames, enemy silhouettes, pilgrim |
| `game/src/hud.js` | Score bug, relics, energy orbs, ash meter, piles, ticker |
| `game/src/screens.js` | Menu, covenant, map, draft, shop, rest, event, summary, help |
| `game/src/audio.js` | All sound synthesised with WebAudio, zero audio files |
| `game/src/theme.js` | Strict palette, typography, drawing primitives |
| `game/src/rng.js` | Deterministic seeded randomness |
| `game/src/main.js` | Input, screen flow, combat scene, screenshot staging |
| `main.ts` | Hand-in program (dossier) |
| `vendor/makefun-game.ts` | Kit library, unchanged |

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
MIT licensed.
