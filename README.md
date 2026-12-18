# card-game-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fhbds156/card-game-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fhbds156/card-game-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Aegis & Ember** — a complete one-on-one card duel in the browser. You face
Kael, the Cinder Warden, across a green felt table: spend energy, chain
same-suit cards for escalating damage, raise shields against his telegraphed
heavy hits, and burn him down before he banks your fire.

## The game systems

- **Four suits, eighteen original cards** — ▲ Ember burns over time, ● Tide
  draws and heals, ✦ Thorn pierces shield, ★ Star is wild and keeps any chain
  alive. Every card shows its energy cost, suit, attack/shield values and rules
  text on its face (`game/src/cards.js`).
- **Chain combos** — playing the same suit back-to-back adds +2 damage per
  link; the chain meter shows the live bonus, and hand cards preview their
  boosted damage before you commit.
- **Energy curve** — energy refills each turn and the maximum grows by 1 per
  round (3 → 6), so 0-cost Kindle openers give way to 5-cost Zenith Strike
  finishers.
- **Shield, burn, weaken, pierce** — shield absorbs hits then fades at your
  next turn; burn ticks through shield; Sapping Vines cuts the next hit.
- **A readable opponent AI** (`game/src/ai.js`) — Kael plans his whole turn:
  lethal first, chain-aware value, shielding when hurt, three difficulties
  (Casual / Duelist / Warden). His strongest affordable card is telegraphed as
  an intent warning so you can defend in time.
- **Match scoring** — damage, chain bonuses, remaining health and best chain
  feed a score; win streaks carry across rematches.
- **Presentation** — CSS card art with suit-tinted faces, fanned hands,
  floating damage numbers, particle bursts, screen shake, animated health
  bars, and fully procedural WebAudio music and effects (no audio files).
- **Controls** — mouse clicks or keys 1–7 to play, E to end turn, H for
  rules, M to mute. Title screen, difficulty select, help panel, and
  victory/defeat screens with match statistics.

## Layout

- `game/` — the static game (no build step, no network requests):
  `index.html` + `style.css` + `src/` modules split by job —
  `cards.js` (catalogue), `engine.js` (rules), `ai.js` (opponent),
  `render.js` (table DOM + effects), `audio.js` (synthesized sound),
  `shots.js` (deterministic screenshot scenes), `main.js` (controller).
- `screenshots/` — four real browser renders: title, mid-duel strike,
  chain combo, victory.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or open game/index.html directly in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
