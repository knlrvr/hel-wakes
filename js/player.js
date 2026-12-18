import * as THREE from 'three';
import { PLAYER as P, SPELLS, BODY } from './tuning.js';
import { hero, Cape } from './models.js';
import { route, clamp, damp, dampAng, angDiff, smooth, lerp } from './util.js';
import { groundAt, hazardAt, colliders } from './world.js';
const PI = Math.PI, r = {};
// Shared by the player and everything that walks: keep inside the route, out of props, behind shut gates.
export function confine(e, game, radius = .5, props = true) {
  if (props) for (const c of colliders) { const dx = e.pos.x - c.x, dz = e.pos.z - c.z, m = c.r + radius; if (dx < m && dx > -m && dz < m && dz > -m) { const d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { e.pos.x = c.x + dx / d * m; e.pos.z = c.z + dz / d * m; } } }
  route(e.pos.x, e.pos.z, r); const lim = r.w + .4; if (r.d > lim) { const k = lim / r.d; e.pos.x = r.px + (e.pos.x - r.px) * k; e.pos.z = r.pz + (e.pos.z - r.pz) * k; }
  for (const b of game.world.barriers) if (!b.open && e.s !== undefined) { const gap = r.s - b.s; if (e.s <= b.s && gap > -1.4) { e.pos.x -= r.tx * (gap + 1.4); e.pos.z -= r.tz * (gap + 1.4); r.s = b.s - 1.4; } else if (e.s > b.s && gap < 1.4) { e.pos.x += r.tx * (1.4 - gap); e.pos.z += r.tz * (1.4 - gap); r.s = b.s + 1.4; } }
  e.s = r.s; return r;
}
export function poseRun(g, t, k, armed, sk = 0) { // k: 0 idle .. 1 full run; sk: 0 run .. 1 sprint
  const s = Math.sin(t), c = Math.cos(t), i = 1 - k, id = g.idle = (g.idle || 0) + .02, b = Math.sin(id), walk = 1 - smooth(.3, .75, k), m = 1 + .22 * sk;
  // legs: the stance phase is a little longer than the swing, and the knee lifts on the way through
  const sw = s + .12 * Math.sin(2 * t), amp = (.55 * walk + .95 * (1 - walk)) * k * m, lift = (1.05 * walk + 1.35 * (1 - walk) + .5 * sk) * k, shock = .16 * k * (1 - walk);
  g.pose('legL', -sw * amp - .05 * i - .12 * sk, 0, .05 * i + .03 * Math.sin(id * .5) * i); g.pose('legR', sw * amp - .05 * i - .12 * sk, 0, -.05 * i + .03 * Math.sin(id * .5) * i);
  g.pose('shinL', Math.pow(Math.max(0, c), 1.3) * lift + shock * Math.max(0, -s) + .08 * i + .1 * k); g.pose('shinR', Math.pow(Math.max(0, -c), 1.3) * lift + shock * Math.max(0, s) + .08 * i + .1 * k);
  // pelvis turns with the legs and drops on the swinging side; the chest counters it and the head stays level
  g.pose('hip', .04 * k, s * .14 * k, c * .05 * k + .035 * Math.sin(id * .5) * i);
  g.pose('torso', .2 * k + .03 + b * .018 * i + .26 * sk, -s * .26 * k, -c * .035 * k - .02 * Math.sin(id * .5) * i);
  g.pose('head', -.15 * k - .2 * sk - b * .01 * i, s * .2 * k + Math.sin(id * .23) * .12 * i, c * .02 * k);
  // arms trail the legs a touch and bend more as they come forward
  const sa = Math.sin(t - .35), aa = (.45 * walk + .85 * (1 - walk)) * k * (1 + .4 * sk);
  g.pose('armL', sa * aa + .03 * b * i, 0, .16 + .05 * i + .05 * k); g.pose('foreL', -.25 - .65 * k - .4 * sk - .25 * Math.max(0, -sa) * k);
  g.pose('armR', -sa * aa * (armed ? .75 - .5 * sk : 1) + .1 * k + .7 * sk, 0, -.18 - .06 * i - .15 * sk); g.pose('foreR', -.3 - .55 * k - .2 * Math.max(0, sa) * k); if (g.want.hand) g.pose('hand', armed ? .55 : 0);
  g.j.hip.position.y = g.j.hip.userData.y + (Math.abs(c) * (.045 * walk + .075 * (1 - walk) + .04 * sk) - .03 - .05 * sk) * k + b * .008 * i;
}
// Keyframed whole-body moves: getting up and falling down. Each key sets the root's tilt
// (rx: + face down, - on the back), a spin, a step back, the hip height and the joints;
// keys are joined by Catmull-Rom curves so the body never stops dead between them.
const N = { rx: 0, yaw: 0, back: 0, hip: 1, torso: [.03, 0, 0], head: [0, 0, 0], aL: [0, 0, .16], fL: -.22, aR: [0, 0, -.18], fR: -.25, lL: [-.05, 0, 0], sL: .08, lR: [-.05, 0, 0], sR: .08 };
const keys = (...ks) => { const a = ks.map(k => ({ ...N, ...k })); a.end = a.at(-1).t; return a; };
export const MOVES = {
  up: keys({ t: 0, rx: 1.5, head: [-.1, 0, 0], aL: [.2, 0, .25], fL: -.2, aR: [.2, 0, -.25], fR: -.2, lL: [0, 0, 0], sL: .1, lR: [0, 0, 0], sR: .1 },
    { t: .35, rx: 1.48, head: [-.55, 0, 0], aL: [-1.5, 0, .45], fL: -1.6, aR: [-1.5, 0, -.45], fR: -1.6, lL: [0, 0, 0], sL: .2, lR: [0, 0, 0], sR: .15 },
    { t: .7, rx: 1.0, torso: [.15, 0, 0], head: [-.6, 0, 0], aL: [-1.2, 0, .3], fL: -.25, aR: [-1.2, 0, -.3], fR: -.25, lL: [-1.7, 0, .1], sL: 2.3, lR: [0, 0, 0], sR: .3 },
    { t: 1.0, rx: .25, hip: .6, torso: [.45, 0, 0], head: [-.2, 0, 0], aL: [-.7, 0, .2], fL: -.7, aR: [.1, 0, -.3], fR: -.3, lL: [-1.5, 0, .1], sL: 1.5, lR: [.15, 0, -.05], sR: 2.0 },
    { t: 1.35, hip: .86, torso: [.25, 0, 0], head: [.05, 0, 0], aL: [-.3, 0, .2], fL: -.4, aR: [.05, 0, -.25], fR: -.3, lL: [-.6, 0, 0], sL: .7, lR: [-.1, 0, 0], sR: .55 },
    { t: 1.75 }),
  upBack: keys({ t: 0, rx: -1.5, head: [.1, 0, 0], aL: [0, 0, .9], aR: [0, 0, -.9], lL: [-.2, 0, 0], sL: .4, lR: [-.05, 0, 0], sR: .1 },
    { t: .4, rx: -.95, torso: [1.0, 0, 0], head: [.5, 0, 0], aL: [-1.1, 0, .3], fL: -.4, aR: [-1.1, 0, -.3], fR: -.4, lL: [-.6, 0, 0], sL: 1.0, lR: [-.2, 0, 0], sR: .3 },
    { t: .75, rx: -.35, hip: .7, torso: [1.15, .3, 0], head: [.3, 0, 0], aL: [-.9, 0, .4], fL: -.2, aR: [.3, 0, -.5], fR: -.1, lL: [-1.9, 0, 0], sL: 2.4, lR: [-1.4, 0, -.2], sR: 2.3 },
    { t: 1.05, hip: .55, torso: [.75, 0, 0], head: [.1, 0, 0], aL: [-.7, 0, .2], fL: -.6, aR: [-.2, 0, -.3], fR: -.3, lL: [-1.6, 0, 0], sL: 1.9, lR: [-.3, 0, 0], sR: 2.1 },
    { t: 1.4, hip: .86, torso: [.25, 0, 0], head: [.05, 0, 0], aL: [-.3, 0, .2], fL: -.4, aR: [.05, 0, -.25], fR: -.3, lL: [-.6, 0, 0], sL: .7, lR: [-.15, 0, 0], sR: .55 },
    { t: 1.8 }),
  // knees go, then forward onto the face
  crumple: keys({ t: 0 }, { t: .15, torso: [-.45, .2, 0], head: [.5, 0, 0], aL: [-.6, 0, 1.1], fL: -.3, aR: [-.5, 0, -1.0], fR: -.3 },
    { t: .5, hip: .55, torso: [.55, 0, 0], head: [.1, 0, 0], aL: [.1, 0, .3], fL: -.4, aR: [.1, 0, -.3], fR: -.4, lL: [-1.3, 0, 0], sL: 1.9, lR: [-1.1, 0, 0], sR: 1.8 },
    { t: .95, rx: 1.5, hip: .8, torso: [.15, 0, .1], head: [.4, .6, 0], aL: [-1.5, 0, .5], fL: -.3, aR: [-.3, 0, -.4], fR: -.2, lL: [-.2, 0, 0], sL: .5, lR: [.1, 0, 0], sR: .3 },
    { t: 1.1, rx: 1.6, hip: .8, torso: [.15, 0, .1], head: [.45, .6, 0], aL: [-1.5, 0, .5], fL: -.3, aR: [-.3, 0, -.4], fR: -.2, lL: [-.2, 0, 0], sL: .5, lR: [.1, 0, 0], sR: .3 },
    { t: 1.3, rx: 1.55, hip: .8, torso: [.15, 0, .1], head: [.45, .6, 0], aL: [-1.5, 0, .5], fL: -.3, aR: [-.3, 0, -.4], fR: -.2, lL: [-.2, 0, 0], sL: .5, lR: [.1, 0, 0], sR: .3 }),
  // twirls round once, arms thrown out, and goes down flat on the back
  spin: keys({ t: 0 }, { t: .2, yaw: 1.2, torso: [-.3, .6, 0], head: [.3, 0, 0], aL: [-.3, 0, 1.4], aR: [-.3, 0, -1.4], lL: [-.3, 0, .3], lR: [.3, 0, -.2] },
    { t: .65, yaw: 4.6, hip: .9, torso: [-.4, 0, .3], head: [.2, 0, .3], aL: [-.8, 0, 1.5], aR: [-.4, 0, -1.5], lL: [.2, 0, -.1], sL: .5, lR: [-.4, 0, .1], sR: .3 },
    { t: 1.0, yaw: 5.9, rx: -1.5, hip: .85, torso: [-.1, 0, 0], head: [-.3, 0, 0], aL: [-2.7, 0, .6], fL: -.1, aR: [-2.5, 0, -.5], fR: -.1, lL: [-.4, 0, 0], sL: .5, lR: [-.1, 0, 0], sR: .2 },
    { t: 1.15, yaw: 6.0, rx: -1.62, hip: .85, torso: [-.1, 0, 0], head: [-.35, 0, 0], aL: [-2.7, 0, .6], fL: -.1, aR: [-2.5, 0, -.5], fR: -.1, lL: [-.4, 0, 0], sL: .5, lR: [-.1, 0, 0], sR: .2 },
    { t: 1.35, yaw: 6.02, rx: -1.56, hip: .85, torso: [-.1, 0, 0], head: [-.35, 0, 0], aL: [-2.7, 0, .6], fL: -.1, aR: [-2.5, 0, -.5], fR: -.1, lL: [-.4, 0, 0], sL: .5, lR: [-.1, 0, 0], sR: .2 }),
  // stumbles back a few steps, arms wheeling, and falls on the back
  stagger: keys({ t: 0 }, { t: .15, back: .15, torso: [-.5, 0, 0], head: [.5, 0, 0], aL: [-1.2, 0, .8], aR: [-.9, 0, -.9] },
    { t: .45, back: .7, torso: [-.4, .2, 0], head: [.4, 0, 0], aL: [-2.2, 0, .9], aR: [-.4, 0, -1.2], lL: [.5, 0, 0], sL: .6, lR: [-.4, 0, 0], sR: .4 },
    { t: .75, back: 1.3, torso: [-.6, -.2, 0], head: [.5, 0, 0], aL: [-.6, 0, 1.3], aR: [-2.0, 0, -.8], lL: [-.4, 0, 0], sL: .3, lR: [.55, 0, 0], sR: .7 },
    { t: 1.0, back: 1.7, hip: .9, torso: [-.7, 0, 0], head: [.6, 0, 0], aL: [-1.4, 0, 1.2], aR: [-1.2, 0, -1.2], lL: [-.7, 0, 0], sL: .8, lR: [.2, 0, 0], sR: .3 },
    { t: 1.35, back: 1.9, rx: -1.52, hip: .85, torso: [-.1, 0, 0], head: [-.2, 0, 0], aL: [-2.6, 0, .8], aR: [-2.4, 0, -.9], lL: [-.5, 0, 0], sL: .6, lR: [-.2, 0, 0], sR: .3 },
    { t: 1.5, back: 1.92, rx: -1.62, hip: .85, torso: [-.1, 0, 0], head: [-.25, 0, 0], aL: [-2.6, 0, .8], aR: [-2.4, 0, -.9], lL: [-.5, 0, 0], sL: .6, lR: [-.2, 0, 0], sR: .3 },
    { t: 1.7, back: 1.92, rx: -1.56, hip: .85, torso: [-.1, 0, 0], head: [-.25, 0, 0], aL: [-2.6, 0, .8], aR: [-2.4, 0, -.9], lL: [-.5, 0, 0], sL: .6, lR: [-.2, 0, 0], sR: .3 }),
};
export const DEATHS = ['crumple', 'spin', 'stagger'];
const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3); };
// Pose a rig from a move at time t. Returns the root's tilt, spin and step back.
export function playKeys(rig, ks, t) {
  t = clamp(t, 0, ks.end); let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++; const a = ks[i], b = ks[i + 1], p = ks[Math.max(0, i - 1)], q = ks[Math.min(ks.length - 1, i + 2)], u = clamp((t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1);
  const f = n => cr(p[n], a[n], b[n], q[n], u), v = n => [0, 1, 2].map(k => cr(p[n][k], a[n][k], b[n][k], q[n][k], u));
  rig.pose('torso', ...v('torso')); rig.pose('head', ...v('head')); rig.pose('armL', ...v('aL')); rig.pose('armR', ...v('aR')); rig.pose('foreL', f('fL')); rig.pose('foreR', f('fR')); rig.pose('legL', ...v('lL')); rig.pose('legR', ...v('lR')); rig.pose('shinL', f('sL')); rig.pose('shinR', f('sR')); rig.pose('hip', 0, 0, 0);
  rig.j.hip.position.y = rig.j.hip.userData.y * f('hip'); return { rx: f('rx'), yaw: f('yaw'), back: f('back') };
}
// The three-hit combo, as poses over time. The Hel-touched Wanderer uses the same poses.
export function poseSwing(g, n, t, wind, total) {
  const a = clamp(t / wind, 0, 1), b = clamp((t - wind * .75) / .12, 0, 1), o = 1 - (1 - b) ** 3, end = smooth(total * .62, total, t);
  if (n === 0) { const y = lerp(-1.5, 1.25, o) * (1 - end); g.pose('torso', .18, lerp(-.75 * a, .75, o) * (1 - end), 0); g.pose('armR', -1.45 + end * 1.2, y, -.1); g.pose('foreR', -.25 * (1 - o) - .1); g.pose('hand', 1.45 - end * .9); g.pose('armL', .5, 0, .6); }
  if (n === 1) { const y = lerp(1.25, -1.6, o) * (1 - end); g.pose('torso', .15, lerp(.8 * a, -.7, o) * (1 - end), 0); g.pose('armR', -1.5 + end * 1.2, y, 0); g.pose('foreR', -.5 * (1 - o) - .08); g.pose('hand', 1.5 - end * .9); g.pose('armL', -.3, 0, .8); }
  if (n === 2) { g.pose('torso', lerp(-.35 * a, .62, o) * (1 - end), 0, 0); const x = lerp(-2.95, -.7, o); g.pose('armR', x + end * .5, 0, .12); g.pose('armL', x + end * .5, 0, -.12); g.pose('foreR', -.3); g.pose('foreL', -.35); g.pose('hand', 1.15 - end * .6); }
  if (n === 3) { const x = lerp(-.1, -2.75, o); g.pose('torso', lerp(.75 * a, -.25, o) * (1 - end), lerp(-.6 * a, .45, o) * (1 - end), 0); g.pose('armR', x + end * 2, lerp(-.5, .2, o), -.1); g.pose('foreR', -.2); g.pose('hand', 1.5 - end); g.pose('armL', .6, 0, .7); }
  g.pose('legL', -.6, 0, .08); g.pose('shinL', .5); g.pose('legR', .5, 0, -.08); g.pose('shinR', .35); g.j.hip.position.y = g.j.hip.userData.y - .09 * (1 - end);
}
const tuck = (g, up) => { g.pose('legL', up ? -1.25 : -.55, 0, .1); g.pose('shinL', up ? 1.7 : .7); g.pose('legR', up ? -.35 : .25, 0, -.1); g.pose('shinR', up ? 1.25 : .55); };
export function poseAir(g, vy) { const k = clamp(vy / 8, -1, 1); tuck(g, k > -.1); g.pose('hip', 0); g.pose('torso', .12 + .18 * k, 0, 0); g.pose('head', -.1 * k); g.pose('armL', -.5 - .5 * k, 0, 1.0 - .3 * k); g.pose('foreL', -.5); g.pose('armR', .5 - .4 * k, 0, -1.0 + .3 * k); g.pose('foreR', -.5); g.pose('hand', .6); }
export function poseCrouch(g, t, k) { const s = Math.sin(t); g.pose('hip', .1, s * .1 * k); g.pose('torso', .62, -s * .15 * k); g.pose('head', -.5); g.pose('legL', -1.25 - s * .35 * k, 0, .16); g.pose('shinL', 1.95 + s * .25 * k); g.pose('legR', -.75 + s * .35 * k, 0, -.16); g.pose('shinR', 1.85 - s * .25 * k); g.pose('armL', -.5, 0, .35); g.pose('foreL', -1.1); g.pose('armR', .35, 0, -.5); g.pose('foreR', -.7); g.pose('hand', .5); g.j.hip.position.y = g.j.hip.userData.y - .37; }
export function poseSlide(g) { const H = g.j.hip; H.position.y = H.userData.y - .56; g.pose('hip', -.35); g.pose('torso', -.1, .3); g.pose('head', .25); g.pose('legL', -1.15, 0, .05); g.pose('shinL', .12); g.pose('legR', -.75, 0, -.2); g.pose('shinR', 2); g.pose('armL', .9, 0, .7); g.pose('foreL', -.3); g.pose('armR', .5, 0, -1); g.pose('hand', .9); }
export function posePlunge(g, up) { tuck(g, true); g.pose('torso', up ? -.4 : .55); g.pose('armR', up ? -2.9 : -1.25, 0, .22); g.pose('armL', up ? -2.9 : -1.25, 0, -.22); g.pose('foreR', -.3); g.pose('foreL', -.3); g.pose('hand', up ? .4 : 2.5); g.pose('head', .2); }
export function poseLand(g) { poseCrouch(g, 0, 0); g.pose('torso', .95); g.pose('armR', -.9, 0, .1); g.pose('armL', -.9, 0, -.1); g.pose('hand', 1.6); }
export function poseBall(g) { for (const n of ['L', 'R']) { g.pose('leg' + n, -1.7); g.pose('shin' + n, 2); g.pose('arm' + n, -1.2); } g.pose('torso', .9); g.pose('head', .5); }
export function poseCast(g, back) { const u = back ? -.2 : 1; g.pose('armL', -1.5 * u, -.15, 0); g.pose('foreL', -.08); g.pose('torso', .12, -.45 * u); }
export class Player {
  constructor(game) {
    this.g = game; this.rig = hero(); game.scene.add(this.rig.root); this.cape = new Cape(this.rig, game.scene); this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.safe = new THREE.Vector3(); this.yaw = PI; this.lean = 0;
    this.hp = this.max = P.hp; this.sword = false; this.spells = { push: false, dash: false, fire: false }; this.cd = { push: 0, dash: 0, fire: 0 }; this.state = 'move'; this.t = 0; this.combo = 0; this.buf = null; this.inv = 0; this.cycle = 0; this.vy = 0; this.grounded = true; this.airT = 0; this.airHits = 0; this.step = 0; this.C = P.combo[0]; this.knock = new THREE.Vector3(); this.y0 = 0; this.rig.sword.visible = false;
  }
  // Which wanderer you play. Swaps the model and cape in place.
  setBody(female) { if (!!female === !!this.female && this.rig) return; const old = this.rig, keep = old.sword.visible; old.root.removeFromParent(); old.root.traverse(o => o.geometry?.dispose()); this.cape.mesh.removeFromParent(); this.cape.mesh.geometry.dispose();
    this.female = !!female; this.rig = hero(false, this.female); this.rig.sword.visible = keep; this.g.scene.add(this.rig.root); this.cape = new Cape(this.rig, this.g.scene); this.cape.first = true; }
  place(x, z, yaw) { this.pos.set(x, groundAt(x, z), z); this.safe.copy(this.pos); (this.prevSafe ??= new THREE.Vector3()).copy(this.pos); this.safeT = 0; this.yaw = yaw; this.vel.set(0, 0, 0); this.knock.set(0, 0, 0); this.s = undefined; this.s = route(x, z).s; this.state = 'move'; this.t = 0; this.vy = 0; this.grounded = true; this.airT = 0; this.airHits = 0; this.buf = null; this.crouch = false; this.cape.first = true; }
  get center() { return (this._c ??= new THREE.Vector3()).copy(this.pos).setY(this.pos.y + (this.low ? .55 : 1.1)); }
  get low() { return this.crouch || this.state === 'slide'; }
  get height() { return Math.max(0, this.pos.y - groundAt(this.pos.x, this.pos.z)); }
  // Returns true only if the hit lands. band: the heights the attack covers.
  hurt(dmg, from, band) {
    const g = this.g; if (this.state === 'dead' || g.mode !== 'play') return false; if (band) { const h = this.height; if (band[0] > h + (this.low ? BODY.crouch : BODY.stand) || band[1] < h) { this.evaded = band; return false; } }
    if (this.inv > 0) { if ((this.state === 'dodge' || this.state === 'airdodge') && this.t < P.perfect.window && !this.perfected) { this.perfected = true; g.perfect(); } return false; }
    this.hp -= dmg; this.inv = P.hurtIframes; g.sound.play('hurt'); g.shake(.4); g.hitstop(.07); g.ui.hurt(); g.fx.burst(this.center, 14, ['#ff5a4a', '#ffd0a0'], { speed: 5 });
    if (from) { this.knock.set(this.pos.x - from.x, 0, this.pos.z - from.z).normalize().multiplyScalar(dmg > 18 ? 12 : 7); } if (this.hp <= 0) { this.hp = 0; this.go_('dead'); g.died(); } else if (dmg > 18) { this.go_('stagger'); this.step = 0; } return true;
  }
  aimTarget(range, arc) { const g = this.g; if (g.lock && g.lock.pos.distanceTo(this.pos) < range + 2) return g.lock; let best = null, bs = 1e9; for (const e of g.enemies) { if (!e.active || e.dead) continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > range) continue; const a = Math.abs(angDiff(this.wish ?? this.yaw, Math.atan2(dx, dz))); if (a > arc) continue; const s = d + a * 2; if (s < bs) { bs = s; best = e; } } return best; }
  face(p) { this.yaw = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  go_(state) { this.state = state; this.t = 0; }
  // ---- the moves. Each one can flow into any other once its hit has landed.
  strike(C, flip, tilt) { this.C = C; this.go_('attack'); this.since = 0; this.landed = false; this.arcF = flip; this.arcT = tilt; const t = this.tgt = this.aimTarget(P.magnet + 1.4, 1.7); if (t) this.face(t.pos); else if (this.wish !== undefined) this.yaw = this.wish; this.g.sound.play(C.heavy || C.pose === 3 ? 'heavy' : 'swing'); }
  attack() {
    if (!this.grounded) { if (this.airHits < 2) { const i = this.airHits++; this.strike(P.air[i], i ? -1 : 1, [.1, i ? -.5 : .5]); this.vy = Math.max(this.vy, 2.2); } else this.plunge(); return; }
    if (this.low) { this.crouch = false; this.strike(P.rise, 1, [.1, PI / 2 - .25]); this.step = 1; return; }
    const i = this.since < P.comboWindow ? (this.step || 0) % 3 : 0; this.strike(P.combo[i], i === 0 ? 1 : -1, i === 2 ? [.15, PI / 2 - .12] : [.1, i ? -.22 : .2]); this.step = i + 1;
  }
  plunge() { this.go_('plunge'); this.vy = 2.5; this.tgt = this.aimTarget(5, 2.5); if (this.tgt) this.face(this.tgt.pos); this.g.sound.play('heavy'); }
  jump() { const leap = this.state === 'dodge' || this.state === 'slide'; if (leap) { const y = this.state === 'dodge' ? this.dyaw : this.yaw; this.vel.set(Math.sin(y) * P.leap, 0, Math.cos(y) * P.leap); this.yaw = y; this.inv = Math.max(this.inv, .12); } this.go_('move'); this.vy = P.jump.speed * (leap ? .94 : 1); this.grounded = false; this.airT = 1; this.airHits = 0; this.airDodged = false; this.cutable = !leap; this.crouch = false; this.squash = -.12; this.g.sound.play('jump'); this.g.fx.burst(this.pos, 8, ['#ffffff', '#d8cbb0'], { speed: 2.6, up: .6, size: .13 }); }
  dodge() { const g = this.g, air = !this.grounded; if (air && this.airDodged) return false; const D = air ? P.airDodge : P.dodge; this.airDodged = air; this.go_(air ? 'airdodge' : 'dodge'); this.perfected = false; this.crouch = false; this.inv = Math.max(this.inv, D.iframes); this.dyaw = this.wish ?? this.yaw + PI; if (this.wish !== undefined && !g.lock) this.yaw = this.wish; if (air) this.vy = Math.max(this.vy, 2.4); g.sound.play('dodge'); g.fx.burst(air ? this.center : this.pos, air ? 12 : 7, air ? ['#cfeaff', '#ffffff'] : ['#ffffff', '#d8cbb0'], { speed: 2.8, up: air ? 0 : 1, size: .13, grav: air ? 0 : 8 }); return true; }
  cast(name) {
    const g = this.g, S = SPELLS[name]; if (!this.spells[name] || this.cd[name] > 0 || this.state === 'stagger' || this.state === 'dead') return; this.cd[name] = S.cooldown; if (!this.grounded) this.vy = Math.max(this.vy, 1.6); this.since = Math.min(this.since, .3); // a spell never drops the combo
    if (name === 'push') { const t = this.aimTarget(9, 1.2); if (t) this.face(t.pos); else this.yaw = g.camYaw; this.go_('cast'); this.castN = 'push'; const p = this.center.clone(); g.sound.play('push'); g.shake(.3); for (let i = 0; i < 3; i++) g.fx.ring(p.clone().add(new THREE.Vector3(Math.sin(this.yaw) * (1 + i * .9), 0, Math.cos(this.yaw) * (1 + i * .9))), this.yaw, '#9be8ff', 1.5 + i * .9, .42 + i * .06); g.fx.burst(p, 26, ['#bff2ff', '#ffffff', '#6fd0ff'], { speed: 15, dir: { x: Math.sin(this.yaw) * 1.4, z: Math.cos(this.yaw) * 1.4 }, spread: .55, grav: 0, life: .45 }); g.pushed(this.pos, this.yaw, S); }
    if (name === 'dash') { const y = this.wish ?? this.yaw; this.yaw = y; this.go_('dash'); this.crouch = false; this.inv = Math.max(this.inv, S.time + .14); this.hitSet = new Set(); this.y0 = this.pos.y; g.sound.play('dash'); g.fx.burst(this.center, 22, ['#c79bff', '#ffffff', '#7a5bff'], { speed: 5, grav: 0 }); }
    if (name === 'fire') { const o = this.center.clone(); let d = g.aimDir(o, S.assist); this.yaw = Math.atan2(d.x, d.z); this.go_('cast'); this.castN = 'fire'; o.addScaledVector(d, .8); g.shoot('player', o, d.multiplyScalar(S.speed), S.dmg); g.sound.play('fire'); }
  }
  act(a) { this.buf = [a, a === 'jump' ? .16 : .24]; }
  // Can the current move be interrupted right now?
  ready(a) {
    const st = this.state, t = this.t, hit = st === 'attack' && t > this.C.windup + .05; if (st === 'move') return true; if (st === 'rise') return false; if (st === 'attack') return a === 'attack' ? t > this.C.cancel : hit || (a === 'dodge' && t < this.C.windup * .6); if (st === 'cast') return t > (a === 'attack' ? .16 : .1); if (st === 'slide') return t > .06;
    if (st === 'dodge') return a === 'jump' ? t > .08 : a === 'dash' || t > P.dodge.time * (a === 'attack' ? .55 : .72); if (st === 'airdodge') return t > P.airDodge.time * .6; if (st === 'land') return a === 'dodge' || a === 'jump' || t > .14; return false;
  }
  update(dt, inp) {
    const g = this.g, rig = this.rig, J = P.jump; this.t += dt; this.inv -= dt; this.crit = Math.max(0, (this.crit || 0) - dt); this.since = (this.since ?? 9) + (this.state === 'attack' ? 0 : dt); for (const k in this.cd) this.cd[k] -= dt; if (this.buf && (this.buf[1] -= dt) < 0) this.buf = null;
    const mag = Math.min(1, Math.hypot(inp.x, inp.y)), cy = g.camYaw; this.wish = mag > .1 ? Math.atan2(Math.sin(cy) * inp.y - Math.cos(cy) * inp.x, Math.cos(cy) * inp.y + Math.sin(cy) * inp.x) : undefined; let vx = 0, vz = 0; const lock = g.lock, held = !!inp.crouch, press = held && !this.heldC; this.heldC = held;
    const go = (sp, y = this.yaw) => { vx = Math.sin(y) * sp; vz = Math.cos(y) * sp; }; this.airT = this.grounded ? 0 : this.airT + dt;
    if (this.buf && this.ready(this.buf[0])) { const a = this.buf[0]; if (a === 'attack') { if (this.sword) { this.buf = null; this.attack(); } } else if (a === 'jump') { if (this.grounded || this.airT < J.coyote) { this.buf = null; this.jump(); } } else if (a === 'dodge') { if (this.dodge()) this.buf = null; } else { this.buf = null; this.cast(a); } }
    if (press && this.ready('crouch')) { if (!this.grounded) { if (this.sword && this.airT > .12) this.plunge(); } else if (Math.hypot(this.vel.x, this.vel.z) > 4.2) { this.go_('slide'); if (this.wish !== undefined) this.yaw = this.wish; g.sound.play('slide'); } }
    this.crouch = held && this.grounded && this.state === 'move'; if (!inp.jump && this.cutable && this.vy > 2 && !this.grounded && this.state === 'move') { this.vy *= J.cut; this.cutable = false; }
    const st = this.state, air = !this.grounded; let snap = 18, k = 22, grav = this.vy > 0 ? J.gravity : J.fallGravity;
    this.sprinting = st === 'move' && !!inp.sprint && mag > .1 && !this.crouch && !lock && (this.sprinting || !air);
    if (st === 'move') { const sp = this.crouch ? P.crouch.speed : lock ? P.lockSpeed : this.sprinting ? P.sprint.speed * mag : P.speed, toLock = lock && Math.atan2(lock.pos.x - this.pos.x, lock.pos.z - this.pos.z), now = Math.hypot(this.vel.x, this.vel.z); k = mag > .1 && now < sp * mag - .3 ? (this.sprinting ? P.sprint.accel : P.accelUp) : P.accel; if (air) { k = J.airControl; if (mag > .1) go(Math.max(P.speed, Math.hypot(this.vel.x, this.vel.z)) * mag, this.wish); else { vx = this.vel.x * .7; vz = this.vel.z * .7; } } else if (mag > .1) go(sp * mag, this.wish); if (lock) this.yaw = dampAng(this.yaw, toLock, 12, dt); else if (mag > .1) this.yaw = dampAng(this.yaw, this.wish, air ? 7 : this.sprinting ? P.sprint.turn : P.turn, dt); }
    if (st === 'rise') { this.inv = Math.max(this.inv, .2); if (this.t > (this.riseFrom < 0 ? MOVES.upBack : MOVES.up).end) this.go_('move'); }
    if (st === 'attack') { const C = this.C; snap = 34; k = 30; const T = this.tgt && !this.tgt.dead ? this.tgt : null; if (this.t < C.windup + .03) { const d = T ? Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z) - T.radius : 9; if (T) { this.yaw = dampAng(this.yaw, Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z), 20, dt); if (d > 1.15) go(Math.min((d - 1.05) / Math.max(.06, C.windup - this.t + .03), 19)); } else go(C.heavy ? 7 : 4.5); } else if (air) go(1.5);
      if (air) grav = this.t < C.total * .8 ? 7 : grav; if (!this.landed && this.t >= C.windup) { this.landed = true; g.fx.slash(this, 1.05, this.arcF, this.arcT, this.crit > 0 ? '#ffe27a' : undefined, this.crit > 0 ? 1.15 : 1); if (g.meleeHit(this, C) && air) this.vy = 3.4; } if (this.t > C.total) { this.go_('move'); this.since = 0; } }
    if (st === 'dodge') { const q = this.t / P.dodge.time; go(P.dodge.speed * (1 - q * .72), this.dyaw); if (q >= 1) this.go_('move'); }
    if (st === 'airdodge') { const q = this.t / P.airDodge.time; go(P.airDodge.speed * (1 - q * .45), this.dyaw); grav = 8; if (q >= 1) this.go_('move'); }
    if (st === 'slide') { const q = this.t / P.slide.time; k = 14; go(P.slide.speed * (1 - q * .62)); if (this.wish !== undefined) this.yaw = dampAng(this.yaw, this.wish, 2.5, dt); if (Math.random() < .5) g.fx.burst(this.pos, 1, ['#ffffff', '#d8cbb0'], { speed: 1.5, up: 1.4, size: .16 }); if (q >= 1 || air) this.go_('move'); }
    if (st === 'plunge') { snap = 30; if (this.t < P.plunge.hang) { grav = 6; const T = this.tgt; if (T && !T.dead) { const d = Math.hypot(T.pos.x - this.pos.x, T.pos.z - this.pos.z); go(Math.min(d * 5, 9)); } } else { this.vy = -P.plunge.speed; grav = 0; } }
    if (st === 'land' && this.t > P.plunge.recover) this.go_('move');
    if (st === 'dash') { k = 60; go(SPELLS.dash.speed); for (const e of g.enemies) if (e.active && !e.dead && !this.hitSet.has(e) && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < 1.6) { this.hitSet.add(e); e.hurt(SPELLS.dash.dmg, this.pos, 2); } g.fx.burst(this.center, 3, ['#c79bff', '#7a5bff', '#fff'], { speed: 1.2, grav: 0, life: .5, size: .22 }); if (this.t > SPELLS.dash.time) { this.go_('move'); vx *= .12; vz *= .12; this.vy = 0; this.airDodged = false; g.fx.burst(this.center, 12, ['#c79bff', '#ffffff'], { speed: 4, grav: 0 }); } }
    if (st === 'cast') { if (air) { grav = 9; vx = this.vel.x * .9; vz = this.vel.z * .9; } if (this.t > .3) this.go_('move'); } if (st === 'stagger' && this.t > .5) this.go_('move');
    this.vel.x = damp(this.vel.x, vx, k, dt); this.vel.z = damp(this.vel.z, vz, k, dt); const wet = this.pos.y < -.15 && st === 'move' && !air ? .84 : 1, ox = this.pos.x, oz = this.pos.z;
    if (st !== 'dead' && st !== 'sleep') { this.pos.x += (this.vel.x * wet + this.knock.x) * dt; this.pos.z += (this.vel.z * wet + this.knock.z) * dt; } this.knock.multiplyScalar(Math.exp(-7 * dt)); confine(this, g, .4);
    // ---- height
    const gy = groundAt(this.pos.x, this.pos.z), hz = hazardAt(this.pos.x, this.pos.z); if (st === 'dash') { this.pos.y = Math.max(gy, damp(this.pos.y, this.y0 + .25, 20, dt)); this.grounded = this.pos.y <= gy + .05; this.vy = 0; }
    else if (this.grounded) { if (this.pos.y - gy > .45) { this.grounded = false; this.vy = 0; } else this.pos.y = damp(this.pos.y, gy, 26, dt); }
    else { this.vy = Math.max(this.vy - grav * dt, -32); this.pos.y += this.vy * dt; if (this.pos.y <= gy) { const v = -this.vy; this.pos.y = gy; this.vy = 0; this.grounded = true; this.airHits = 0; this.airDodged = false; if (this.state === 'plunge') { this.go_('land'); this.squash = .3; g.plungeHit(this, P.plunge); } else if (!hz && v > 3) { this.squash = Math.min(.26, v * .022); g.sound.play('land', clamp(v / 12, .3, 1)); g.fx.burst(this.pos, 8, ['#ffffff', '#d8cbb0'], { speed: 2.8, up: .5, size: .13 }); } } }
    if (hz && st !== 'dash' && st !== 'dead' && this.pos.y < hz.level - .9) g.fellIn(hz); else if (!hz && this.state === 'move' && this.grounded) { this.safeT = (this.safeT || 0) + dt; if (this.safeT > .25) { this.safeT = 0; this.safe.copy(this.prevSafe || this.pos); (this.prevSafe ??= new THREE.Vector3()).copy(this.pos); } }
    this.animate(dt, snap, ox, oz, gy);
  }
  animate(dt, snap, ox, oz, gy) {
    const g = this.g, rig = this.rig, st = this.state, air = !this.grounded, sp = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-4), run = clamp(sp / P.speed, 0, 1), before = this.cycle; this.sprintK = damp(this.sprintK || 0, this.sprinting && !air ? clamp((sp - P.speed) / (P.sprint.speed - P.speed), 0, 1) : 0, 6, dt);
    // feet plant: the cycle advances with distance covered, one stride per step
    if (st === 'move' && !air && !this.crouch) this.cycle += sp * dt / (1.3 + .55 * this.sprintK) * PI + dt * 1.5 * (1 - run); else this.cycle += dt * (4 + run * 8.2);
    if (st === 'move' && !air && run > .4 && Math.floor(before / PI) !== Math.floor(this.cycle / PI)) { g.sound.play(this.pos.y < -.1 ? 'splash' : 'step', this.crouch ? .4 : 1 + .3 * this.sprintK); const side = Math.floor(this.cycle / PI) % 2 ? 1 : -1, fx = this.pos.x + Math.cos(this.yaw) * .14 * side, fz = this.pos.z - Math.sin(this.yaw) * .14 * side; if (this.pos.y > -.1) g.fx.burst((this._foot ??= new THREE.Vector3()).set(fx, this.pos.y + .05, fz), this.sprintK > .5 ? 4 : 2, ['#ffffff', '#d8cbb0'], { speed: 1 + this.sprintK, up: .5, size: .12 + .05 * this.sprintK, life: .4 }); this.squash = Math.max(this.squash || 0, .018 + .02 * this.sprintK); }
    // weight: lean into a start, sit back into a stop, skid when braking from a run
    const acc = (sp - (this.spPrev ?? sp)) / Math.max(dt, 1e-3); this.spPrev = sp; this.accK = damp(this.accK || 0, st === 'move' && !air ? clamp(acc * .016, -.2, .16) : 0, 9, dt); if (st === 'move' && !air && acc < -25 && sp > 4.5 && !this.skidT) { this.skidT = .35; g.fx.burst(this.pos, 6, ['#ffffff', '#d8cbb0'], { speed: 2.2, up: .6, size: .15, life: .45 }); } this.skidT = Math.max(0, (this.skidT || 0) - dt);
    if (st === 'attack') { poseSwing(rig, this.C.pose, this.t, this.C.windup, this.C.total); if (air) tuck(rig, true); } else { poseRun(rig, this.cycle, st === 'move' && !air ? run : 0, this.sword, this.sprintK); if (air && st !== 'dash') poseAir(rig, this.vy); else if (this.crouch) { poseCrouch(rig, this.cycle * 1.1, clamp(sp / P.crouch.speed, 0, 1)); snap = 16; } }
    let rx = 0, ry = 0; const H = rig.j.hip;
    if (st === 'dodge' || st === 'airdodge') { const q = clamp(this.t / (st === 'dodge' ? P.dodge : P.airDodge).time, 0, 1); rx = smooth(0, .92, q) * PI * 2 * (Math.cos(angDiff(this.yaw, this.dyaw)) < -.3 ? -1 : 1); poseBall(rig); snap = 30; }
    if (st === 'slide') { poseSlide(rig); snap = 24; }
    if (st === 'plunge') { const u = this.t < P.plunge.hang; posePlunge(rig, u); if (!u) g.fx.burst(this.center, 2, ['#cfeaff', '#ffffff'], { speed: .6, grav: 0, size: .2, life: .3 }); }
    if (st === 'land') { poseLand(rig); snap = 34; }
    if (st === 'dash') { rig.pose('torso', .95); rig.pose('legL', .9); rig.pose('legR', .4); rig.pose('armL', 1, 0, .3); rig.pose('armR', 1, 0, -.3); }
    if (st === 'cast') { poseCast(rig, this.castN === 'push' && this.t < .05); snap = 30; } if (st === 'stagger') { rig.pose('torso', -.5, .3); rig.pose('head', .5); rig.pose('armL', -.6, 0, .9); rig.pose('armR', -.5, 0, -.9); }
    if (st === 'sleep') { rx = -PI / 2 * (this.sleepK ?? 1); ry = .16; for (const n of ['L', 'R']) { rig.pose('arm' + n, -.1, 0, n === 'L' ? .9 : -.8); rig.pose('leg' + n, n === 'L' ? -.4 : -.05); rig.pose('shin' + n, .5); } }
    let spin = 0, back = 0;
    if (st === 'dead' || st === 'rise') { const ks = st === 'dead' ? MOVES[this.deathKind ??= DEATHS[Math.random() * DEATHS.length | 0]] : this.riseFrom < 0 ? MOVES.upBack : MOVES.up, m = playKeys(rig, ks, this.t); rx = m.rx; ry = .01; spin = m.yaw; back = m.back; snap = 13;
      if (st === 'dead' && !this.thud && Math.abs(rx) > 1.4) { this.thud = true; g.fx.burst(this.pos, 12, ['#ffffff', '#d8cbb0'], { speed: 2.5, up: .7, size: .16 }); g.sound.play('land', .7); g.shake(.12); } }
    if (st !== 'dead') { this.thud = false; this.deathKind = null; }
    rig.ease(dt, snap); this.squash = damp(this.squash || 0, 0, 11, dt); this.hipY = damp(this.hipY ?? H.position.y, H.position.y, 24, dt); H.position.y = this.hipY; rig.root.scale.set(1 + this.squash * .45, 1 - this.squash, 1 + this.squash * .45);
    const turn = angDiff(this.py ?? this.yaw, this.yaw) / Math.max(dt, .001); this.py = this.yaw; this.lean = damp(this.lean, st === 'move' && !air ? clamp(turn * .035, -.22, .22) * run : 0, 8, dt); rig.root.position.copy(this.pos); rig.root.rotation.set(0, this.yaw, 0, 'YXZ'); if (st === 'dodge' || st === 'airdodge') { rig.root.rotation.set(rx, this.yaw, 0, 'YXZ'); rig.root.position.y += .75 - Math.cos(rx) * .75; const l = Math.sin(rx) * -.75; rig.root.position.x += Math.sin(this.yaw) * l; rig.root.position.z += Math.cos(this.yaw) * l; } else if (rx || spin || back) { rig.root.rotation.set(rx, this.yaw + spin, 0, 'YXZ'); rig.root.position.y += ry; rig.root.position.x -= Math.sin(this.yaw) * back; rig.root.position.z -= Math.cos(this.yaw) * back; } else { rig.root.rotation.z = -this.lean; rig.root.rotation.x = this.accK || 0; }
    // a soft pulse while invulnerable, rather than blinking the model on and off
    rig.flash(this.crit > 0 ? .1 + .08 * Math.sin(this.t * 22) : this.inv > 0 && st === 'move' ? .12 + .1 * Math.sin(this.t * 12) : 0); rig.root.visible = this.cape.mesh.visible = true; if (st === 'dash') rig.root.visible = this.cape.mesh.visible = false; if ((st === 'rise' || st === 'dead') && Math.abs(rig.root.rotation.x) > .95) this.cape.mesh.visible = false; this.cape.update(dt, this.yaw, this.pos, g.world.time, gy);
  }
}
