import * as THREE from 'three';
import { SPELLS, PLAYER } from './tuning.js';
const $ = i => document.getElementById(i), v = new THREE.Vector3();
export class UI {
  constructor(g) { this.g = g; this.hintT = 0; }
  title(save) { $('boot').remove(); $('menu').hidden = false; $('cont').hidden = !save; $('start').textContent = save ? 'Start over' : 'Wake up'; $('start').classList.toggle('quiet', !!save); $('start').onclick = () => this.g.begin(null); $('cont').onclick = () => this.g.begin(save); $('look').onclick = () => this.g.gallery(true); const who = f => { this.g.player.setBody(f); try { localStorage.setItem('hel-wakes-who', f ? 'her' : 'him'); } catch { } $('him').setAttribute('aria-pressed', !f); $('her').setAttribute('aria-pressed', f); }; $('him').onclick = () => who(false); $('her').onclick = () => who(true); who(!!this.g.player.female); $('back').onclick = () => this.g.gallery(false); $('prev').onclick = () => this.g.gal.show(this.g.gal.i - 1); $('next').onclick = () => this.g.gal.show(this.g.gal.i + 1); $('resume').onclick = () => this.g.resume(); $('again').onclick = () => location.reload(); $('restart').onclick = () => { this.g.clearSave(); location.reload(); }; $('vol').oninput = e => this.g.sound.setVol(e.target.value / 100); $('sens').oninput = e => { this.g.sens = e.target.value / 100; }; if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) $('touch').hidden = false; this.fade(0, 1.6); }
  gallery(on) { $('menu').hidden = on; $('models').hidden = !on; $('vig').hidden = on; document.body.classList.toggle('turn', on); if (on) $('next').focus(); else $('look').focus(); } model(n) { $('mname').textContent = n; }
  begin(save) { $('menu').hidden = true; document.activeElement?.blur(); $('lids').className = save ? '' : 'wake'; setTimeout(() => { $('hud').classList.add('on'); }, save ? 200 : 4200); }
  hide(b) { $('hud').classList.toggle('on', !b); }
  pause(b) { $('paused').hidden = !b; if (b) $('resume').focus(); else document.activeElement?.blur(); }
  fade(to, d) { const f = $('fade'); f.style.transition = `opacity ${d}s`; f.style.opacity = to; } black() { this.fade(1, 0); } blink() { this.black(); requestAnimationFrame(() => requestAnimationFrame(() => this.fade(0, .5))); }
  bars(b) { document.body.classList.toggle('bars', b); this.hide(b); }
  hurt() { const h = $('hurt'); h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }
  hint(a, b = '') { $('hint').innerHTML = (a ? `<p>${a}</p>` : '') + (b ? `<p class="keys">${b}</p>` : ''); $('hint').classList.toggle('on', !!(a || b)); this.hintT = b ? 8 : 5; }
  gain(n, d, c) { $('gain').innerHTML = `<h2 style="color:${c}">${n}</h2><p>${d}</p>`; $('gain').classList.add('on'); clearTimeout(this.gt); this.gt = setTimeout(() => $('gain').classList.remove('on'), 5200); }
  read(t) { if (t) $('read').textContent = t; $('read').classList.toggle('on', !!t); }
  prompt(t) { if (t === this.pt) return; this.pt = t; if (t) $('what').textContent = t; $('prompt').classList.toggle('on', !!t); }
  region(n) { const r = $('region'); r.textContent = n; r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); }
  spells(p) { for (const k in p.spells) $('s-' + k).hidden = !p.spells[k]; }
  finale() { $('finale').hidden = false; }
  end(s) { $('finale').classList.add('up'); const m = Math.floor(s.time / 60), x = String(Math.floor(s.time % 60)).padStart(2, '0'); $('score').textContent = `You walked for ${m}:${x}, put down ${s.kills} of its dead, fell ${s.deaths} time${s.deaths === 1 ? '' : 's'}, and landed ${s.perfect || 0} perfect dodge${s.perfect === 1 ? '' : 's'}.`; $('card').hidden = false; $('again').focus(); }
  frame(dt) {
    const g = this.g, p = g.player; $('hp').style.transform = `scaleX(${p.hp / PLAYER.hp})`; this.lag = Math.max(p.hp, (this.lag ?? p.hp) - dt * 35); $('lag').style.transform = `scaleX(${this.lag / PLAYER.hp})`; const w = g.enemies.find(e => e.kind === 'wanderer' && e.awake && !e.dead && e.pos.distanceTo(p.pos) < 30); $('foe').classList.toggle('on', !!w); if (w) $('foehp').style.transform = `scaleX(${Math.max(0, w.hp / w.max)})`; for (const k in SPELLS) $('s-' + k).style.setProperty('--cd', Math.max(0, p.cd[k] / SPELLS[k].cooldown)); $('dot').hidden = !p.spells.fire || g.mode !== 'play' || !!g.lock;
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) $('hint').classList.remove('on'); const L = $('lock'), l = g.lock; L.hidden = !l; if (l) { v.copy(l.center).project(g.camera); L.style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px,${(-v.y * .5 + .5) * innerHeight}px)`; $('lhp').style.transform = `scaleX(${Math.max(0, l.hp / l.max)})`; L.style.opacity = v.z < 1 ? 1 : 0; }
  }
}
