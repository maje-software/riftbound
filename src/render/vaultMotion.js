// How the bosses of the Warren, the Belfry and the Works move with their attacks. The fights tell when each blow lands and what
// the body does meanwhile (setBeats() in encounters/rooms.js): several land before the boss may walk again, others after.
const history = new WeakMap();
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

export function vaultPose(e, now) {
  const serial = e.cast ?? e.casts ?? 0,
    turn = serial % 3;
  const t = now + (e.seed || 0);
  let m = history.get(e);
  if (!m || now < m.time || now - m.time > 0.6) {
    m = { time: now, x: e.x, y: e.y, step: 0, run: 0, motor: t * 5, face: Math.cos(e.face || 0) < 0 ? -1 : 1 };
    history.set(e, m);
  }
  const dt = now - m.time;
  if (serial && m.serial !== serial) {
    // Do not replay finished casts on first entering the view.
    const inactive = m.serial == null && !e.wind && !e.hop;
    m.serial = serial;
    m.beats = e.beats;
    m.start = inactive ? now - 10 : now;
  }
  const { lock, flight, hits, beam, delay, dive: headlong } = m.beats || {};
  // The game's own timers put the start right. A guest gets them only with a snapshot, so what they lag by in between is left alone.
  let due = m.start;
  if (flight && e.hop) due = now - flight + e.hop.t;
  else if (lock && e.wind > 0) due = now - lock + e.wind;
  else if (delay && e.attackIn != null) due = now - delay + e.attackIn;
  if (Math.abs(due - m.start) > 0.1) m.start = due;
  const age = now - (m.start ?? now);
  let load = 0,
    strike = 0,
    rebound = 0,
    count = 0,
    accent = 0,
    energy = 0;
  if (hits) {
    for (const [i, hit] of hits.entries()) {
      const gap = hit - (hits[i - 1] || 0),
        until = hit - age;
      if (until <= 0) count++;
      if (until > 0 && until < gap) {
        // A short recoil hands the pose back to the next windup on repeated hits.
        const span = Math.min(0.13, gap * 0.34);
        load = smooth((gap - until) / (gap * 0.75)) * smooth(until / span);
      }
      const contact = smooth(1 - until / Math.min(0.12, gap * 0.33)) * (1 - smooth(-until / 0.22));
      strike = Math.max(strike, contact);
      accent += (i % 2 ? -1 : 1) * contact;
      energy += contact;
      rebound = Math.max(rebound, smooth(-until / 0.16) * (1 - smooth((-until - 0.16) / 0.28)));
    }
  }
  const flown = flight ? age / flight : 0,
    air = Math.sin(Math.PI * clamp(flown)),
    dive = headlong ? smooth(flown / 0.61) * (1 - smooth((flown - 0.82) / 0.44)) : 0,
    channel = beam ? smooth((age - hits[0] + 0.1) / 0.21) * (1 - smooth((age - lock + 0.13) / 0.28)) : 0;
  const drive = load + strike * 0.74 + channel;
  const dx = e.x - m.x,
    dy = e.y - m.y,
    dist = Math.hypot(dx, dy);
  const speed = dt > 0 && dist < 80 && !e.hop ? clamp(dist / (dt * 103)) : 0;
  if (dt > 0) {
    m.run += (speed - m.run) * (1 - Math.exp(-dt * 13));
    if (speed) m.step += Math.min(dist, dt * 187) * 0.081 * (dx * m.face < 0 && Math.abs(dx) > Math.abs(dy) ? -1 : 1);
    m.motor += dt * (5 + 2 * m.run + drive * 5);
  }
  const face = Math.cos(e.face || 0);
  if (Math.abs(face) > 0.14 && !(load + strike > 0.05 || dive || channel)) m.face = face < 0 ? -1 : 1;
  if ((e.hit || 0) > (m.hit || 0) + 0.001) m.struck = now;
  const hurt = m.struck == null ? 0 : smooth((now - m.struck) / 0.04) * (1 - smooth((now - m.struck - 0.04) / 0.19));
  Object.assign(m, { time: now, x: e.x, y: e.y, hit: e.hit });
  return {
    t,
    age,
    turn,
    load,
    strike,
    rebound,
    count,
    air,
    dive,
    channel,
    hurt,
    drive,
    accent: energy > 0 ? accent / energy : 0,
    face: m.face,
    run: m.run,
    step: m.step,
    motor: m.motor,
  };
}
