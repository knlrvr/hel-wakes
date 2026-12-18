// The thing in the crater. It circles until you come too close.
import * as THREE from 'three';
import { wyvern } from './models.js';
import { CRATER } from './level.js';
import { damp, smooth, lerp, angDiff } from './util.js';
const PI = Math.PI, A = new THREE.Vector3(), O = new THREE.Object3D();
export class Guardian {
  constructor(game) { this.g = game; this.rig = wyvern(); this.rig.root.scale.setScalar(1.65); game.scene.add(this.rig.root); this.a = 2.2; this.mode = 'circle'; this.t = 0; this.f = 0; this.jaw = 0; this.q = new THREE.Quaternion(); this.rig.root.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); this.update(.016); }
  notice() { this.mode = 'notice'; this.t = 0; this.from = this.rig.root.position.clone(); this.fq = this.rig.root.quaternion.clone(); this.hover = new THREE.Vector3(CRATER.x + 2, 51, -636); }
  headWorld(v) { return this.rig.j.head.getWorldPosition(v); }
  update(dt) {
    const { rig } = this, r = rig.root, g = this.g, t = (this.t += dt), J = rig.want, p = rig.pose.bind(rig);
    if (this.mode === 'circle') {
      this.a -= dt * .235; const R = 46, y = 42 + Math.sin(this.a * 2 + 1) * 7, glide = smooth(-.2, .5, Math.sin(t * .42)); r.position.set(CRATER.x + Math.cos(this.a) * R, y, CRATER.z + Math.sin(this.a) * R); const yaw = Math.atan2(Math.sin(this.a), -Math.cos(this.a)); r.rotation.set(-Math.cos(this.a * 2 + 1) * -.12, yaw, 0, 'YXZ'); r.rotateZ(.5); // banks into the turn
      const was = Math.sin(this.f); this.f += dt * lerp(2.9, .7, glide); const s = Math.sin(this.f), k = lerp(.62, .12, glide); if (was < .95 && s >= .95 && glide < .5 && g.player?.s > 600) g.sound.play('flap', .45); for (const n of ['L', 'R']) { p('up' + n, 0, 0, s * k + .12); p('hd' + n, 0, 0, Math.sin(this.f - .9) * k * .85 - .16); p('leg' + n, 1.1 + .1 * s); p('foot' + n, .5); }
      for (let i = 0; i < 7; i++) p('n' + i, (i < 3 ? -.09 : .1) + Math.sin(t * .8 - i * .5) * .035, -.075 + Math.sin(t * .5 - i * .4) * .03); p('head', .12, Math.sin(t * .37) * .35); for (let i = 0; i < 11; i++) p('t' + i, Math.sin(t * 1.1 - i * .45) * .055, .06 + Math.sin(t * .8 - i * .5) * .05); p('jaw', .12 + .05 * Math.sin(t)); rig.ease(dt, 6); return;
    }
    const me = A.copy(g.player.pos); me.y += 1.5; const k = smooth(0, 2.4, t); r.position.lerpVectors(this.from, this.hover, k); const bob = Math.sin(this.f) * 1.3 * k; r.position.y += bob; O.position.copy(r.position); O.lookAt(me); const yaw = new THREE.Euler().setFromQuaternion(O.quaternion, 'YXZ').y, up = smooth(1.2, 3, t) * .72; this.q.setFromEuler(new THREE.Euler(-up, yaw, 0, 'YXZ')); r.quaternion.copy(this.fq).slerp(this.q, smooth(0, 2, t));
    const roar = smooth(5.7, 6.2, t) * (1 - smooth(8.4, 8.7, t)), lunge = smooth(8.7, 9.95, t), fl = 3.4; this.f += dt * fl * (1 - roar * .6); const s = Math.sin(this.f);
    for (const n of ['L', 'R']) { p('up' + n, 0, -.1 * k, lerp(s * .6 + .1, .42 + s * .07, roar)); p('hd' + n, 0, 0, lerp(Math.sin(this.f - .9) * .5 - .1, .1 + s * .05, roar)); p('leg' + n, lerp(.5, -.5, lunge) + s * .05); p('foot' + n, .4); } const bend = up + (lerp(.1, .3, roar));
    for (let i = 0; i < 7; i++) p('n' + i, (i < 3 ? -.2 : .15) * k + bend / 7 + Math.sin(t * 1.1 - i * .6) * .025, Math.sin(t * .6 - i * .5) * .03); const tilt = t > 2.6 && t < 5 ? Math.sin((t - 2.6) * 1.5) * .22 : 0; p('head', -.02 - roar * .1, 0, tilt); for (let i = 0; i < 11; i++) p('t' + i, .09 + Math.sin(t * 1.3 - i * .45) * .06, Math.sin(t - i * .5) * .08); p('jaw', .08 + roar * .78 + lunge * .85 + (roar ? Math.sin(t * 31) * .025 : 0)); rig.glow = 1 + smooth(2.8, 4.2, t) * 1.1 + roar * 1.2; rig.ease(dt, t > 5.6 ? 11 : 5);
    if (lunge > 0) { const c = g.camera.position, h = this.headWorld(new THREE.Vector3()).sub(r.position); const goal = c.clone().sub(h); goal.y += 0; r.position.lerp(goal, lunge ** 2.2 * .965); }
  }
}
