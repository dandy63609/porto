import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { LuLanguages, LuMenu, LuX } from 'react-icons/lu';
import { About, Activities, Home, Projects, Stradio } from './pages.jsx';
import Certificates from './Certificates.jsx';
import { Social } from './parts.jsx';
import Backdrop from './Backdrop.jsx';
import ThemeSwitch from './ThemeSwitch.jsx';
import { Theme, startTheme } from './theme.js';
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
  const [theme, setTheme] = useState(startTheme);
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

  // The new look opens as a circle from the button, where the browser can do that.
  const switchTheme = e => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const change = () => flushSync(() => {
      document.documentElement.dataset.theme = next;
      setTheme(next);
    });
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    const box = e.currentTarget.getBoundingClientRect();
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); return; }
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(change).ready.then(() => document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    // The phone's status bar follows the page, not only the device setting.
    document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = theme === 'dark' ? '#0b0b0b' : '#f4f8f1'; });
  }, [theme]);

  const first = t.scenarios[part] ? part : 'swing';
  const view = page === 'about' ? <About t={t} part={part} /> : page === 'projects' ? <Projects t={t} />
    : page === 'stradio' ? <Stradio t={t} first={first} part={part} /> : page === 'activities' ? <Activities t={t} part={part} />
    : page === 'certificates' ? <Certificates t={t} lang={lang} /> : <Home t={t} />;

  const home = !['about', 'projects', 'stradio', 'activities', 'certificates'].includes(page);
  const themeLabel = theme === 'dark' ? t.toLight : t.toDark;

  return (
    <Theme.Provider value={theme}>
    {theme === 'light' && <Backdrop home={home} />}
    <div className={`window${home ? '' : ' on-inner'}`}>
      <header>
        <a className="home" href="#home">Dandy Adya Deswara</a>
        <nav className={menu ? 'open' : ''}>
          {Object.entries(t.nav).map(([id, name]) => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{name}</a>)}
        </nav>
        <div className="tools">
          <ThemeSwitch dark={theme === 'dark'} label={t.darkMode} title={themeLabel} onClick={switchTheme} />
          <button type="button" aria-label={t.switchTo} title={t.switchTo} onClick={() => setLang(lang === 'en' ? 'id' : 'en')}><LuLanguages /></button>
          <button type="button" className="burger" aria-label={t.menu} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <LuX /> : <LuMenu />}</button>
        </div>
      </header>
      <main key={page || 'home'}>{view}</main>
      <footer><Social />{links.email && <p><a className="mail" href={`mailto:${links.email}`}>{links.email}</a></p>}<p>{t.foot}</p></footer>
    </div>
    </Theme.Provider>
  );
}
