// Render-only cast timelines for the Warren, Belfry and Works, including hits after the AI movement lock.
const history = new WeakMap();
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

// Each row follows encounters/{warren,belfry,works}. The wind timer is not the time of contact.
// Several attacks hit before it expires, others after, some repeatedly.
function cues(e, turn) {
  if (e.kind === 'bellguard') {
    if (e.role === 0) return { lock: 0.82, hits: [0.94] };
    if (e.role === 1) return { lock: 0.82, hits: [0.92, 1.12] };
    if (turn === 1) return { lock: 2.65, hits: [1.25, 2.52] };
    if (turn === 2) return { lock: 0.82, hits: [1.14] };
    const hits = Array.from({ length: 8 }, (_, i) => 1 + 0.06 * i);
    if (e.hp < e.max * 0.48) hits.push(1.65);
    return { lock: 0.82, hits };
  }
  if (e.kind === 'clockmaker') {
    if (e.index) {
      if (turn === 1) return { lock: 2.25, hits: [1.15, 2.22] };
      if (turn === 2) return { lock: 1.07, hits: [0.91, 1.2, 1.49, 1.78] };
      return { lock: 2.24, hits: [2.2] };
    }
    if (turn === 1) return { lock: 1.07, hits: e.hp < e.max * 0.45 ? [0.89, 1.55] : [0.89] };
    if (turn === 2) return { lock: 1.07, hits: [1, 1.14, 1.28] };
    return { lock: 1.32, hits: [1.25] };
  }
  if (e.role === 0) return turn ? { flight: 0.95, hits: [0.95] } : { lock: 0.9, hits: [0.85] };
  if (e.role === 1) {
    const hits = e.doubleCast ? [1, e.twin ? 1.25 : 1.3] : [e.twin ? 1.25 : 1];
    return { lock: 1, hits };
  }
  if (turn === 1) return { flight: 1.05, hits: [0.85] };
  if (turn === 2) return { lock: 1.2, hits: [0.9] };
  // Falling Cogs does not root the Kestrel. Clockwork does, for 3.2s after the hit.
  return e.wind > 0 ? { lock: 4.3, hits: [1.1], beam: true } : { delay: 2.2, hits: [1] };
}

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
    m.cue = cues(e, turn);
    m.start = inactive ? now - 10 : now;
  }
  const { lock, flight, hits, beam, delay } = m.cue || {};
  if (flight && e.hop) m.start = now - flight + e.hop.t;
  else if (lock && e.wind > 0) m.start = now - lock + e.wind;
  else if (delay && e.attackIn != null) m.start = now - delay + e.attackIn;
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
  const air = flight ? Math.sin(Math.PI * clamp(age / flight)) : 0;
  const dive = flight === 1.05 ? smooth(age / 0.64) * (1 - smooth((age - 0.86) / 0.46)) : 0;
  const channel = beam ? smooth((age - 1) / 0.21) * (1 - smooth((age - 4.17) / 0.28)) : 0;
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
