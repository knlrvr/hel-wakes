// A bot plays the whole demo through the real game loop, without rendering, and must reach the ending.
// Run it after changing tuning.js, level.js or any combat code.
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const three = fileURLToPath(new URL('../node_modules/three/', import.meta.url));

// skill: chance that the bot reacts to a telegraphed attack.
const bot = async (skill)=>{const U=await import('/js/util.js');const L=await import('/js/level.js');const g=hel,p=g.player;g.ui.begin(null);g.mode='play';g.sens=1;g.swapLock=()=>{};
const log=[];let T=0,lastS=0,stuck=0,mark={},dt=1/60,rnd=Math.random;const K=g.keys;const R={};
const press=(wx,wz)=>{const y=Math.atan2(wx,wz);g.camYaw=y;K.add('u')};let nextAct=0,deaths=0,maxS=0,hits=0,hp=p.hp;
while(T<2400&&g.mode!=='reveal'){T+=dt;K.clear();
 if(g.mode==='play'){
  if(p.hp<hp)hits++;hp=p.hp; const w=g.world;
  let goal=null;const es=g.enemies.filter(e=>!e.dead&&e.active&&g.canReach(e)).map(e=>[Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z),e]).sort((a,b)=>a[0]-b[0]);
  const foe=es.find(([d,e])=>e.awake&&d<30)|| (es[0]&&es[0][0]<12?es[0]:null) || (!p.sword?null:es.find(([d,e])=>e.tag==='meadow'&&p.s>e.s-5));
  g.lock=null;
  if(!p.sword&&Math.abs(p.s-U.S(L.SWORD.at))<14){goal=w.swordAt;}
  if(g.usable)g.use();
  const sh=w.shrines.find(o=>!o.taken&&Math.abs(o.s-p.s)<22);if(sh&&!foe)goal=sh;
  if(foe&&p.sword){const[d,e]=foe;goal=e.pos;T>nextAct&&(()=>{
     const threat=es.find(([q,x])=>x.state==='windup'&&x.t>x.windup*.6&&q<x.range+1&&x.kind!=='ghost');const wv=(g.waves||[]).find(q=>!q.hit&&Math.abs(Math.hypot(p.pos.x-q.m.position.x,p.pos.z-q.m.position.z)-q.r)<2.2);const ball=g.shots.find(s=>s.side==='enemy'&&s.pos.distanceTo(p.center)<5);
     if(ball&&p.spells.push&&p.cd.push<0&&rnd()<skill){p.act('push');nextAct=T+.2}
     else if(wv&&p.grounded&&rnd()<skill){p.act('jump');nextAct=T+.3}
     else if((threat||ball)&&rnd()<skill){p.act('dodge');nextAct=T+.45}
     else if(threat){nextAct=T+.3}
     else if(d<2.8+e.radius){p.act('attack');nextAct=T+.16}
     else if(p.spells.fire&&p.cd.fire<0&&d<25){g.lock=e;p.act('fire');nextAct=T+.4}
  })();if(d>2.2)press(goal.x-p.pos.x,goal.z-p.pos.z);g.lock=null}
  else{
   if(goal){press(goal.x-p.pos.x,goal.z-p.pos.z)}
   else{const bar=w.barriers.find(b=>!b.open&&b.s>p.s&&b.s-p.s<7);let q=U.atS(p.s+4);
     if(bar&&bar.id==='rubble'&&p.spells.push){p.camYaw;p.yaw=g.camYaw=q.yaw;p.wish=undefined;p.act('push')}
     if(bar&&bar.id==='doors'||p.s>U.S([12,.9])&&g.world.braziers.some(b=>!b.lit)&&p.s<U.S([14,0])){const b=w.braziers.find(b=>!b.lit);if(b){const r=U.route(b.pos.x,b.pos.z);q=U.atS(r.s);if(Math.abs(r.s-p.s)<3){const o=p.center.clone();g.aimDir=(o)=>b.pos.clone().sub(o).normalize();p.act('fire');q=null}}}
     if(q){const tr=L.TRENCHES.find(t=>{const s=U.S(t.at)-t.width/2;return s-p.s<1.6&&s-p.s>-1});if(tr){const yy=U.atS(p.s).yaw;g.camYaw=yy;if(p.cd.dash<0&&p.state==='move'){K.add('u');p.act('dash')}else if(p.state==='dash')K.add('u')}else press(q.x-p.pos.x,q.z-p.pos.z)}}}
  if(p.s<maxS+.5)stuck+=dt;else{maxS=p.s;stuck=0} if(stuck>150){log.push(['STUCK',p.s,p.pos.toArray(),foe&&[foe[1].kind,foe[0],foe[1].state,foe[1].pos.toArray()],p.state]);break}
  const i=U.S&&L.PATH.findIndex((_,i)=>U.S([i,0])>p.s)-1;if(mark[i]===undefined){mark[i]=1;log.push([i,+T.toFixed(0),'hp',p.hp|0,'hits',hits,'d',g.stats.deaths,'k',g.stats.kills])}
 }
 g.update(dt)}
 return {end:g.mode,T:T.toFixed(0),s:p.s,stats:g.stats,log}};

test.beforeEach(async ({ page }) => {
  // Serve three.js from node_modules so the run doesn't depend on the CDN.
  await page.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r => r.fulfill({ path: three + r.request().url().split('three@0.187.0/')[1], contentType: 'text/javascript' }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.addInitScript(() => { window.HEL_MANUAL = true; }); // stops the draw loop; the test steps time itself
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.errors = errors;
  await page.goto('/'); await page.waitForFunction('window.hel', null, { timeout: 20_000 });
});

for (const skill of [0.75, 0.35]) {
  test(`the demo can be finished at skill ${skill}`, async ({ page }) => {
    const run = await page.evaluate(bot, skill);
    console.log(`skill ${skill}: ${Math.round(run.stats.time)}s, ${run.stats.kills} kills, ${run.stats.deaths} deaths`);
    expect(run.end, JSON.stringify(run.log.at(-1))).toBe('reveal');
    expect(page.errors).toEqual([]);
  });
}

test('dying leaves a Hel-touched Wanderer, not a second one beside it, and it survives a reload', async ({ page }) => {
  const die = () => { const g = hel, p = g.player; p.place(6, -75, 3.1); p.inv = 0; p.hurt(999, p.pos.clone()); for (let i = 0; i < 150; i++) g.update(1 / 30); return { mode: g.mode, hp: p.hp, standing: g.enemies.filter(e => e.fallen && !e.dead).length }; };
  await page.evaluate(() => { const g = hel; g.ui.begin(null); g.mode = 'play'; g.takeSword(true); g.player.spells.push = true; });
  expect(await page.evaluate(die)).toEqual({ mode: 'play', hp: 100, standing: 1 });
  expect(await page.evaluate(die)).toEqual({ mode: 'play', hp: 100, standing: 1 });
  await page.reload(); await page.waitForFunction('window.hel', null, { timeout: 20_000 }); await page.click('#cont');
  expect(await page.evaluate(() => hel.enemies.filter(e => e.fallen).map(e => e.spells))).toEqual([{ push: true, dash: false, fire: false }]);
});
test('a save from the previous version still loads', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('hel-wakes-save', JSON.stringify({ v: 1, check: 2, spells: { push: true, dash: false, fire: false }, sword: true, dead: [0, 1, 2], open: ['bones', 'rubble'], fires: [false, false, false], stats: { time: 90, deaths: 1, kills: 20, shades: 1 } })));
  await page.reload(); await page.waitForFunction('window.hel', null, { timeout: 20_000 }); await page.click('#cont');
  expect(await page.evaluate(() => ({ check: hel.check, meadow: hel.enemies.filter(e => e.tag === 'meadow').length, ahead: hel.enemies.length > 20 }))).toEqual({ check: 2, meadow: 0, ahead: true });
});

// ---- moves. Each test drives the real player with held keys and checks what the move promises.
const setup = () => { const g = hel, p = g.player; g.ui.begin(null); g.mode = 'play'; g.takeSword(true); for (const e of g.enemies) e.remove(); g.enemies = []; p.place(0, -30, Math.PI); g.camYaw = Math.PI; window.run = (s, each) => { for (let t = 0; t < s; t += 1 / 60) { g.update(1 / 60); each?.(t); } }; };
const spawn = async ([kind, dz, over = {}]) => { const { Enemy } = await import('/js/enemies.js'); const p = hel.player, e = new Enemy(hel, kind, p.pos.x, p.pos.z - dz, { id: 1, s0: 0, ...over }); e.state = 'chase'; e.active = true; e.awake = true; e.cdn = 99; hel.enemies.push(e); window.foe = e; };

test('jump clears a ground wave; standing does not', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => { const p = hel.player, go = jump => { p.hp = 100; p.inv = 0; const q = p.pos.clone(); q.z -= 4; hel.wave(q); let done = false; run(1.2, () => { const w = hel.waves[0]; if (jump && !done && w && Math.hypot(p.pos.x - w.m.position.x, p.pos.z - w.m.position.z) - w.r < 1.6) { hel.keys.add('jump'); p.act('jump'); done = true; } }); hel.keys.clear(); run(1); return p.hp; }; return [go(true), go(false)]; });
  expect(out).toEqual([100, 86]);
});
test('crouch ducks a sweep but not a slam', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(async () => { const { BANDS } = await import('/js/tuning.js'), p = hel.player; hel.keys.add('crouch'); run(.3); const sweep = p.hurt(10, p.pos.clone(), BANDS.sweep), slam = p.hurt(10, p.pos.clone(), BANDS.slam); return { crouched: p.crouch, sweep, slam }; });
  expect(out).toEqual({ crouched: true, sweep: false, slam: true });
});
test('crouch attack launches, and air slashes keep the target up', async ({ page }) => {
  await page.evaluate(setup); await page.evaluate(spawn, ['imp', 1.8, { hp: 500 }]);
  const out = await page.evaluate(() => { const p = hel.player, k = hel.keys; k.add('crouch'); run(.2); let up = 0; p.act('attack'); run(.35, () => { up = Math.max(up, foe.air); }); k.clear(); p.act('jump'); k.add('jump'); run(.22); const before = foe.hp; p.act('attack'); run(.25); p.act('attack'); run(.3); return { up: up > .3, airHits: p.airHits, hits: Math.round((before - foe.hp) / 13) }; });
  expect(out).toEqual({ up: true, airHits: 2, hits: 2 });
});
test('jump, then dodge in the air, once per jump', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => { const p = hel.player; hel.keys.add('u'); hel.keys.add('jump'); run(.3); p.act('jump'); run(.2); p.act('dodge'); run(.05); const first = p.state; run(.3); p.act('dodge'); run(.03); return { first, second: p.state, air: !p.grounded }; });
  expect(out).toEqual({ first: 'airdodge', second: 'move', air: true });
});
test('dodging at the last moment slows time and doubles the next hit', async ({ page }) => {
  await page.evaluate(setup); await page.evaluate(spawn, ['draugr', 2.4, { hp: 500 }]);
  const out = await page.evaluate(() => { const p = hel.player; p.act('dodge'); run(.1); p.hurt(20, foe.pos); const slow = hel.slow > 0; run(1.2); p.place(foe.pos.x, foe.pos.z + 2, Math.PI); const h = foe.hp; p.act('attack'); run(.3); return { slow, hp: p.hp, dmg: h - foe.hp }; });
  expect(out).toEqual({ slow: true, hp: 100, dmg: 28 });
});
test('chained clicks reach the heavy third swing', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => { const p = hel.player, seen = []; for (let i = 0; i < 3; i++) { p.act('attack'); run(.3); seen.push(p.C.pose); } return seen; });
  expect(out).toEqual([0, 1, 2]);
});
test('a spell in the middle of a combo does not reset it', async ({ page }) => {
  await page.evaluate(setup); await page.evaluate(spawn, ['draugr', 2.2, { hp: 900 }]);
  const out = await page.evaluate(() => { const p = hel.player; p.spells.fire = true; p.act('attack'); run(.3); p.act('attack'); run(.25); p.act('fire'); run(.25); const burning = foe.burn > 0; p.act('attack'); run(.05); return { burning, heavy: !!p.C.heavy }; });
  expect(out).toEqual({ burning: true, heavy: true });
});
test('only spirit dash crosses a gap; jumping and leaping fall short', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(async () => { const U = await import('/js/util.js'), L = await import('/js/level.js'), p = hel.player, t = L.TRENCHES[0], s0 = U.S(t.at) - t.width / 2; for (const b of hel.world.barriers) b.finish();
    const go = moves => { const a = U.atS(s0 - 7); p.place(a.x, a.z, a.yaw); p.hp = 100; p.inv = 0; hel.camYaw = a.yaw; hel.keys.clear(); hel.keys.add('u'); hel.keys.add('jump'); let i = 0; run(2.2, () => { const gap = s0 - p.s; if (i < moves.length && moves[i](gap, p)) i++; if (p.s > s0 + t.width + 2) hel.keys.clear(); }); return p.s > s0 + t.width; };
    p.spells.dash = true; const jump = (g, p) => g < .3 && (p.act('jump'), 1), dodge = (g, p) => g < 2.2 && (p.act('dodge'), 1), leap = (g, p) => g < .2 && (p.act('jump'), 1), air = (g, p) => p.vy < 0 && (p.act('dodge'), 1), dash = (g, p) => g < .6 && (p.act('dash'), 1);
    return { jump: go([jump]), jumpDodge: go([jump, air]), leap: go([dodge, leap]), dash: go([dash]) }; });
  expect(out).toEqual({ jump: false, jumpDodge: false, leap: false, dash: true });
});

test('the Hel-touched Wanderer uses every move, and only the spells you had', async ({ page }) => {
  await page.evaluate(setup);
  const watch = spells => page.evaluate(async spells => {
    const { Enemy } = await import('/js/enemies.js'), p = hel.player; for (const e of hel.enemies) e.remove(); p.place(0, -30, Math.PI); const e = new Enemy(hel, 'wanderer', 0, -36, { id: 1, s0: 0, spells, hp: 1e6 }); hel.enemies = [e]; e.wake();
    const seen = new Set(); let hurt = 0; run(150, t => { if (e.mv) seen.add(e.mv === 'swing' ? 'swing' + e.C.pose : e.mv); if (p.hp < 100) hurt++; p.hp = 100; hel.mode = 'play'; if (p.state === 'stagger') p.state = 'move'; if (Math.floor(t * 60) % 110 === 0) p.act('attack'); if (Math.floor(t) % 9 === 0 && e.pos.distanceTo(p.pos) < 4) { p.place(Math.sin(t) * 8, -30 - Math.cos(t) * 8, 0); } });
    return { seen: [...seen].sort(), hurt: hurt > 5 };
  }, spells);
  expect(await watch({ push: true, dash: true, fire: true })).toEqual({ seen: ['dash', 'dodge', 'fire', 'leap', 'push', 'slide', 'swing0', 'swing1', 'swing2', 'swing3'], hurt: true });
  expect((await watch({ push: false, dash: false, fire: false })).seen).toEqual(['dodge', 'leap', 'slide', 'swing0', 'swing1', 'swing2', 'swing3']);
});
test('skeletons go down in two hits and hit softer than imps', async ({ page }) => {
  await page.evaluate(setup); await page.evaluate(spawn, ['skeleton', 1.8]);
  const out = await page.evaluate(async () => { const { ENEMIES } = await import('/js/tuning.js'), p = hel.player; p.act('attack'); run(.3); const after1 = foe.dead; p.act('attack'); run(.3); return { after1, after2: foe.dead, softer: ENEMIES.skeleton.dmg < ENEMIES.imp.dmg && ENEMIES.skeleton.hp < ENEMIES.imp.hp }; });
  expect(out).toEqual({ after1: false, after2: true, softer: true });
});
test('the ink pass draws outlines around a figure', async ({ page }) => {
  const warnings = []; page.on('console', m => { if (/Shader Error|program not valid/.test(m.text())) warnings.push(m.text()); });
  const out = await page.evaluate(() => {
    const g = hel, p = g.player; g.ui.begin({}); g.mode = 'play'; p.place(0, -10, Math.PI); g.camYaw = Math.PI; g.snapCam = true; for (let i = 0; i < 20; i++) g.update(1 / 60);
    const c = g.camera; c.position.set(p.pos.x, p.pos.y + 1.2, p.pos.z + 3); c.lookAt(p.pos.x, p.pos.y + 1, p.pos.z); c.updateProjectionMatrix();
    const read = () => { g.draw(); const gl = g.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let ink = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] < 70) ink++; return ink / (w * h); };
    const on = read(); g.ink.enabled = false; const off = read(); g.ink.enabled = true;
    return { depth: !!g.comp.renderTarget1.depthTexture && !!g.comp.renderTarget2.depthTexture, more: on > off + .002 };
  });
  expect(out).toEqual({ depth: true, more: true });
  expect(warnings).toEqual([]); expect(page.errors).toEqual([]);
});
test('the mist stays put in the world when the player moves', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => {
    const g = hel, p = g.player, u = g.ink.u, snap = () => JSON.stringify([u.mistD.value, u.mistGrid.value.toArray(), u.mistSize.value.toArray(), u.mistMap.value?.uuid]);
    const a = snap(); p.place(0, -30, Math.PI); run(.2); p.place(20, -240, Math.PI); run(.2); p.pos.y += 3; run(.05); return { same: a === snap(), baked: !!u.mistMap.value && !!u.mistCol.value };
  });
  expect(out).toEqual({ same: true, baked: true });
});
test('Shift only sprints; Alt dodges', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => {
    const g = hel, p = g.player, sp = () => Math.hypot(p.vel.x, p.vel.z), key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code.startsWith('Alt') ? 'Alt' : 'Shift' }));
    g.keys.add('u'); run(1); const runSpeed = sp();
    key('ShiftLeft', true); run(.02); const noRoll = p.state === 'move'; run(1.4); const sprint = sp(); key('ShiftLeft', false); run(.8); const back = sp();
    key('AltLeft', true); run(.02); const rolled = p.state === 'dodge'; key('AltLeft', false); g.keys.clear(); run(1.2);
    return { noRoll, faster: sprint > runSpeed * 1.4, back: Math.abs(back - runSpeed) < .5, rolled, stops: sp() < .3 };
  });
  expect(out).toEqual({ noRoll: true, faster: true, back: true, rolled: true, stops: true });
});
test('the player falls when killed and gets up at the checkpoint', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(() => {
    const g = hel, p = g.player; p.inv = 0; p.hurt(999, p.pos.clone()); const seen = new Set(); let flat = 0;
    for (let i = 0; i < 300 && !(g.mode === 'play' && p.state === 'move'); i++) { g.update(1 / 30); seen.add(p.state); if (p.state === 'dead') flat = Math.max(flat, Math.abs(p.rig.root.rotation.x)); }
    return { states: [...seen].filter(s => s !== 'move').sort(), flat: flat > 1.4, back: p.state, hp: p.hp };
  });
  expect(out).toEqual({ states: ['dead', 'rise'], flat: true, back: 'move', hp: 100 });
});
test('monsters fall over when they die, and get back up after a knockdown', async ({ page }) => {
  await page.evaluate(setup); await page.evaluate(spawn, ['draugr', 4]);
  const died = await page.evaluate(() => { const e = foe; e.hp = 1; e.hurt(5, hel.player.pos); e.deathKind = 'spin'; let t = 0, tilt = 0; while (hel.enemies.includes(e) && t < 6) { run(1 / 30); t += 1 / 30; tilt = Math.max(tilt, Math.abs(e.rig.root.rotation.x)); } return { lasts: t > 1.8, gone: !hel.enemies.includes(e), tilt: tilt > 1.3 }; });
  expect(died).toEqual({ lasts: true, gone: true, tilt: true });
  await page.evaluate(spawn, ['imp', 3]);
  const kd = await page.evaluate(() => { const e = foe; e.launch(7); let down = false; run(2.6, () => { if (e.down > 0) down = true; }); return { down, up: !(e.down > 0), alive: !e.dead }; });
  expect(kd).toEqual({ down: true, up: true, alive: true });
});
test('every death and get-up plays through without breaking the body', async ({ page }) => {
  await page.evaluate(setup);
  const out = await page.evaluate(async () => {
    const { MOVES } = await import('/js/player.js'), g = hel, p = g.player, bad = [];
    for (const k of ['crumple', 'spin', 'stagger']) { p.place(0, -30, Math.PI); g.mode = 'play'; p.inv = 0; p.hurt(999, p.pos.clone()); p.deathKind = k; let low = 0; for (let i = 0; i < 170; i++) { g.update(1 / 60); low = Math.max(low, Math.abs(p.rig.root.rotation.x)); if (!Number.isFinite(p.rig.j.hip.position.y)) bad.push(k); } if (low < 1.4) bad.push(k + ' never lies down'); }
    for (const f of [1, -1]) { p.place(0, -30, Math.PI); g.mode = 'play'; p.go_('rise'); p.riseFrom = f; let n = 0; while (p.state === 'rise' && n++ < 200) g.update(1 / 60); if (p.state !== 'move' || Math.abs(p.rig.root.rotation.x) > .05) bad.push('rise ' + f); }
    return { bad, moves: Object.keys(MOVES).sort() };
  });
  expect(out).toEqual({ bad: [], moves: ['crumple', 'spin', 'stagger', 'up', 'upBack'] });
});
test('the title screen picks which wanderer you play, and it is remembered', async ({ page }) => {
  await page.waitForSelector('#her', { state: 'visible' }); await page.click('#her');
  const a = await page.evaluate(() => ({ her: !!hel.player.female, rig: !!hel.player.rig.female, pressed: document.getElementById('her').getAttribute('aria-pressed'), stored: localStorage.getItem('hel-wakes-who') }));
  expect(a).toEqual({ her: true, rig: true, pressed: 'true', stored: 'her' });
  await page.reload(); await page.waitForFunction('window.hel', null, { timeout: 20_000 });
  expect(await page.evaluate(() => !!hel.player.female)).toBe(true);
  await page.evaluate(() => { const g = hel; g.ui.begin(null); g.mode = 'play'; g.takeSword(true); g.player.place(6, -75, 3.1); g.player.inv = 0; g.player.hurt(999, g.player.pos.clone()); for (let i = 0; i < 150; i++) g.update(1 / 30); });
  expect(await page.evaluate(() => hel.enemies.filter(e => e.fallen).map(e => !!e.rig.female))).toEqual([true]);
  expect(page.errors).toEqual([]);
});
