import { useEffect, useMemo, useRef, useState } from 'react';
import { FaGithub } from 'react-icons/fa6';
import Curve from './Curve.jsx';
import CountUp from './reactbits/CountUp.jsx';
import saved from './data/github.json';
import { useColors } from './theme.js';
import { links } from './content.js';

const user = links.github?.split('/').filter(Boolean).pop() || '';

const phone = matchMedia('(max-width: 680px)').matches; // phones show the latest 26 weeks

// Your real GitHub activity. Starts from the saved copy, then asks for today's numbers.
export default function GithubMap({ t }) {
  const [data, setData] = useState(saved.user === user ? saved : null);
  const [seen, setSeen] = useState(false);
  const box = useRef(null);
  const { shades } = useColors();

  useEffect(() => {
    if (!user) return;
    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => setData({ total: d.total.lastYear, start: d.contributions[0].date, levels: d.contributions.map(c => c.level).join('') }))
      .catch(() => {}); // offline or blocked: the saved copy stays
  }, []);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.3 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [Boolean(data)]);

  // One column per week, Sunday on top. Keep the latest 53 weeks.
  const weeks = useMemo(() => {
    if (!data) return [];
    const blank = new Date(`${data.start}T00:00:00Z`).getUTCDay();
    const days = [...Array(blank).fill(null), ...data.levels].map(d => (d === null ? null : Number(d)));
    const list = [];
    for (let i = 0; i < days.length; i += 7) list.push(days.slice(i, i + 7));
    return list.slice(-53);
  }, [data]);
  const activity = weeks.slice(phone ? -26 : 0).map(week => week.reduce((sum, level) => sum + (level || 0), 0));

  if (!data) return null;
  return (
    <div className="map" ref={box}>
      <a className="app-icon" href={links.github} aria-label={`GitHub, ${user}`}><FaGithub aria-hidden="true" /></a>
      <h2>{t.ghTitle}</h2>
      <p className="map-count"><b><CountUp from={0} to={data.total} duration={1.4} /></b> {t.ghCount}</p>
      <div className="panel map-panel">
        <Curve values={activity} on={seen} />
        <div className={`weeks${seen ? ' on' : ''}`} role="img" aria-label={`${data.total} ${t.ghCount}`}>
          {weeks.map((week, w) => (
            <span key={w} style={{ '--w': w }}>{week.map((level, d) => <i key={d} style={{ background: level === null ? 'none' : shades[level] }} />)}</span>
          ))}
        </div>
        <p className="scale">{t.ghLess}{shades.map(s => <i key={s} style={{ background: s }} />)}{t.ghMore}</p>
      </div>
    </div>
  );
}
