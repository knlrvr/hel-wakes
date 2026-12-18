# Hel Wakes

A browser proof of concept: a short third-person action-adventure that ends when the thing in the crater notices you. Three.js, plain ES modules, no build step. Every model, texture and sound is generated in code.

## Run it

Needs Node 18 or newer, a desktop browser with WebGL 2, and an internet connection (Three.js and the fonts load from CDNs).

    npm start

Then open http://127.0.0.1:5173. Opening `index.html` directly won't work, because browsers block ES modules on `file://`.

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

## The look

The game is drawn like a printed comic. On the characters, metal catches a hard inked highlight (colours registered with `shiny()` in `js/util.js`) and the side turned away from the sun is hatched, cross-hatched where it is darkest. Every material shares one patch (`comic()` in `js/comic.js`): sunlight falls into two flat tones with a hard edge, shade leans toward one colour per zone (violet in the meadow, blue in the drowned ruins, deep purple on the ember slopes), the turn of a form prints as a halftone dot screen, and cast shadows take hatching. The deepest shade closes up to solid black. A screen pass then inks the picture from the depth buffer: heavy lines where a shape stands in front of something, lighter ones on folds. It also nudges the red and blue plates slightly out of register and adds paper grain. Dashes and slides throw speed lines. The same pass lays low mist over the ground in flat steps with a dot edge; each zone sets its colour, thickness and height with the `mist`, `md` and `mh` keys in `js/world.js`. Those values are baked once into a map over the terrain, so the mist sits in the world and doesn't follow the player. The sky is laid down in flat bands that break into dots where they meet.

To change the feel, start with `look` in `js/comic.js` (shade colour, ink colour, dot size) and the `shade` key on each zone in `js/world.js`. The general approach of inking from depth and printing halftone screens was inspired by swingverse (MIT licensed); the code here is written for this game.

## Two wanderers

The title screen has a Play as toggle (Him / Her). Both wear the same kit under a hood with a closed helm. He wears black; she wears white, is a little shorter and narrower through the shoulders, and has a long auburn braid out the back of her helm. The choice is remembered (`hel-wakes-who` in localStorage), and the Hel-touched Wanderer you leave behind when you die matches whoever you are playing. Both are built by `hero(touched, female)` in `js/models.js`.

## How bodies move

Every rig's joints chase their target poses on damped springs (`Rig.ease` in `js/models.js`), so limbs speed up, overshoot a little and settle instead of snapping. The run cycle (`poseRun` in `js/player.js`) blends a walk into a run and a sprint, advances with distance covered so feet plant, turns the pelvis against the chest and lets the arms trail the legs. Getting up and dying are keyframed whole-body moves (`MOVES` in `js/player.js`): a get-up from face down and from the back, and three falls (crumple, spin, stagger back). The player and the draugr, imps, skeletons and Hel-touched Wanderer pick one at random when they die; imps, skeletons and ghosts can also vanish in a puff of smoke.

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

## Tests

    npm install
    npx playwright install chromium
    npm test

A bot plays the full demo at two skill levels and has to reach the ending. The other tests drive the real player with held keys and check what each move promises. Nothing checks frame rate or how combat feels.

## Moving to Unreal

`tuning.js` and `level.js` are plain data and are meant to carry over. The models are code, so they would need exporting (Three.js has a glTF exporter) or rebuilding. The shaders would need rewriting as Unreal materials.
