// Every number that shapes how the game feels. Plain data, so it ports to another engine.
export const PLAYER = {
  hp: 100, speed: 6.4, lockSpeed: 4.6, accel: 14, accelUp: 8, turn: 14,
  sprint: { speed: 9.6, accel: 5.5, turn: 7 },      // hold Shift to run flat out; Alt dodges
  dodge: { time: 0.42, speed: 12.5, iframes: 0.32 },
  jump: { speed: 8.6, gravity: 23, fallGravity: 29, cut: 0.45, coyote: 0.12, airControl: 5 },
  leap: 9.6,                                            // forward speed when you jump out of a dodge or slide
  airDodge: { time: 0.36, speed: 10.5, iframes: 0.32 }, // one per jump
  crouch: { speed: 2.9, stealth: 0.42 },                // stealth: how much of its normal range a sleeping monster notices you at
  slide: { time: 0.55, speed: 11.5 },
  magnet: 5.2,      // swings close this much distance to their target, in metres
  comboWindow: 1.1, // seconds the combo survives while you dodge, jump or cast
  perfect: { window: 0.22, slow: 0.55, crit: 2.5, critMul: 2 }, // dodging at the last moment
  hitRecharge: 0.4, // each sword hit takes this many seconds off every spell
  ambush: 3,        // damage multiplier on monsters that haven't noticed you
  // windup: seconds before the hit lands. total: full swing. cancel: when the next swing may start.
  combo: [
    { windup: 0.13, total: 0.42, cancel: 0.25, dmg: 14, reach: 2.7, arc: 1.25, knock: 4, pose: 0 },
    { windup: 0.11, total: 0.40, cancel: 0.23, dmg: 14, reach: 2.7, arc: 1.25, knock: 4, pose: 1 },
    { windup: 0.20, total: 0.58, cancel: 0.44, dmg: 28, reach: 3.1, arc: 0.95, knock: 10, pose: 2, heavy: true },
  ],
  rise: { windup: 0.12, total: 0.46, cancel: 0.26, dmg: 18, reach: 2.8, arc: 1.2, knock: 2, pose: 3, launch: 8.2 }, // from a crouch or slide
  air: [
    { windup: 0.10, total: 0.34, cancel: 0.20, dmg: 13, reach: 2.8, arc: 1.4, knock: 2, pose: 0, launch: 3.6 },
    { windup: 0.10, total: 0.34, cancel: 0.20, dmg: 13, reach: 2.8, arc: 1.4, knock: 2, pose: 1, launch: 3.6 },
  ],
  plunge: { hang: 0.15, speed: 27, dmg: 30, radius: 3.5, knock: 11, recover: 0.26 },
  hurtIframes: 0.75,
};
export const SPELLS = {
  push: { cooldown: 1.6, range: 9.5, arc: 0.95, dmg: 6, knock: 23, reflect: 1.7, slam: 20 }, // slam: extra damage when a shoved monster hits something
  dash: { cooldown: 1.3, time: 0.24, speed: 52, dmg: 10 },
  fire: { cooldown: 0.75, speed: 34, dmg: 18, assist: 0.24, burn: 4, burnDps: 3, blast: 20, blastRadius: 3.2 }, // a sword hit on a burning monster sets off the blast
};
export const ENEMIES = {
  imp:    { hp: 42, speed: 5.6, dmg: 9,  range: 2.0, windup: 0.42, cooldown: 1.1, aggro: 17, radius: 0.5, height: 1.2, weight: 0.8, drop: 1 },
  draugr: { hp: 120, speed: 2.5, dmg: 24, range: 2.9, windup: 0.85, cooldown: 1.6, aggro: 13, radius: 0.7, height: 2.3, weight: 2.1, drop: 3 },
  ghost:  { hp: 56, speed: 3.0, dmg: 13, range: 17, windup: 0.75, cooldown: 2.5, aggro: 25, radius: 0.8, height: 2.6, weight: 1.1, drop: 2 },
skeleton: { hp: 22, speed: 3.0, dmg: 6,  range: 1.9, windup: 0.55, cooldown: 1.5, aggro: 12, radius: 0.4, height: 1.7, weight: 0.7, drop: 1 },
  // A little tougher than a draugr. Its moves are the player's own; WANDERER sets how it uses them.
  wanderer: { hp: 150, speed: 5.0, dmg: 15, range: 2.7, windup: 0.4, cooldown: 0.8, aggro: 16, radius: 0.5, height: 2.0, weight: 1.4, drop: 8 },
};
// Height bands in metres above the ground. A hit only lands if it overlaps your body, so jumping and crouching are real defences.
export const BODY = { stand: 1.75, crouch: 0.9 };
export const BANDS = { lunge: [0, 0.8], slam: [0, 1.5], wave: [0, 0.3], sweep: [1.05, 2.2], slash: [0.3, 1.6] };
export const WAVE = { speed: 9.5, range: 8, emberRange: 10.5, dmg: 14 };
export const CAMERA = { dist: 6.2, height: 1.65, fov: 62, sens: 0.0023, lockPitch: 0.24 };
export const WISP_HEAL = 7;
export const MAX_ATTACKERS = 2;
export const WANDERER = {
  poise: 45,       // damage it shrugs off before it staggers
  spacing: 28,     // dying this close to one that is still standing doesn't leave another
  most: 6,
  combo: [ { windup: 0.42, total: 0.66, dmg: 14, pose: 0 }, { windup: 0.28, total: 0.54, dmg: 14, pose: 1 }, { windup: 0.5, total: 0.95, dmg: 24, pose: 2 } ],
  rise: { windup: 0.36, total: 0.85, dmg: 17, pose: 3, lift: 6.5 },
  leap: { crouch: 0.4, jump: 9.4, dmg: 20, radius: 3, recover: 0.65 },
  slide: { crouch: 0.2, time: 0.5, speed: 12, dmg: 12 },
  dodge: { time: 0.4, speed: 11, iframes: 0.3, cooldown: 1.6 },
  push: { windup: 0.5, range: 7.5, dmg: 8, knock: 24, cooldown: 6 },
  dash: { time: 0.2, speed: 46, cooldown: 5 },
  fire: { windup: 0.45, speed: 19, dmg: 14, cooldown: 3 },
};
