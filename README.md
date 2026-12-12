# 🔥 Emberbound Reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/farah2222/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/farah2222/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

[![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in [make.fun — Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

**3 acts · 24 floors · 46 cards · 18 relics · 16 enemies + 3 bosses.**

You are the lantern-smith, descending a flooded reliquary to relight the
Ember Deep. Every run is a fresh branching map — battles, elites, rest
alcoves, a drowned merchant, strange events, treasure, and a boss at the end
of each act. Draft cards after every fight, read enemy **intents** before
they strike, stack Ember burn and relics, and decide when a lean deck beats
a fat one. Same seed = same map, same offers, same intents.

## What's inside

- **Complete run loop**: title → branching map (3 acts × 8 floors) → combat
  → card draft / gold / relic rewards → shop, rest (heal *or* upgrade),
  events with real choices → boss → next act → victory or a watery grave,
  with a scored run summary either way.
- **Combat with readable intents**: 3 Energy per turn, a fanned hand of 5,
  draw/discard/exhaust piles with counts, 1–3 enemies showing exactly what
  they will do next (attack damage, Block, buff, debuff) in intent bubbles.
  Block, Vulnerable (+50%), Weak (−25%), Ember burn-over-time, Strength,
  Dexterity, Thorns, Exhaust, Retain and lasting Powers all interact.
- **46 original cards** across starter/common/uncommon/rare — attacks,
  skills and powers, every one upgradeable (+) at rest sites — plus
  **18 relics** with passive hooks (extra energy, revive, shop discounts,
  4-choice drafts…) and **16 enemy types + 3 phase-changing bosses**,
  each with its own intent pattern and procedurally drawn creature art.
- **Meta-progression** in `localStorage`: run history, best floor/score,
  unlockable cards and a relic, Ascension difficulty tiers, and a
  **daily seed run** shared by everyone that day.
- **Feel**: painted flooded-reliquary backdrop with god-rays, flood-water
  reflections and drifting embers; floating damage numbers, screen shake,
  particle bursts, lunging enemies, and a fully synthesized WebAudio
  soundtrack + SFX. No network, no external assets, no build step.

## Controls

| Input | Action |
|---|---|
| Mouse click | Choose nodes, cards, targets, rewards, shop items |
| 1–9 | Play the card in that hand slot / pick a reward |
| E | End turn |
| D | Deck viewer (scroll with the wheel) |
| M | Mute |
| Esc | Cancel targeting / close overlay |
| Enter | Start a run from the title |

## Run it

Serve `game/` with any static HTTP server and open `index.html`
(`?seed=anything` pins a run; `?shot=title|map|combat|reward&seed=7` stages
the screenshot scenes in `shots.json`), or hand the entry in exactly as the
grader does (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## Layout

One clear job per file: `game/src/data.js` (cards, enemies, relics, events,
acts), `logic.js` (pure rules — map generation, combat, shop/rest/events;
headlessly testable), `random.js` (seeded RNG + daily seed), `render.js`
(all canvas painting: backdrop, cards, creatures, map, screens),
`audio.js` (synthesized music/SFX) and `main.js` (screens, input,
meta-progression, effects, screenshot staging).

MIT licensed — see `LICENSE`.
