import { useEffect, useMemo, useRef } from 'react';

// Weekly activity as one line, drawn once from left to right. The picture itself never repaints: a window slides
// open over it, and the dot follows the same timing.
const TALL = 72, PER_WEEK = 6;
const EASE = 'cubic-bezier(.45, 0, .2, 1)';

const sample = values => {
  const top = Math.max(...values, 1), y = values.map(v => TALL - 10 - (v / top) * (TALL - 24)), n = y.length;
  const slope = y.map((_, i) => { const a = y[i] - (y[i - 1] ?? y[i]), b = (y[i + 1] ?? y[i]) - y[i]; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  const points = [];
  for (let k = 0; k <= n * PER_WEEK; k++) {
    const p = Math.min(n - 1, Math.max(0, k / PER_WEEK - 0.5)), i = Math.min(n - 2, Math.floor(p)), s = p - i;
    const h = (2 * s ** 3 - 3 * s ** 2 + 1) * y[i] + (s ** 3 - 2 * s ** 2 + s) * slope[i] + (3 * s ** 2 - 2 * s ** 3) * y[i + 1] + (s ** 3 - s ** 2) * slope[i + 1];
    points.push([k / (n * PER_WEEK), Math.round(h * 100) / 100]);
  }
  return points;
};

export default function Curve({ values, on }) {
  const outer = useRef(null), inner = useRef(null), dot = useRef(null), drawn = useRef(false);
  const points = useMemo(() => sample(values), [values.join()]);

  useEffect(() => {
    if (!on) return undefined;
    const still = drawn.current || matchMedia('(prefers-reduced-motion: reduce)').matches;
    drawn.current = true;
    const how = { duration: still ? 0 : 1700, easing: EASE, fill: 'both' };
    const all = [
      outer.current.animate({ transform: ['translateX(-100%)', 'none'] }, how),
      inner.current.animate({ transform: ['translateX(100%)', 'none'] }, how),
      dot.current.animate(points.map(([x, y]) => ({ transform: `translate(${x * 100}%, ${y}px)` })), how)
    ];
    return () => all.forEach(a => a.cancel());
  }, [on, points]);

  return (
    <div className={`curve${on ? ' on' : ''}`} style={{ height: TALL }} aria-hidden="true">
      <div className="curve-window" ref={outer}><div ref={inner}>
        <svg viewBox={`0 0 1000 ${TALL}`} preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d={`M${points.map(([x, y]) => `${(x * 1000).toFixed(1)} ${y}`).join('L')}`} /></svg>
      </div></div>
      <div className="curve-dot" ref={dot}><i /></div>
    </div>
  );
}
