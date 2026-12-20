# Aurora Post — Fjord Mail Run

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/SamuraiCodeX/makefun-aurora-post-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/SamuraiCodeX/makefun-aurora-post-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A night mail flight over an arctic fjord. You are the Aurora Post pilot: a
little cream-and-red bush plane on skis, flying under green-and-violet aurora
curtains between snow mountains, over black fjord water, past lamplit fishing
villages and a sweeping lighthouse.

## The mail run

1. **Thread the aurora rings** — fly through three glowing hoops strung along
   the fjord.
2. **Deliver the mail** — drop parachute parcels over Skardvik and Nordhavn.
   Lead your drop: parcels drift with the crosswind.
3. **Bring her home** — land on the frozen-lake ice strip, heading 000,
   between the amber edge lights. Gentle sink rate and a centred touchdown
   earn the best grade, and leftover fuel and hull add bonus points.

Fuel burns, the crosswind gusts off the water, and she will stall if you get
slow and steep. Terrain, water and hard arrivals all hurt the hull.

## Controls

| Input | Action |
| --- | --- |
| W / S or Shift / Ctrl | Throttle up / down |
| Arrow keys or A / D | Roll and pitch |
| Mouse drag | Steer (bank and pitch) |
| SPACE | Drop a mail parcel |
| C | Toggle chase / cockpit view |
| P | Pause |
| M | Mute |
| R | Restart the run |
| ENTER | Start / fly again |

The HUD always shows altitude, speed and heading, a compass strip, the
current objective with distance and bearing arrow, plus throttle, fuel, hull
and score. The cockpit view adds a full lamplit instrument panel.

## Tech

Plain static HTML/CSS/JS with a 2D-canvas pseudo-3D renderer — no libraries,
no network requests, no external fonts or assets. Sound is procedural
WebAudio (engine, wind, chimes). Scenery and screenshot poses are seeded and
deterministic (`?shot=chase|cockpit|bank|landing`).

Run locally with `node serve.ts`, then open the printed local address.
Build the make.fun entry with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
