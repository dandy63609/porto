import { useEffect, useRef } from 'react';

// Light mode only: a grass court above the clouds, with mist and pollen drifting past.
const MOTES = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 9) % 100}%`, top: `${28 + ((i * 53) % 60)}%`, '--size': `${3 + ((i * 7) % 5)}px`, '--time': `${11 + ((i * 5) % 9)}s`, '--wait': `${-((i * 31) % 17)}s`
}));

export default function Backdrop({ home }) {
  const box = useRef(null);
  // Nothing drifts once you have scrolled past it.
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => box.current?.classList.toggle('still', !e.isIntersecting));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`backdrop${home ? '' : ' inner'}`} aria-hidden="true">
      <picture>
        <source media="(max-width: 680px)" srcSet="./scene/court-tall.webp" />
        <img src="./scene/court-wide.webp" srcSet="./scene/court-medium.webp 1400w, ./scene/court-wide.webp 2400w" sizes="100vw" alt="" />
      </picture>
      <i className="mist far" />
      <i className="mist near" />
      {home && MOTES.map((style, i) => <i key={i} className="mote" style={style} />)}
    </div>
  );
}
