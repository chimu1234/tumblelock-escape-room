# TUMBLELOCK: every lock you open turns the house 90° — hold one thing, the rest slide away. 4 rooms × 4 orientations, 3 house-turns, 9 chained clues.

[![Bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Rank](https://make.fun/badge/best-escape-room-game-20261221-1600/chimu1234/tumblelock-escape-room/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Reward](https://make.fun/badge/best-escape-room-game-20261221-1600/chimu1234/tumblelock-escape-room/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

An escape room where the locks are the mechanism: opening one rotates the
whole house 90°, furniture slides to the new floor, and everything loose in
your hands tumbles into other rooms — except the **one thing you choose to
hold**. Hold the rope and climb out, or hold the gold idol for +500 and go
fetch the rope from the Pantry while the clock runs. Entered in
[Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600)
on make.fun.

## How to play

1. Click rooms and objects to search. Keys ride in your satchel and never
   slide; tools and treasures are loose in your hands and will.
2. Use a key on its lock and the house turns 90° — first choose the ONE
   loose thing to hold; the rest slide to named rooms (the map remembers).
3. Chain 9 clues across orientations (a bookcase only uncovers its wall at
   90°), vent the Boiler in the Study note's order, and escape through the
   floor hatch in 12:00. Keys 1–4 switch rooms, H hints (−0:30, 3 max),
   M opens the map + clue log.

## The mechanic, in numbers

- **4 rooms × 4 orientations = 16 room-states**, 3 locks, 3 house-turns,
  3 hold-one decisions, **9 chained clues**, 3 gold treasures, 3 keys.
- Timer **12:00**; wrong safe code or wrong valve **−0:15**; hint **−0:30**.
- Score = seconds left ×10 + treasures held at exit ×500 + 250 for all
  9 clues (FULL INDEX) − hints ×100. Grades S ≥ 6,000 · A ≥ 4,500 ·
  B ≥ 3,000 · C below.
- Slide destinations are authored, never random, and nothing is ever
  destroyed — a greedy hold costs time and backtracking, never a soft-lock.

## Run it

Open `game/index.html` in a desktop browser — fully offline, no build step,
no network requests — or serve it with `node serve.ts`.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, which
copies `game/` and `screenshots/` out and writes `dossier.json`.

## Source layout (one job per file)

```
game/index.html               shell: top bar, room tabs, scene, inventory
game/css/house.css            room scenes, orientation floors, big-type UI
game/js/inventory-score.js    loose vs satchel vs held, treasures, timer, score
game/js/clue-chain.js         the 9 chained clues, objectives, hints
game/js/rooms-hall-pantry.js  Hall + Pantry hotspots (stage A, lock 1)
game/js/rooms-study-boiler.js Study + Boiler hotspots, safe code, valve order
game/js/motion-sound.js       house-turn choreography + WebAudio synth
game/js/turn-engine.js        orientation state, lock → HOLD ONE → turn, render
game/js/map-results.js        map + clue log screen, win/lose results
game/js/shot-staging.js       deterministic ?shot=1..4 + autopilot playthroughs
main.ts                       hand-in: copies game/ + screenshots/, writes dossier
vendor/makefun-game.ts        kit library, copied unchanged
screenshots/                  4 real renders, 1280×720 (first is the cover)
```
