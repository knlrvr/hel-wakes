# Hel Wakes

A browser proof of concept: a short third-person action-adventure that ends when the thing in the crater notices you. Three.js, plain ES modules, no build step. Every model, texture and sound is generated in code.

## Play it
Visit [hel-wakes-rust.vercel.app](https://https://hel-wakes-rust.vercel.app)

## Controls

| Input | Action |
|---|---|
| W A S D, mouse | Run, look |
| Click | Swing (three-hit combo) |
| Hold Shift | Sprint |
| Alt (Option on a Mac) or right click | Dodge; in the air, a jump dodge (one per jump) |
| Space | Jump; out of a dodge or slide, a leap |
| C | Crouch; while running, slide; in the air, plunge |
| C, then click | Launch a light monster |
| Click in the air | Two slashes, then a plunge |
| Tab or middle click | Lock on |
| Q / R / F | Knockback / spirit dash / fire bolt |
| E | Take |
| Esc or P | Pause |

## How combat fits together

- Any move can flow into any other once its hit has landed. The combo survives a dodge, jump or spell for about a second.
- Sword hits recharge spells. A sword hit on a burning monster sets off a blast.
- A monster shoved into a cliff, a prop or another monster takes extra damage.
- A last-moment dodge slows time and doubles the next hit.
- Attacks cover height bands (`BANDS` in `tuning.js`), so jumping over a low one or crouching under a high one is a real defence.
- Where you die, a Hel-touched Wanderer stays behind. It fights with your moves and whichever spells you had, and it's still there after you save and quit. `WANDERER` in `tuning.js` controls it.
- Crouching shortens the range at which sleeping monsters notice you. Hitting one that hasn't noticed does triple damage.

## Where things are

| File | What it holds |
|---|---|
| `js/tuning.js` | Speeds, damage, timings, cooldowns. Start here to change how it feels. |
| `js/level.js` | The route, gates, enemy placement, shrines, carvings. Start here to change the level. |
| `js/shapes.js` | The sculpting kit: lofts, hulls, sweeps, bevelled plates, cut stone |
| `js/models.js` | The hero, monsters and guardian |
| `js/world.js` | Terrain, cliffs, water, lava, sky, props, lighting |
| `js/comic.js` | The comic look: cel-shaded sun, halftone and hatching in the materials, and the ink pass (outlines from depth, colour plates out of register, paper, impact stars, speed lines) |
| `js/player.js`, `js/enemies.js`, `js/guardian.js` | Behaviour and animation |
| `js/main.js` | Game loop, input, camera, saves, the ending |
| `js/fx.js`, `js/audio.js`, `js/ui.js`, `js/gallery.js` | Effects, sound, interface, model viewer |

Positions along the level are written as `[point index, fraction to the next point]` plus a sideways offset in metres.

The running game is available in the browser console as `hel`. For example, `hel.player.hp = 100`.
