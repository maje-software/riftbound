// A held primary must not erase the confirmed skill in the same batch or restart the weapon on recovery.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const errors = [];
  const page = await openGame(browser, { errors });
  const result = await page.evaluate(async () => {
    const { slots, state } = await import('/src/core/state.js');
    const { castPose, receiveCast } = await import('/src/render/performance.js');
    const { gesture } = await import('/src/render/gesture.js');
    const { spellWake } = await import('/src/render/afterglow.js');
    const { loadShot } = await import('/src/items/loadout.js');
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.translate(128, 128);
    const classes = ['warrior', 'shadowstalker', 'ranger', 'mage', 'necromancer', 'hemomancer'];
    const start = state.time;
    const initialCount = slots.length;
    const actor = (classId, weapon) => {
      const a = { classId, face: 0, x: 0, y: 0, hp: 100, tp: 0, look: { mainhand: { weapon } } };
      const pid = slots.length + 100;
      slots.push({ id: pid, avatar: a });
      const cast = (slot, aim, extra) => receiveCast({ slot, aim, pid, classId, weapon, ...extra });
      const pose = (dt) => castPose(a, start + dt);
      const rig = (dt, cue = pose(dt)) => gesture(a, start + dt, 0, false, cue);
      return { a, cast, pose, rig };
    };
    for (const id of classes) {
      const { a, cast, pose, rig } = actor(id, id === 'ranger' ? 'bow' : undefined);
      cast(7, 0.6);
      const opening = pose(0.07);
      cast(0, Math.PI, { close: true, finisher: id === 'warrior' });
      const cue = pose(0.07);
      check(cue.slot === 0 && cue.close && cue.skill?.slot === 7 && cue.skill.aim === 0.6, id + ' lost a cue');
      const body = rig(0.07);
      const lead = rig(0.07, opening);
      check(body.cast === lead.cast && Math.abs(body.y - lead.y) < 1e-6, id + ' lost its opening motion');
      check(body.dir === -1 && Math.cos(body.face) < -0.99, id + ' ignored the newest aim');
      const after = rig(0.18);
      const basic = rig(0.18, { ...pose(0.18), skill: null });
      check(after.cast === basic.cast && after.angle === basic.angle && after.lift === basic.lift, id + ' delayed the basic');
      g.clearRect(-128, -128, 256, 256);
      spellWake(g, a, pose(0.4), true);
      check(g.getImageData(0, 0, 256, 256).data.some(Boolean), id + ' lost its ultimate effects');
      check(!pose(0.9).skill && !pose(1.1), id + ' left stale effects');
    }
    for (const weapon of ['bow', 'gun', 'crossbow']) {
      const { cast, pose, rig } = actor('ranger', weapon);
      const dt = loadShot(weapon).wind + 0.01;
      cast(1, 0);
      cast(0, 0, { name: 'draw' });
      state.time = start + dt;
      cast(0, 2, { name: 'release' });
      const cue = pose(dt);
      const body = rig(dt);
      const shot = rig(dt, { ...cue, skill: null });
      check(cue.at === start && cue.aim === 2 && cue.skill.aim === 0, weapon + ' release changed the wrong cue');
      check(body.bow.kick === shot.bow.kick && body.bow.kick > 0 && body.angle === shot.angle, weapon + ' missed recoil');
      cast(2, 1);
      cast(0, 2, { name: 'release' });
      check(pose(dt).slot === 2 && pose(dt).aim === 1, weapon + ' late release displaced a newer skill');
      state.time = start;
    }
    const mage = actor('mage', 'staff');
    mage.cast(5, 0.2);
    mage.cast(0, 1);
    check(mage.rig(0.07).cast === 'wave', 'legendary cast lost to held attack');
    mage.cast(6, 0.7);
    mage.cast(0, 1);
    check(mage.rig(0.08).cast === 'invoke' && mage.pose(0.08).skill.aim === 0.7, 'signature lost to old legendary');
    const south = actor('warrior', 'sword');
    south.cast(7, 1.56);
    south.cast(0, 1.56);
    const angles = [6, 7, 8, 9].map((frame) => south.rig(frame / 60).angle);
    for (let i = 1; i < angles.length; i++) check(Math.abs(angles[i] - angles[i - 1]) < 1.5, 'southward cleave flipped');
    const { a, cast, pose, rig } = actor('warrior', 'sword');
    cast(4, 0, { impact: true });
    state.time = start + 0.05;
    cast(0, 1);
    check(rig(0.06).cast === 'shoulder' && Math.abs(pose(0.06).age - 0.01) < 1e-6, 'separate impact and swing clocks');
    a.tp++;
    cast(0, 1);
    check(!pose(0.07).skill, 'teleport carried the skill');
    a.hp = 0;
    check(!pose(0.09), 'death pose');
    a.hp = 100;
    check(!pose(0.1), 'revive replayed an old attack');
    slots.length = initialCount;
    state.time = start;
    return { classes: classes.length, releases: 3 };
  });
  assert.deepEqual(errors, []);
  console.log('Concurrent skill and primary gestures', result);
} finally {
  await browser.close();
}
