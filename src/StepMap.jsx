import { useEffect, useRef, useState } from 'react';
import { LuFootprints } from 'react-icons/lu';
import CountUp from './reactbits/CountUp.jsx';
import { useSteps } from './StepTrace.jsx';
import { useColors } from './theme.js';

const ORDER = ['run', 'walk', 'change', 'jog'];
const ROWS = 7;
const SWEEP = 6; // seconds per pass

// The motion signal as a grid of cells: each column is a slice of time.
export default function StepMap({ t }) {
  const ref = useRef(null);
  const { shades } = useColors();
  const [turn, setTurn] = useState(0);
  const name = ORDER[turn % ORDER.length];
  const data = useSteps(name, true, true);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let start = 0;
    let cols = 53;
    let levels = [];

    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = canvas.clientWidth;
      cols = w < 520 ? 31 : 53;
      const step = w / cols;
      canvas.style.height = `${step * ROWS}px`;
      canvas.width = w * dpr;
      canvas.height = step * ROWS * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = data.x.length / cols;
      levels = Array.from({ length: cols }, (_, c) => Math.max(0, ...data.x.slice(Math.floor(c * size), Math.floor((c + 1) * size))));
      draw(still ? 1 : 0, 0);
    };
    const draw = (progress, now) => {
      const step = canvas.clientWidth / cols;
      const gap = Math.max(1.5, step * 0.2);
      ctx.clearRect(0, 0, canvas.clientWidth, step * ROWS);
      for (let c = 0; c < cols; c++) {
        const on = c / cols <= progress;
        const tall = on ? Math.min(ROWS, Math.max(0, Math.round((levels[c] / 1.6) * ROWS))) : 0;
        const fresh = still ? 0 : Math.max(0, 1 - (progress * cols - c) / 5);
        for (let r = 0; r < ROWS; r++) {
          const up = ROWS - r;
          let shade = 0;
          if (up <= tall) shade = Math.min(4, 1 + Math.floor((up / ROWS) * 3.2) + (fresh > 0 ? 1 : 0));
          ctx.fillStyle = shades[shade];
          ctx.beginPath();
          ctx.roundRect(c * step + gap / 2, r * step + gap / 2, step - gap, step - gap, step * 0.2);
          ctx.fill();
        }
      }
    };
    const tick = ms => {
      start ||= ms;
      const p = (ms - start) / 1000 / SWEEP;
      draw(Math.min(1, p));
      if (p > 1.35) { setTurn(n => n + 1); return; }
      raf = requestAnimationFrame(tick);
    };
    const size = new ResizeObserver(fit);
    size.observe(canvas);
    const view = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) { start = 0; raf = requestAnimationFrame(tick); }
    });
    view.observe(canvas);
    return () => { cancelAnimationFrame(raf); size.disconnect(); view.disconnect(); };
  }, [data, shades]);

  return (
    <div className="map">
      <span className="app-icon"><LuFootprints aria-hidden="true" /></span>
      <h2>{t.mapTitle}</h2>
      <p className="map-count"><b><CountUp key={name} from={0} to={data.hits.length} duration={1.2} /></b> {t.mapCount} {t.lower[name]}</p>
      <div className="panel map-panel">
        <canvas ref={ref} role="img" aria-label={t.mapNote} />
        <p className="scale">{t.less}{shades.map(s => <i key={s} style={{ background: s }} />)}{t.more}</p>
      </div>
      <p className="note">{t.mapNote}</p>
    </div>
  );
}
