# Dawnlight Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yohanlie2/dawnlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yohanlie2/dawnlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the [Make the best fishing game bounty on make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200): **Dawnlight Angler**, an original fishing game that runs offline in a desktop browser from static files. No assets, no network: every fish, wave and sunrise is drawn in code, every sound is a tiny WebAudio synth.

You are the dawn angler of a small bay. Cast from three spots (Sunrise Pier, Mangrove Bend, Moonlit Deep) as the day rolls through dawn, day, dusk and night and the weather turns. Shadow fish circle your bobber; when the **!** pops, hook fast, then fight the fish home: hold to reel, ease off when the tension needle leaves the green, because a snapped line or a slack hook loses the fish. Every catch is counted on a catch card and in the fish log: 18 original species from Dawn Minnow to the First-Light Leviathan, each with rarity, weight, length and coin value. Sell catches automatically, chase the daily coin goal and quest, and spend earnings in the tackle shop on better rods, stronger line and rarer bait.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server).

- **Hold Space / mouse** — charge the cast power meter, release to throw
- **A / D** or mouse position — aim the cast
- **Space / click on the !** — hook the bite before the window closes
- **Hold Space / mouse** — reel; keep tension in the green zone
- **1 / 2 / 3** — Sunrise Pier / Mangrove Bend / Moonlit Deep
- **B** — switch bait · **L** — fish log · **S** — tackle shop · **U / I** — upgrade rod / line · **M** — mute

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/logic.js` — pure game logic (species, bite windows, fight simulation, shop economy, quests); imported by both the game and the tests
- `game/src/main.js` — canvas rendering, input, WebAudio sounds, HUD, log/shop panels
- `tests/game.test.mjs` — Node tests for the pure logic (`node tests/game.test.mjs`)
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the bounty kit's dossier library, unchanged
- `screenshots/` — four real browser renders of the game (cover first)

Staged screenshots are reproducible renders of the game's own code:
`game/index.html?shot=1|2|3|4` (cast at dawn, fish-on fight, counted legendary catch, log + shop).
