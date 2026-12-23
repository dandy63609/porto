// The step lab: makes a fake accelerometer signal, then really runs a detector on it.

export const RATE = 50;      // samples per second
export const SECONDS = 12;
const N = RATE * SECONDS;
const BIAS = 0.15;           // cheap sensors rarely read exactly 1 g at rest

// Small repeatable random generator, so a scenario looks the same every time.
const random = seed => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// cadence = steps per second, force = height of each impact in g
const SCENARIOS = {
  stand: () => ({ cadence: 0, force: 0 }),
  swing: () => ({ cadence: 0, force: 0, swing: 0.21 }),
  walk: () => ({ cadence: 1.8, force: 0.38 }),
  jog: () => ({ cadence: 2.4, force: 1.1 }),
  run: () => ({ cadence: 2.8, force: 1.8 }),
  change: t => ({ cadence: 1.9 + 1.1 * Math.min(1, Math.max(0, (t - 3) / 6)), force: 0.38 + 1.4 * Math.min(1, Math.max(0, (t - 3) / 6)) }),
  jump: t => (t < 8 ? { cadence: 2.8, force: 1.7 } : { cadence: 0, force: 0, jump: true })
};

export function simulate(name) {
  const rnd = random(name.length * 7919 + name.charCodeAt(0));
  const signal = new Array(N);
  const truth = [];
  let phase = 0.5;
  let strength = 1;
  for (let i = 0; i < N; i++) {
    const t = i / RATE;
    const s = SCENARIOS[name](t);
    let g = 1 + BIAS + (rnd() - 0.5) * 0.07;
    if (s.cadence) {
      const next = phase + s.cadence / RATE;
      if (Math.floor(next) > Math.floor(phase)) truth.push(t);
      if (Math.floor(next + 0.5) > Math.floor(phase + 0.5)) strength = 0.82 + rnd() * 0.36;
      phase = next;
      const a = 2 * Math.PI * phase;
      // a sharp impact, then a softer push-off
      g += s.force * strength * (Math.exp(5 * (Math.cos(a) - 1)) - 0.26 + 0.16 * Math.cos(2 * a - 1.4));
    }
    if (s.swing) g += s.swing * Math.sin(2 * Math.PI * 1.1 * t) + 0.03 * Math.sin(2 * Math.PI * 2.2 * t);
    if (s.jump) {
      if (t < 8.25) g += 1.1 * Math.sin(((t - 8) / 0.25) * Math.PI);            // push off
      else if (t < 8.75) g = 0.08 + BIAS + (rnd() - 0.5) * 0.05;                 // in the air
      else g += 3 * Math.exp(-(t - 8.75) * 9) * Math.cos((t - 8.75) * 22);       // landing
    }
    signal[i] = Math.max(0, g);
  }
  return { signal, truth };
}

export function detect(signal, { comp, adaptive }) {
  // Gravity removal: a slow running average is "gravity", what is left is movement.
  let base = signal[0];
  const x = signal.map(v => {
    base += (v - base) * (1 / RATE / 1.0);
    return comp ? v - base : v;
  });
  const fixedLine = comp ? 0.3 : 1.3;
  const hits = [];
  const line = [];
  let last = -1;
  let valley = Infinity;
  for (let i = 0; i < x.length; i++) {
    let limit = fixedLine;
    if (adaptive) {
      const from = Math.max(0, i - RATE * 1.5);
      const w = x.slice(from, i + 1);
      const mean = w.reduce((a, b) => a + b, 0) / w.length;
      const sd = Math.sqrt(w.reduce((a, b) => a + (b - mean) ** 2, 0) / w.length);
      limit = mean + 0.6 * sd;
    }
    line.push(limit);
    valley = Math.min(valley, x[i]);
    const peak = i > 0 && i < x.length - 1 && x[i] >= x[i - 1] && x[i] > x[i + 1];
    const t = i / RATE;
    if (peak && x[i] > limit && t - last > 0.25) {
      if (adaptive && x[i] - valley < 0.3) continue; // peak to valley too small to be a foot strike
      hits.push({ t, i });
      last = t;
      valley = Infinity;
    }
  }
  return { x, line, hits };
}

export function score(hits, truth) {
  const free = new Set(truth);
  const marked = hits.map(h => {
    let best = null;
    free.forEach(t => {
      if (Math.abs(t - h.t) <= 0.14 && (best === null || Math.abs(t - h.t) < Math.abs(best - h.t))) best = t;
    });
    if (best !== null) free.delete(best);
    return { ...h, ok: best !== null };
  });
  return { marked, missed: free.size, extra: marked.filter(m => !m.ok).length };
}
