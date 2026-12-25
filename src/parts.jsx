// Small shared pieces: the traffic lights, headings, project windows, icons.
import { FaGithub, FaInstagram, FaLinkedinIn, FaThreads } from 'react-icons/fa6';
import { useEffect, useRef } from 'react';
import { LuArrowRight, LuChevronLeft, LuChevronRight, LuExternalLink, LuFileText, LuHouse, LuMail, LuMessageCircle } from 'react-icons/lu';
import { SiCplusplus, SiCss, SiDart, SiExpress, SiFastapi, SiFlutter, SiHtml5, SiJavascript, SiNextdotjs, SiNodedotjs, SiPython, SiReact, SiSupabase, SiTypescript } from 'react-icons/si';
import SpotlightCard from './reactbits/SpotlightCard.jsx';
import Dock from './reactbits/Dock.jsx';
import { useColors, useTheme } from './theme.js';
import { cv, links } from './content.js';

export const Lights = () => <span className="lights" aria-hidden="true"><i /><i /><i /></span>;

export const Label = ({ children }) => <p className="label">{children}</p>;

export const Crumb = ({ t, here }) => (
  <p className="crumb"><a href="#home"><LuHouse aria-hidden="true" />{t.home}</a><span>/</span>{here}</p>
);

export const More = ({ href, children }) => (
  <p className="more"><a href={href}>{children}<LuArrowRight aria-hidden="true" /></a></p>
);

// Stradio's own picture: start, run, share. The phones wait in one stack and fan out the first time you see them.
function Phones({ label }) {
  const box = useRef(null);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { e.target.classList.add('seen'); watch.disconnect(); }
    }, { threshold: 0.45 });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return <div className="win-shot phones" ref={box} role="img" aria-label={label}><div>{['start', 'live', 'share'].map(n => <img key={n} src={`./scene/phone-${n}.webp`} alt="" width="420" height="909" />)}</div></div>;
}

// One project as a small Mac window. `wide` puts the picture beside the text.
export function ProjectWindow({ project, t, wide }) {
  const { id, image, page, site, repo, tags } = project;
  const [title, body, kind, role] = t.items[id];
  const to = page ? `#${page}` : site || repo;
  return (
    <SpotlightCard className={`win${wide ? ' wide' : ''}`} theme={useTheme()} spotlightColor={useColors().light} intensity={0.1} spotlightSize={260} borderGlow={0.5}>
      <div className="win-bar">
        <Lights />
        <span>{kind}</span>
        {site && <a href={site} aria-label={`${title}, website`}><LuExternalLink /></a>}
        {repo && <a href={repo} aria-label={`${title}, GitHub`}><FaGithub /></a>}
      </div>
      {wide && image === 'shot-stradio.webp' ? <Phones label={`${title}, screenshots`} /> : image && <img className="win-shot" src={`./media/${image}`} alt={`${title}, screenshot`} width="1200" height="750" loading="lazy" />}
      <div className="win-body">
        <h3>{to ? <a href={to}>{title}</a> : title}</h3>
        <p>{body}</p>
        {role && <p className="my-part"><b>{t.myPart}</b> {role}</p>}
        <ul className="tags">{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
        {page && <a className="pill go" href="#stradio-lab">{t.openLab}<LuArrowRight aria-hidden="true" /></a>}
      </div>
    </SpotlightCard>
  );
}

// What I'm looking for, with the two things to do about it.
export const Contact = ({ t }) => (
  <div className="pills">
    <a className="pill first glow" href={hello}><LuMessageCircle aria-hidden="true" />{t.hello}</a>
    {cv && <a className="pill" href={cv} target="_blank" rel="noreferrer"><LuFileText aria-hidden="true" />{t.cv}</a>}
  </div>
);

const TOOLS = [
  ['Python', SiPython], ['JavaScript', SiJavascript], ['Node.js', SiNodedotjs], ['HTML', SiHtml5],
  ['CSS', SiCss], ['C++', SiCplusplus], ['React', SiReact], ['Next.js', SiNextdotjs], ['TypeScript', SiTypescript],
  ['FastAPI', SiFastapi], ['Express', SiExpress], ['Supabase', SiSupabase], ['Flutter', SiFlutter], ['Dart', SiDart]
];

// One row of tools, or two on a phone so the icons stay readable.
const ROWS = matchMedia('(max-width: 680px)').matches ? [TOOLS.slice(0, 7), TOOLS.slice(7)] : [TOOLS];
export const ToolDock = () => {
  const theme = useTheme();
  return ROWS.map(row => (
    <div className="dock-space" key={row[0][0]}>
      <Dock theme={theme} items={row.map(([label, Icon]) => ({ label, icon: <Icon /> }))} baseItemSize={46} magnification={70} distance={150} panelHeight={64} gap={8} />
    </div>
  ));
};

export function Social() {
  const list = [['GitHub', FaGithub, links.github], ['LinkedIn', FaLinkedinIn, links.linkedin], ['Instagram', FaInstagram, links.instagram], ['Threads', FaThreads, links.threads], ['Email', LuMail, links.email && `mailto:${links.email}`]];
  return <div className="social">{list.filter(l => l[2]).map(([name, Icon, url]) => <a key={name} href={url} aria-label={name}><Icon /></a>)}</div>;
}

export const hello = links.email ? `mailto:${links.email}` : links.linkedin;

// A Mac window full of photos that scrolls sideways.
export function Gallery({ names, title, t }) {
  const row = useRef(null);
  const go = way => row.current.scrollBy({ left: way * row.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <div className="gallery panel">
      <div className="win-bar">
        <Lights />
        {names.length > 1 && <span className="arrows">
          <button type="button" aria-label={t.prev} onClick={() => go(-1)}><LuChevronLeft /></button>
          <button type="button" aria-label={t.next} onClick={() => go(1)}><LuChevronRight /></button>
        </span>}
      </div>
      <div className={`photos${names.length > 1 ? '' : ' one'}`} ref={row} tabIndex={names.length > 1 ? 0 : undefined}>
        {names.map((n, i) => <img key={n} src={`./media/${n}`} alt={`${title}, ${i + 1}`} loading="lazy" />)}
      </div>
    </div>
  );
}
