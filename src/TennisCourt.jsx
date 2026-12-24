import { useEffect, useRef, useState } from 'react';
import { useColors } from './theme.js';

// A tennis court seen from above, in thin lines. It rallies by itself.
// Point at it (or slide a finger along it) and you take over the near player.
//
// Positions: u runs along the court (0 = your baseline, 1 = the far one),
// v runs across it (0 to 1). On tall screens the court stands upright.
const REACH = 0.13; // how far from the racket's middle still counts as a hit
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export default function TennisCourt({ t }) {
  const ref = useRef(null);
  const colors = useColors();
  const [score, setScore] = useState({ rally: 0, best: 0, playing: false });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, upright = false;
    let raf = 0, last = 0, wait = 0;
    let rally = 0, best = 0, playing = false, aim = 0.5;
    let ready = false; // the shot already on its way when you join can't be missed
    const racket = [0.5, 0.5];         // yours, theirs
    const swing = [0, 0];              // short flash after a hit
    let shot, marks = [];

    const at = (u, v) => {
      const [pu, pv] = upright ? [h * 0.1, w * 0.12] : [w * 0.09, h * 0.13];
      return upright ? [pv + v * (w - 2 * pv), h - pu - u * (h - 2 * pu)] : [pu + u * (w - 2 * pu), pv + v * (h - 2 * pv)];
    };
    const line = (a, b) => { ctx.beginPath(); ctx.moveTo(...at(...a)); ctx.lineTo(...at(...b)); ctx.stroke(); };
    const hit = (from, v) => {
      // Aim inside the singles lines, away from where the ball is now.
      const to = clamp(v < 0.5 ? 0.52 + Math.random() * 0.3 : 0.18 + Math.random() * 0.3, 0.18, 0.82);
      shot = { from, v0: v, v1: to, time: 0, length: playing ? Math.max(0.78, 1.25 - rally * 0.025) : 1.3, bounced: false, out: false };
    };
    const tell = () => setScore({ rally, best, playing });

    // Height of the ball: a long arc, a bounce near the far baseline, then a short one.
    const lift = s => (s < 0.76 ? 4 * (s / 0.76) * (1 - s / 0.76) : 1.4 * ((s - 0.76) / 0.34) * (1 - (s - 0.76) / 0.34));
    const ball = s => ({ u: shot.from === 0 ? s : 1 - s, v: shot.v0 + (shot.v1 - shot.v0) * s, z: Math.max(0, lift(s)) });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = colors.court;
      line([0, 0], [1, 0]); line([0, 1], [1, 1]); line([0, 0], [0, 1]); line([1, 0], [1, 1]);     // outside lines
      line([0, 0.125], [1, 0.125]); line([0, 0.875], [1, 0.875]);                                 // singles lines
      line([0.23, 0.125], [0.23, 0.875]); line([0.77, 0.125], [0.77, 0.875]); line([0.23, 0.5], [0.77, 0.5]); // service boxes
      line([0, 0.5], [0.018, 0.5]); line([1, 0.5], [0.982, 0.5]);                                 // centre marks
      ctx.strokeStyle = colors.net;
      ctx.setLineDash([2, 3]);
      line([0.5, -0.05], [0.5, 1.05]);                                                            // net
      ctx.setLineDash([]);

      marks.forEach(m => {
        ctx.globalAlpha = 1 - m.age / 0.9;
        ctx.strokeStyle = colors.ball;
        ctx.beginPath(); ctx.arc(...at(m.u, m.v), 3 + m.age * 16, 0, 7); ctx.stroke();
      });
      ctx.globalAlpha = 1;

      [0, 1].forEach(p => {
        const u = p === 0 ? -0.035 : 1.035;
        ctx.strokeStyle = p === 0 && !playing ? colors.idle : p === 0 ? colors.you : colors.them;
        ctx.lineWidth = 3 + swing[p] * 3;
        ctx.lineCap = 'round';
        line([u, racket[p] - 0.075], [u, racket[p] + 0.075]);
      });

      const s = shot.time / shot.length;
      const r = Math.max(3.5, Math.min(w, h) * 0.014);
      for (let k = 6; k >= 1; k--) {                                                              // fading trail
        const b = ball(Math.max(0, s - k * 0.03));
        const [x, y] = at(b.u, b.v);
        ctx.globalAlpha = 0.16 * (1 - k / 7);
        ctx.fillStyle = colors.ball;
        ctx.beginPath(); ctx.arc(x, y - b.z * 16, r * 0.8, 0, 7); ctx.fill();
      }
      const b = ball(s);
      const [x, y] = at(b.u, b.v);
      ctx.globalAlpha = 0.5 - b.z * 0.25;
      ctx.fillStyle = colors.shadow;
      ctx.beginPath(); ctx.ellipse(x + b.z * 5, y + 3 + b.z * 7, r, r * 0.7, 0, 0, 7); ctx.fill(); // shadow
      ctx.globalAlpha = 1;
      const size = r * (1 + b.z * 0.45);
      ctx.fillStyle = colors.ball;
      ctx.beginPath(); ctx.arc(x, y - b.z * 16, size, 0, 7); ctx.fill();
      ctx.strokeStyle = colors.seam;
      ctx.lineWidth = 1;
      ctx.save();
      ctx.translate(x, y - b.z * 16); ctx.rotate(shot.time * 7);
      ctx.beginPath(); ctx.arc(-size * 1.25, 0, size, -0.75, 0.75); ctx.stroke();                 // seams
      ctx.beginPath(); ctx.arc(size * 1.25, 0, size, Math.PI - 0.75, Math.PI + 0.75); ctx.stroke();
      ctx.restore();
    };

    const step = dt => {
      if (wait > 0) { wait -= dt; if (wait <= 0) { marks = []; hit(1, 0.5); } return; }
      shot.time += dt;
      const s = shot.time / shot.length;
      const target = 1 - shot.from;
      // Each player walks towards the ball; back to the middle when it flies away.
      [0, 1].forEach(p => {
        const goal = p === 0 && playing ? aim : p === target ? shot.v1 : 0.5;
        racket[p] += (goal - racket[p]) * Math.min(1, dt * (p === 0 && playing ? 22 : 5));
        swing[p] = Math.max(0, swing[p] - dt * 5);
      });
      if (!shot.bounced && s >= 0.76) { shot.bounced = true; const b = ball(0.76); marks.push({ u: b.u, v: b.v, age: 0 }); }
      marks.forEach(m => { m.age += dt; });
      marks = marks.filter(m => m.age < 0.9);
      if (s >= 1.03 && !shot.out) {
        const v = ball(s).v;
        if (target === 0 && playing && ready && Math.abs(racket[0] - v) > REACH) {
          shot.out = true;
          rally = 0;
          tell();
        } else {
          swing[target] = 1;
          if (playing && !ready) ready = true;
          else if (playing) { rally += 1; best = Math.max(best, rally); tell(); }
          hit(target, v);
        }
      }
      if (shot.out && s > 1.25) wait = 0.5;
    };

    const tick = ms => {
      const dt = Math.min(0.05, (ms - last) / 1000 || 0);
      last = ms;
      step(dt);
      if (wait <= 0 || !shot.out) draw();
      raf = requestAnimationFrame(tick);
    };

    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      upright = h > w;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    hit(1, 0.5);
    if (still) shot.time = shot.length * 0.42;
    const size = new ResizeObserver(fit);
    size.observe(canvas);
    const view = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    view.observe(canvas);

    const start = () => { if (!playing) { playing = true; ready = false; rally = 0; aim = racket[0]; tell(); } };
    const stop = () => { if (playing) { playing = false; rally = 0; tell(); } };
    const move = e => {
      if (still) return;
      start();
      const box = canvas.getBoundingClientRect();
      const [low, high] = [at(0, 0), at(0, 1)];
      aim = clamp(upright ? (e.clientX - box.left - low[0]) / (high[0] - low[0]) : (e.clientY - box.top - low[1]) / (high[1] - low[1]), 0, 1);
    };
    const key = e => {
      const by = { ArrowUp: -0.12, ArrowLeft: -0.12, ArrowDown: 0.12, ArrowRight: 0.12 }[e.key];
      if (!by || still) return;
      e.preventDefault();
      start();
      aim = clamp(aim + by, 0, 1);
    };
    const on = [['pointermove', move], ['pointerdown', move], ['pointerleave', stop], ['pointercancel', stop], ['keydown', key], ['blur', stop]];
    on.forEach(([name, fn]) => canvas.addEventListener(name, fn));
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      view.disconnect();
      on.forEach(([name, fn]) => canvas.removeEventListener(name, fn));
    };
  }, [colors]);

  return (
    <>
      <canvas ref={ref} className="court" tabIndex={0} role="img" aria-label={t.courtLabel} />
      <p className="score">
        {score.playing || score.best > 0
          ? <><span>{t.rally} <b>{score.rally}</b></span><span>{t.best} <b>{score.best}</b></span></>
          : <><span className="for-mouse">{t.playMouse}</span><span className="for-touch">{t.playTouch}</span></>}
      </p>
    </>
  );
}
