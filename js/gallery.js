// A turntable for looking at the cast up close.
import * as THREE from 'three';
import { hero, wanderer, skeleton, imp, draugr, ghost, wyvern, Cape } from './models.js';
import { loft } from './shapes.js';
import { Bag, paint, shared, damp, smooth } from './util.js';
import { Enemy } from './enemies.js';
import { poseRun, poseSwing } from './player.js';
const PI = Math.PI;
const CAST = [
  { name: 'The wanderer (him)', make: () => hero(), kind: 'hero', h: 1.05, d: 5.4 }, { name: 'The wanderer (her)', make: () => hero(false, true), kind: 'hero', h: 1.0, d: 5.2 }, { name: 'Skeleton', make: () => skeleton(5, 0), kind: 'skeleton', h: .9, d: 4.8 }, { name: 'Bone-masked imp', make: () => imp(1), kind: 'imp', h: .72, d: 4.2 }, { name: 'Red imp', make: () => imp(4), kind: 'imp', h: .72, d: 4.2 },
  { name: 'Draugr', make: () => draugr(1), kind: 'draugr', h: 1.3, d: 7 }, { name: 'Ember draugr', make: () => draugr(2, true), kind: 'draugr', h: 1.3, d: 7 }, { name: 'Hungry ghost', make: () => ghost(1), kind: 'ghost', h: 2, d: 8.6 },
  { name: 'Hel-touched Wanderer', make: wanderer, kind: 'hero', h: 1.15, d: 6 }, { name: 'The guardian', make: wyvern, kind: 'wyvern', h: 3, d: 64, up: 9 },
];
const HIT = { imp: [.42, .6], draugr: [.85, .95], ghost: [.75, .5], skeleton: [.55, .7] };
export class Gallery {
  constructor(g) {
    this.g = g; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#4b3a68'); s.fog = new THREE.Fog('#4b3a68', 9, 30); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 400); this.i = 0; this.yaw = .5; this.pitch = .12; this.zoom = 1;
    s.add(new THREE.HemisphereLight('#d9ccff', '#6b4a5e', 1.5)); const k = this.key = new THREE.DirectionalLight('#ffe6c4', 2.7); k.position.set(4, 7, 6); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -.0005; k.shadow.normalBias = .03; const b = new THREE.DirectionalLight('#8fb4ff', 1.3); b.position.set(-5, 4, -6); s.add(k, b);
    const p = new Bag(), c = ['#8b76ad', '#5a4780']; p.add(loft([[-.5, 1.75, 1.75], [-.12, 1.75, 1.75], [0, 1.62, 1.62]], 12), c); p.add(loft([[-.9, 2.3, 2.3], [-.5, 2.3, 2.3], [-.4, 2.15, 2.15]], 12), c); this.mat = paint({ rim: .2 }); this.plinth = p.mesh(this.mat); const f = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshLambertMaterial({ color: '#66528c' })); f.rotation.x = -PI / 2; f.position.y = -.9; f.receiveShadow = true; this.floor = f; s.add(this.plinth, f);
  }
  open() { this.rim = shared.uRim.value.clone(); this.show(this.i); }
  close() { this.clear(); shared.uRim.value.copy(this.rim); }
  clear() { if (!this.rig) return; this.rig.root.removeFromParent(); this.rig.root.traverse(o => o.geometry?.dispose()); this.cape?.dispose(); this.rig = this.cape = null; }
  show(i) {
    this.clear(); this.i = (i + CAST.length) % CAST.length; const c = this.c = CAST[this.i], r = this.rig = c.make(), big = c.kind === 'wyvern'; this.scene.add(r.root); if (c.kind === 'hero') this.cape = new Cape(r, this.scene); this.t = 0; this.zoom = 1; this.plinth.visible = this.floor.visible = !big; this.scene.fog.near = big ? 300 : 9; this.scene.fog.far = big ? 600 : 30; r.root.position.y = big ? 5 : 0;
    const q = this.key.shadow.camera, w = big ? 36 : 4; q.left = q.bottom = -w; q.right = q.top = w; q.near = .1; q.far = big ? 160 : 26; q.updateProjectionMatrix(); this.key.position.set(4, 7, 6).multiplyScalar(big ? 8 : 1); r.root.traverse(o => { if (big) o.castShadow = o.receiveShadow = true; }); this.fake = { rig: r, kind: c.kind, state: 'chase', awake: true, cycle: 0, sp: 0, speed: 1, stun: 0, fly: .5, t: 0, windup: HIT[c.kind]?.[0] }; this.g.ui.model(c.name);
  }
  update(dt) {
    const { c, rig: r, cam } = this, t = (this.t += dt); shared.uRim.value.set('#cdbcff'); if (!this.drag) this.yaw += dt * .22; const loop = t % 5.2 - 3;
    if (c.kind === 'hero') { const n = Math.floor(t / 5.2) % 3; if (loop > 0 && loop < .75) poseSwing(r, n, loop, .2, .75); else poseRun(r, t * 4, 0, true); r.ease(dt, 16); this.cape.update(dt, 0, r.root.position, t, 0); }
    else if (c.kind === 'wyvern') { const s = Math.sin(t * 1.5), q = smooth(0, .6, loop) * (1 - smooth(1.5, 2.1, loop)); for (const n of ['L', 'R']) { r.pose('up' + n, 0, 0, .25 + s * .32); r.pose('hd' + n, 0, 0, Math.sin(t * 1.5 - .9) * .28 - .12); r.pose('leg' + n, .4); r.pose('foot' + n, .3); } for (let i = 0; i < 7; i++) r.pose('n' + i, (i < 3 ? -.24 : .2) - q * .03, Math.sin(t * .6 - i * .5) * .05); for (let i = 0; i < 11; i++) r.pose('t' + i, -.03 + Math.sin(t - i * .45) * .03, Math.sin(t * .8 - i * .5) * .08); r.pose('head', .1 - q * .15); r.pose('jaw', .1 + q * .7); r.j.body.position.y = -s * .8; r.ease(dt, 6); }
    else { const f = this.fake, [w, e] = HIT[c.kind]; if (loop > 0 && loop < w) { f.state = 'windup'; f.t = loop; } else if (loop >= w && loop < w + e) { f.state = 'recover'; f.t = loop - w; } else { f.state = 'chase'; f.t = 0; } Enemy.prototype.anim.call(f, dt, 5); if (c.kind === 'ghost') r.root.position.y = f.fly * .35; }
    const d = c.d * this.zoom * 1.1, h = c.h + (c.up || 0) * .3 - d * .055, x = innerWidth / innerHeight < 1.2 ? 1.5 : 1; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(Math.sin(this.yaw) * Math.cos(this.pitch) * d * x, h + Math.sin(this.pitch) * d * x, Math.cos(this.yaw) * Math.cos(this.pitch) * d * x); cam.lookAt(0, h, 0);
  }
}
