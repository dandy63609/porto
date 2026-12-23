import { useEffect, useState } from 'react';
import { LuLanguages, LuMenu, LuX } from 'react-icons/lu';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { About, Activities, Home, Projects, Stradio } from './pages.jsx';
import Certificates from './Certificates.jsx';
import { Lights, Social } from './parts.jsx';
import { links, text } from './content.js';

const savedLang = () => {
  try { return localStorage.getItem('lang') === 'id' ? 'id' : 'en'; } catch { return 'en'; }
};
// The address decides the page: #about, #projects, #activities, #certificates, #stradio.
// A second word opens one part of it, for example #stradio-run or #activities-niaga.
const readHash = () => location.hash.slice(1).split('-');

export default function App() {
  const [lang, setLang] = useState(savedLang);
  const [[page, part], setRoute] = useState(readHash);
  const [menu, setMenu] = useState(false);
  const t = text[lang];

  useEffect(() => {
    const go = () => { setRoute(readHash()); setMenu(false); scrollTo(0, 0); };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('lang', lang); } catch { /* private mode */ }
  }, [lang]);
  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }, [lang, page]);

  const first = t.scenarios[part] ? part : 'swing';
  const view = page === 'about' ? <About t={t} /> : page === 'projects' ? <Projects t={t} />
    : page === 'stradio' ? <Stradio t={t} first={first} /> : page === 'activities' ? <Activities t={t} part={part} />
    : page === 'certificates' ? <Certificates t={t} lang={lang} /> : <Home t={t} />;

  return (
    <div className="window">
      <header>
        <a className="home" href="#home" aria-label={t.home}><Lights /></a>
        <nav className={menu ? 'open' : ''}>
          {Object.entries(t.nav).map(([id, name]) => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{name}</a>)}
        </nav>
        <div className="tools">
          <button type="button" aria-label={t.switchTo} title={t.switchTo} onClick={() => setLang(lang === 'en' ? 'id' : 'en')}><LuLanguages /></button>
          <button type="button" className="burger" aria-label={t.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <LuX /> : <LuMenu />}</button>
        </div>
      </header>
      <main key={page || 'home'}>{view}</main>
      <footer><Social />{links.email && <p><a className="mail" href={`mailto:${links.email}`}>{links.email}</a></p>}<p>{t.foot}</p></footer>
    </div>
  );
}
