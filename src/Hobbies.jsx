import { useEffect, useRef } from 'react';
import { FaChessKnight } from 'react-icons/fa6';
import TennisCourt from './TennisCourt.jsx';
import { Label } from './parts.jsx';
import { hobbies } from './content.js';

// One small line drawing per hobby. Each moves once when it appears, and again when you point at it.
const DRAWINGS = {
  chess: (
    <>
      <path className="faint" d="M48 14h72v72H48ZM72 14v72M96 14v72M48 38h72M48 62h72" />
      <g className="knight"><FaChessKnight x="51" y="65" width="18" height="18" /></g>
    </>
  ),
  read: (
    <>
      <path d="M84 30C72 22 56 20 40 22v48c16-2 32 0 44 8 12-8 28-10 44-8V22c-16-2-32 0-44 8ZM84 30v48" />
      <path className="leaf" d="M84 30c12-8 28-10 40-8v46c-12-2-28 0-40 8Z" />
    </>
  ),
  gym: (
    <>
      <path className="faint" d="M24 84h120" />
      <g className="bar"><path d="M28 56h112M46 34v44M54 40v32M122 34v44M114 40v32M38 48v16M130 48v16" /></g>
    </>
  ),
  mma: (
    <>
      <path className="faint" d="M66 8h36l25 25v34l-25 25H66L41 67V33Z" />
      <path className="ring" pathLength="1" d="M66 8h36l25 25v34l-25 25H66L41 67V33Z" />
      <path d="M74 27h20l14 14v18L94 73H74L60 59V41Z" />
    </>
  ),
  movie: (
    <>
      <path d="M46 40h76v44H46ZM46 52h76" />
      <g className="clap"><path d="M46 40V28h76v12ZM60 28l-8 12M80 28l-8 12M100 28l-8 12M118 28l-8 12" /></g>
    </>
  ),
  other: <circle cx="84" cy="50" r="26" />
};

export default function Hobbies({ t }) {
  const grid = useRef(null);
  useEffect(() => {
    if (!grid.current) return;
    const view = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('seen'); view.unobserve(e.target); }
    }), { threshold: 0.6 });
    const box = grid.current;
    // Once the first move is over, pointing at the tile can start it again.
    const done = e => e.target.closest('.hobby')?.classList.remove('seen');
    box.querySelectorAll('.hobby').forEach(x => view.observe(x));
    box.addEventListener('animationend', done);
    return () => { view.disconnect(); box.removeEventListener('animationend', done); };
  }, []);

  if (!hobbies.length) return null;
  return (
    <section className="line" id="hobbies">
      <Label>04 / {t.hobbyLabel}</Label>
      <h2>{t.hobbyTitle}</h2>
      <div className="hobbies" ref={grid}>
        {hobbies.map(({ id, icon }) => {
          const [title, note] = t.hobbyText[id];
          return (
            <div key={id} className={`hobby ${icon}`}>
              {icon === 'tennis' ? <TennisCourt t={t} /> : <svg viewBox="0 0 168 100" aria-hidden="true">{DRAWINGS[icon] || DRAWINGS.other}</svg>}
              <h3>{title}</h3>
              {note && <p className="hobby-note">{note}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// A ball that bounces once along the line between two sections.
export function BouncingBall() {
  const ref = useRef(null);
  useEffect(() => {
    const view = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { e.target.classList.add('go'); view.disconnect(); }
    }, { rootMargin: '0px 0px -30% 0px' });
    view.observe(ref.current);
    return () => view.disconnect();
  }, []);
  return <span className="bounce" ref={ref} aria-hidden="true"><i /></span>;
}
