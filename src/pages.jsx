import { useEffect, useState } from 'react';
import { LuArrowRight, LuExternalLink, LuLayers, LuMessageCircle, LuSearch } from 'react-icons/lu';
import { FaGithub } from 'react-icons/fa6';
import BlurText from './reactbits/BlurText.jsx';
import TiltedCard from './reactbits/TiltedCard.jsx';
import LogoLoop from './reactbits/LogoLoop.jsx';
import Magnet from './reactbits/Magnet.jsx';
import ASCIIPhoto from './reactbits/ASCIIPhoto.jsx';
import StepTrace, { useSteps } from './StepTrace.jsx';
import StepLab from './StepLab.jsx';
import StepMap from './StepMap.jsx';
import GithubMap from './GithubMap.jsx';
import Hobbies, { BouncingBall } from './Hobbies.jsx';
import { Contact, Crumb, Gallery, Label, More, ProjectWindow, ToolDock, hello } from './parts.jsx';
import { activities, cutout, photo, projects } from './content.js';
import { useTheme } from './theme.js';

const Name = () => (
  <div role="heading" aria-level="1"><BlurText className="name" text="Dandy Adya Deswara" delay={110} trigger="load" direction="bottom" distance={18} /></div>
);

const Portrait = ({ size }) => (
  <TiltedCard
    className="portrait" imageSrc={photo || undefined} altText="Dandy Adya Deswara" showTooltip={false}
    containerWidth={`${size}px`} containerHeight={`${size}px`} imageWidth={`${size}px`} imageHeight={`${size}px`}
    radius={16} rotateAmplitude={10} glare={0.35}
  >
    {!photo && <span className="monogram" style={{ fontSize: size * 0.56 }} aria-hidden="true">D</span>}
  </TiltedCard>
);

const small = matchMedia('(max-width: 680px)').matches; // phones get a small portrait beside the name

// Dark mode draws the cut-out in characters. The real photo stays underneath for light mode, screen readers and browsers that can't.
function Me() {
  const dark = useTheme() === 'dark';
  const [ascii, setAscii] = useState(false);
  return (
    <div className={`me${dark && ascii ? ' ascii' : ''}`}>
      <img src={cutout} alt="Dandy Adya Deswara" width="1200" height="1483" />
      {dark && <ASCIIPhoto src={cutout} asciiFontSize={small ? 5 : 6} onReady={setAscii} />}
    </div>
  );
}

function Tile({ name, t }) {
  const data = useSteps(name, false, true);
  const meta = [`${data.hits.length} ${t.steps}`];
  if (data.extra) meta.push(`${data.extra} ${t.falseSteps}`);
  if (data.missed) meta.push(`${data.missed} ${t.missedSteps}`);
  return (
    <a className={`tile ${name}`} href={`#stradio-${name}`}>
      <StepTrace data={data} height={170} label={t.chart} />
      <h3>{t.tiles[name]}</h3>
      <p>{meta.map(m => <span key={m}>{m}</span>)}</p>
    </a>
  );
}

export function Home({ t }) {
  return (
    <>
      <section className={`hero${cutout ? ' with-me' : ''}`}>
        <div className="hero-text">
          <Name />
          <p className="pitch"><span>{t.role}</span> {t.pitch}</p>
          <div className="pills">
            <Magnet padding={30} magnetStrength={6}><a className="pill glow" href={hello}><LuMessageCircle aria-hidden="true" />{t.hello}</a></Magnet>
            <Magnet padding={30} magnetStrength={6}><a className="pill" href="#projects"><LuLayers aria-hidden="true" />{t.see}</a></Magnet>
          </div>
        </div>
        {cutout ? <Me /> : <Portrait size={small ? 96 : 242} />}
        <a className="court-note" href="#about-hobbies">{t.courtNote}<LuArrowRight aria-hidden="true" /></a>
      </section>

      <div className="strip">
        <LogoLoop logos={t.strip.map(s => ({ node: <span className="strip-item">{s}<i /></span>, title: s }))} speed={35} logoHeight={20} gap={36} ariaLabel={t.strip.join(', ')} />
      </div>

      <section>
        <div className="head">
          <div><Label>01 / {t.workLabel}</Label><h2>{t.workTitle}</h2></div>
          <p>{t.workIntro}</p>
        </div>
        <div className="wins picked">{projects.slice(0, 5).map((p, i) => <ProjectWindow key={p.id} project={p} t={t} wide={i === 0 && Boolean(p.image)} />)}</div>
        <More href="#projects">{t.all}</More>
      </section>

      <section className="line">
        <BouncingBall />
        <div className="head flip">
          <p>{t.actIntro}</p>
          <div><Label>02 / {t.actLabel}</Label><h2>{t.actTitle}</h2></div>
        </div>
        <div className="panel tiles">
          {activities.slice(0, 5).map(({ id, photos }) => (
            <a key={id} className="tile shot" href={`#activities-${id}`}>
              {photos[0] && <img src={`./media/${photos[0]}`} alt="" loading="lazy" />}
              <h3>{t.acts[id][0]}</h3>
              <p>{t.acts[id][1]}</p>
            </a>
          ))}
        </div>
        <More href="#activities">{t.actAll}</More>
      </section>

      <section className="line center">
        <BouncingBall />
        <GithubMap t={t} />
        <p className="quote">{t.statement}</p>
        <ToolDock />
        <p className="mono-note">{t.toolsNote}</p>
      </section>

      <section className="line center looking">
        <h2>{t.lookTitle}</h2>
        <p>{t.lookBody}</p>
        <Contact t={t} />
      </section>
    </>
  );
}

export function About({ t, part }) {
  useEffect(() => { if (part) document.getElementById(part)?.scrollIntoView(); }, [part]);
  return (
    <>
      <section className="bio">
        <Crumb t={t} here={t.bioLabel} />
        <div className="bio-head">
          <Portrait size={small ? 84 : 104} />
          <div><Name /><p className="pitch small">{t.bioRole[0]} <span>{t.bioRole[1]}</span></p></div>
        </div>
        {t.bio.map(p => <p key={p}>{p}</p>)}
      </section>

      <section className="line two">
        <div>
          <Label>01 / {t.storyLabel}</Label><h2>{t.storyTitle}</h2>
          <div className="left"><More href="#activities">{t.actAll}</More></div>
        </div>
        <ol className="path draws">{t.story.map(([year, a, b]) => <li key={year + a}><h3>{a} <time>{year}</time></h3><p>{b}</p></li>)}</ol>
      </section>

      <section className="line two rev">
        <div>{t.team.map(p => <p key={p}>{p}</p>)}</div>
        <div className="right"><Label>02 / {t.teamLabel}</Label><h2>{t.teamTitle}</h2></div>
      </section>

      <section className="line">
        <Label>03 / {t.factsLabel}</Label><h2>{t.factsTitle}</h2>
        <dl className="facts">{t.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>

      <Hobbies t={t} />

      <section className="line center looking">
        <h2>{t.closing}</h2>
        <p>{t.lookTitle} {t.lookBody}</p>
        <Contact t={t} />
      </section>
    </>
  );
}

export function Projects({ t }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = projects.filter(p => [...t.items[p.id], ...p.tags].join(' ').toLowerCase().includes(q));
  return (
    <section className="page">
      <Crumb t={t} here={t.nav.projects} />
      <h1>{t.projectsTitle}</h1>
      <p>{t.workIntro}</p>
      <label className="search"><LuSearch aria-hidden="true" /><input id="project-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} /></label>
      <div className="wins">{found.map(p => <ProjectWindow key={p.id} project={p} t={t} />)}</div>
      {!found.length && <p>{t.none}</p>}
    </section>
  );
}

export function Stradio({ t, first, part }) {
  useEffect(() => { if (part) document.getElementById('lab')?.scrollIntoView(); }, [part]);
  const { image, site, repo } = projects.find(p => p.page === 'stradio') || {};
  return (
    <>
    <section className="page">
      <Crumb t={t} here={t.stTitle} />
      <h1>{t.stTitle}</h1>
      <p className="lead">{t.stLead}</p>
      <div className="pills">
        <a className="pill first" href="#stradio-lab">{t.openLab}<LuArrowRight aria-hidden="true" /></a>
        {site && <a className="pill" href={site}><LuExternalLink aria-hidden="true" />{t.visit}</a>}
        {repo && <a className="pill" href={repo}><FaGithub aria-hidden="true" />GitHub</a>}
      </div>
      {image && <img className="big-shot" src={`./media/${image}`} alt={t.stTitle} width="1200" height="750" />}
      <dl className="about-app">{t.stFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    <section className="line" id="lab">
      <h2>{t.labTitle}</h2>
      <p>{t.labIntro}</p>
      <div className="panel lab-panel"><StepLab key={first} t={t} first={first} /></div>
    </section>
    <section className="line center"><StepMap t={t} /></section>
    <section className="line">
      <div className="head"><h2>{t.stradioTitle}</h2><p>{t.stradioIntro}</p></div>
      <div className="panel tiles">{Object.keys(t.tiles).map(n => <Tile key={n} name={n} t={t} />)}</div>
    </section>
    <section className="line two">
      <h2>{t.pathTitle}</h2>
      <ol className="path">{t.path.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
    </section>
    </>
  );
}

export function Activities({ t, part }) {
  useEffect(() => { document.getElementById(`act-${part}`)?.scrollIntoView(); }, [part]);
  return (
    <>
      <section className="page">
        <Crumb t={t} here={t.actPage} />
        <h1>{t.actTitle}</h1>
        <p>{t.actIntro}</p>
      </section>
      {activities.map(({ id, photos }) => {
        const [title, when, body, numbers] = t.acts[id];
        return (
          <section key={id} id={`act-${id}`} className="line act">
            <div className="act-text">
              <Label>{when}</Label>
              <h2>{title}</h2>
              <p>{body}</p>
              {numbers.length > 0 && <dl>{numbers.map(([n, what]) => <div key={what}><dd>{n}</dd><dt>{what}</dt></div>)}</dl>}
            </div>
            {photos.length > 0 && <Gallery names={photos} title={title} t={t} />}
          </section>
        );
      })}
    </>
  );
}
