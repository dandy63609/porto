import { useEffect, useMemo, useRef } from 'react';
import { RATE, SECONDS, detect, score, simulate } from './steps.js';

const COLORS = { trace: '#f2f2f2', rest: '#3d3d3d', ok: '#ffffff', bad: '#ffffff', tick: '#7d7d7d', line: '#6a6a6a' };

export function useSteps(scenario, comp, adaptive) {
  return useMemo(() => {
    const { signal, truth } = simulate(scenario);
    const found = detect(signal, { comp, adaptive });
    return { ...found, truth, ...score(found.hits, truth) };
  }, [scenario, comp, adaptive]);
}

// Draws the signal and sweeps a playhead over it. onStep fires on every counted step.
export default function StepTrace({ data, height = 260, showLine = false, label, onStep }) {
  const ref = useRef(null);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lo = Math.min(...data.x);
    const hi = Math.max(...data.x);
    const pad = Math.max(0, 1.2 - (hi - lo)) / 2;
    let w = 0;
    let raf = 0;
    let seen = false;
    let begun = 0;
    let before = 0;

    const X = i => (i / (data.x.length - 1)) * w;
    const Y = v => height - 34 - ((v - lo + pad) / (hi - lo + 2 * pad)) * (height - 60);

    const path = (from, to, color, width) => {
      ctx.beginPath();
      for (let i = from; i <= to; i++) ctx.lineTo(X(i), Y(data.x[i]));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    const draw = now => {
      ctx.clearRect(0, 0, w, height);
      const end = data.x.length - 1;
      const head = Math.min(end, Math.floor(now * RATE));
      path(head, end, COLORS.rest, 1.5);
      if (showLine) {
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        data.line.forEach((v, i) => ctx.lineTo(X(i), Y(v)));
        ctx.strokeStyle = COLORS.line;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      path(0, head, COLORS.trace, 2);
      ctx.fillStyle = COLORS.tick;
      data.truth.forEach(t => ctx.fillRect(X(t * RATE) - 1, height - 16, 2, 10));
      data.marked.forEach(m => {
        if (m.t > now) return;
        const x = X(m.i);
        const y = Y(data.x[m.i]);
        const age = now - m.t;
        ctx.strokeStyle = ctx.fillStyle = m.ok ? COLORS.ok : COLORS.bad;
        if (age < 0.6 && !still) {
          ctx.globalAlpha = 1 - age / 0.6;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 5 + age * 40, 0, 7);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        if (m.ok) {
          ctx.arc(x, y, 4.5, 0, 7);
          ctx.fill();
        } else {
          ctx.lineWidth = 2;
          ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5);
          ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5);
          ctx.stroke();
        }
      });
    };

    const tick = ms => {
      if (!begun) begun = ms;
      let now = (ms - begun) / 1000;
      if (now > SECONDS + 1.5) { begun = ms; before = now = 0; }
      // skip sounds after a long pause (hidden tab)
      if (now - before < 0.3) data.hits.forEach(h => h.t > before && h.t <= now && stepRef.current?.(h));
      before = now;
      draw(now);
      raf = seen ? requestAnimationFrame(tick) : 0;
    };

    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth;
      canvas.width = w * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(still ? SECONDS : before);
    };
    const size = new ResizeObserver(fit);
    size.observe(canvas);
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf && !still) {
        begun = performance.now() - before * 1000;
        raf = requestAnimationFrame(tick);
      }
    });
    view.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      view.disconnect();
    };
  }, [data, height, showLine]);

  return <canvas ref={ref} className="trace" style={{ height }} role="img" aria-label={label} />;
}
