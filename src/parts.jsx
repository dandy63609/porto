// Small shared pieces: the traffic lights, headings, project windows, icons.
import { FaGithub, FaInstagram, FaLinkedinIn, FaThreads } from 'react-icons/fa6';
import { useRef } from 'react';
import { LuArrowRight, LuChevronLeft, LuChevronRight, LuExternalLink, LuHouse, LuMail } from 'react-icons/lu';
import { SiCplusplus, SiCss, SiDart, SiFlutter, SiHtml5, SiJavascript, SiNodedotjs, SiPython } from 'react-icons/si';
import SpotlightCard from './reactbits/SpotlightCard.jsx';
import Dock from './reactbits/Dock.jsx';
import { useColors, useTheme } from './theme.js';
import { links } from './content.js';

export const Lights = () => <span className="lights" aria-hidden="true"><i /><i /><i /></span>;

export const Label = ({ children }) => <p className="label">{children}</p>;

export const Crumb = ({ t, here }) => (
  <p className="crumb"><a href="#home"><LuHouse aria-hidden="true" />{t.home}</a><span>/</span>{here}</p>
);

export const More = ({ href, children }) => (
  <p className="more"><a href={href}>{children}<LuArrowRight aria-hidden="true" /></a></p>
);

export function ProjectWindow({ project, t }) {
  const [title, body, kind] = t.items[project.id];
  return (
    <SpotlightCard className="win" theme={useTheme()} spotlightColor={useColors().light} intensity={0.1} spotlightSize={260} borderGlow={0.5}>
      <div className="win-bar">
        <Lights />
        <span>{kind}</span>
        {project.site && <a href={project.site} aria-label={`${title}, website`}><LuExternalLink /></a>}
        {project.repo && <a href={project.repo} aria-label={`${title}, GitHub`}><FaGithub /></a>}
      </div>
      <div className="win-body">
        <h3>{project.page ? <a href={`#${project.page}`}>{title}</a> : title}</h3>
        <p>{body}</p>
        <ul className="tags">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
      </div>
    </SpotlightCard>
  );
}

const TOOLS = [
  ['Python', SiPython], ['JavaScript', SiJavascript], ['Node.js', SiNodedotjs], ['HTML', SiHtml5],
  ['CSS', SiCss], ['C++', SiCplusplus], ['Flutter', SiFlutter], ['Dart', SiDart]
];

export const ToolDock = () => (
  <div className="dock-space">
    <Dock theme={useTheme()} items={TOOLS.map(([label, Icon]) => ({ label, icon: <Icon /> }))} baseItemSize={46} magnification={70} distance={150} panelHeight={64} gap={8} />
  </div>
);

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
