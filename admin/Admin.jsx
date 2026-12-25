import { useEffect, useRef, useState } from 'react';
import { LuAward, LuCamera, LuCloudUpload, LuExternalLink, LuHeart, LuLayers, LuMilestone, LuType, LuUser } from 'react-icons/lu';
import { gitPublish, gitStatus, load, save } from './api.js';
import { Both, Field, ListEditor, ManyImages, OneImage, OnePdf, Rows } from './fields.jsx';

const two = () => ({ en: '', id: '' });
const newId = () => `x${Date.now().toString(36)}`;
const TYPES = [['award', 'Award'], ['business', 'Business'], ['tech', 'Technology'], ['lead', 'Leadership'], ['skill', 'Skill']];
const link = v => (v && !/^[a-z]+:/i.test(v) && v.includes('.') ? `https://${v}` : v.trim());

/* ---------- Pages of the admin ---------- */

function Profile({ data, set, onError }) {
  const text = (key, label, area) => (
    <Both label={label} area={area} value={{ en: data.text.en[key], id: data.text.id[key] }}
      onChange={v => set({ ...data, text: { en: { ...data.text.en, [key]: v.en }, id: { ...data.text.id, [key]: v.id } } })} />
  );
  const links = [['email', 'Email'], ['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['threads', 'Threads']];
  return (
    <div className="form">
      <h2>Profile and links</h2>
      <OneImage label="Home page photo, without background" mode="clear" name="cutout" value={data.cutout} onChange={cutout => set({ ...data, cutout })} onError={onError}
        hint="Use a PNG with the background removed (remove.bg does this for free). If you remove it, the portrait below is shown instead." />
      <OneImage label="Portrait on the About page" mode="square" name="portrait" value={data.photo} onChange={photo => set({ ...data, photo })} onError={onError} />
      <OnePdf label="CV" value={data.cv} onChange={cv => set({ ...data, cv })} onError={onError} hint="A PDF. Anyone can open it, so leave out your phone number and home address." />
      {text('lookTitle', 'What you’re looking for')}
      {text('lookBody', 'More about that', true)}
      {text('role', 'Who you are')}
      {text('pitch', 'What you’re building')}
      {text('statement', 'Quote on the home page')}
      <div className="grid">
        {links.map(([key, label]) => (
          <Field key={key} label={label} type={key === 'email' ? 'email' : 'url'} placeholder={key === 'email' ? '' : 'https://'} value={data.links[key]}
            onChange={v => set({ ...data, links: { ...data.links, [key]: v } })}
            onBlur={e => key !== 'email' && set({ ...data, links: { ...data.links, [key]: link(e.target.value) } })} />
        ))}
      </div>
      <p>Leave a link empty to hide its icon. “Say hello” opens your email, or LinkedIn if there is no email.</p>
    </div>
  );
}

const Projects = ({ data, set, onError }) => (
  <ListEditor list={data.projects} onChange={projects => set({ ...data, projects })} add="Add project" note="The first five show on the home page. The first one is the large card."
    blank={() => ({ id: newId(), title: two(), body: two(), role: two(), kind: two(), tags: [], image: '', repo: '', site: '', page: '' })}
    title={p => p.title.en || p.title.id} detail={p => p.kind.en || p.kind.id}>
    {(p, put) => (
      <>
        <Both label="Name" value={p.title} onChange={title => put({ ...p, title })} />
        <Both label="Description" area value={p.body} onChange={body => put({ ...p, body })} />
        <Both label="What you did" area value={p.role || two()} onChange={role => put({ ...p, role })} />
        <OneImage label="Screenshot" mode="wide" name={`shot-${p.title.en || 'project'}`} value={p.image} onChange={image => put({ ...p, image })} onError={onError}
          hint="Wide pictures fit best. Hide private things such as real names and phone numbers first." />
        <Both label="Small label" value={p.kind} onChange={kind => put({ ...p, kind })} />
        <Tags value={p.tags} onChange={tags => put({ ...p, tags })} />
        <div className="grid">
          <Field label="GitHub repo" type="url" placeholder="https://" value={p.repo} onChange={repo => put({ ...p, repo })} onBlur={e => put({ ...p, repo: link(e.target.value) })} />
          <Field label="Live website" type="url" placeholder="https://" value={p.site} onChange={site => put({ ...p, site })} onBlur={e => put({ ...p, site: link(e.target.value) })} />
        </div>
      </>
    )}
  </ListEditor>
);

// Keeps what you type (commas and spaces included) while saving a clean list.
function Tags({ value, onChange }) {
  const [typed, setTyped] = useState(value.join(', '));
  return <Field label="Tags" hint="Separate them with commas." value={typed} onChange={v => { setTyped(v); onChange(v.split(',').map(s => s.trim()).filter(Boolean)); }} />;
}

const Activities = ({ data, set, onError }) => (
  <ListEditor list={data.activities} onChange={activities => set({ ...data, activities })} add="Add activity" note="The first five show on the home page. The first one is the large tile."
    blank={() => ({ id: newId(), title: two(), when: two(), body: two(), numbers: [], photos: [] })}
    title={a => a.title.en || a.title.id} detail={a => a.when.en || a.when.id}>
    {(a, put) => (
      <>
        <Both label="Title" value={a.title} onChange={title => put({ ...a, title })} />
        <Both label="When or where" value={a.when} onChange={when => put({ ...a, when })} />
        <Both label="Story" area value={a.body} onChange={body => put({ ...a, body })} />
        <ManyImages name={a.title.en || a.title.id || 'activity'} value={a.photos} onChange={photos => put({ ...a, photos })} onError={onError} />
        <h3>Key numbers</h3>
        <Rows list={a.numbers} onChange={numbers => put({ ...a, numbers })} blank={() => ({ value: two(), label: two() })} add="Add number" name="number">
          {(n, putN) => <><Both label="Number" value={n.value} onChange={value => putN({ ...n, value })} /><Both label="What it means" value={n.label} onChange={label => putN({ ...n, label })} /></>}
        </Rows>
      </>
    )}
  </ListEditor>
);

const Certificates = ({ data, set, onError }) => (
  <ListEditor list={data.certificates} onChange={certificates => set({ ...data, certificates })} add="Add certificate"
    blank={() => ({ image: '', type: 'tech', title: '', by: '', date: '' })} title={c => c.title} detail={c => [c.hidden && 'Hidden', c.by, c.date].filter(Boolean).join(', ')}>
    {(c, put) => (
      <>
        <OneImage label="Certificate" mode="bottom" name={`cert-${c.title || 'new'}`} value={c.image} onChange={image => put({ ...c, image })} onError={onError} />
        <Field label="Title" value={c.title} onChange={title => put({ ...c, title })} />
        <Field label="Given by" value={c.by} onChange={by => put({ ...c, by })} />
        <label className="check"><input type="checkbox" checked={!c.hidden} onChange={e => put({ ...c, hidden: !e.target.checked })} />Show on the website</label>
        <div className="grid">
          <div className="field"><label htmlFor="cert-type">Type</label>
            <select id="cert-type" value={c.type} onChange={e => put({ ...c, type: e.target.value })}>{TYPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
          <Field label="Date" placeholder="2026-12" hint="Year and month like 2026-12, or only the year." value={c.date} onChange={date => put({ ...c, date })} />
        </div>
      </>
    )}
  </ListEditor>
);

const DRAWINGS = [['tennis', 'Tennis court (playable, large)'], ['chess', 'Chess'], ['read', 'Book'], ['gym', 'Barbell'], ['mma', 'Octagon'], ['movie', 'Film clapper'], ['other', 'Simple circle']];

const Hobbies = ({ data, set }) => (
  <ListEditor list={data.hobbies} onChange={hobbies => set({ ...data, hobbies })} add="Add hobby" note="Shown on the About page."
    blank={() => ({ id: newId(), icon: 'other', title: two(), note: two() })} title={h => h.title.en || h.title.id} detail={h => h.note.en || h.note.id}>
    {(h, put) => (
      <>
        <Both label="Hobby" value={h.title} onChange={title => put({ ...h, title })} />
        <Both label="Short note, optional" value={h.note} onChange={note => put({ ...h, note })} />
        <div className="field"><label htmlFor="hobby-icon">Drawing</label>
          <select id="hobby-icon" value={h.icon} onChange={e => put({ ...h, icon: e.target.value })}>{DRAWINGS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
      </>
    )}
  </ListEditor>
);

const About = ({ data, set }) => (
  <div className="form">
    <h2>Timeline</h2>
    <Rows list={data.story} onChange={story => set({ ...data, story })} blank={() => ({ year: String(new Date().getFullYear()), title: two(), body: two() })} add="Add year" name="step">
      {(s, put) => <><Field label="Year" value={s.year} onChange={year => put({ ...s, year })} /><Both label="Title" value={s.title} onChange={title => put({ ...s, title })} /><Both label="What happened" value={s.body} onChange={body => put({ ...s, body })} /></>}
    </Rows>
    <h2>In short</h2>
    <Rows list={data.facts} onChange={facts => set({ ...data, facts })} blank={() => ({ label: two(), value: two() })} add="Add fact" name="fact">
      {(f, put) => <><Both label="Label" value={f.label} onChange={label => put({ ...f, label })} /><Both label="Value" value={f.value} onChange={value => put({ ...f, value })} /></>}
    </Rows>
  </div>
);

// Every remaining text on the site, found automatically.
const GROUPS = [
  ['Home', ['hello', 'see', 'strip', 'workLabel', 'workTitle', 'workIntro', 'all', 'actLabel', 'actTitle', 'actIntro', 'actAll', 'ghTitle', 'ghCount', 'toolsNote', 'courtNote', 'cv']],
  ['About', ['bioLabel', 'bioRole', 'bio', 'storyLabel', 'storyTitle', 'teamLabel', 'teamTitle', 'team', 'factsLabel', 'factsTitle', 'hobbyLabel', 'hobbyTitle', 'playMouse', 'playTouch', 'rally', 'best', 'closing']],
  ['Projects, activities and certificates', ['projectsTitle', 'myPart', 'visit', 'search', 'none', 'actPage', 'certLabel', 'certIntro', 'types', 'noImage']],
  ['Stradio', ['stTitle', 'stLead', 'stFacts', 'openLab', 'labTitle', 'labIntro', 'labNote', 'stradioTitle', 'stradioIntro', 'tiles', 'pathTitle', 'path', 'mapTitle', 'mapCount', 'mapNote', 'lower', 'scenarios']]
];
const ELSEWHERE = ['role', 'pitch', 'statement', 'lookTitle', 'lookBody'];
const words = key => key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

function Texts({ data, set }) {
  const [find, setFind] = useState('');
  const get = (lang, path) => path.reduce((o, k) => o?.[k], data.text[lang]);
  const put = (lang, path, value) => {
    const next = structuredClone(data.text);
    path.slice(0, -1).reduce((o, k) => o[k], next[lang])[path.at(-1)] = value;
    return next;
  };
  const leaves = path => {
    const v = get('en', path);
    return v && typeof v === 'object' ? Object.keys(v).flatMap(k => leaves([...path, k])) : [path];
  };
  const known = GROUPS.flatMap(g => g[1]);
  const groups = [...GROUPS, ['Buttons and labels', Object.keys(data.text.en).filter(k => !known.includes(k) && !ELSEWHERE.includes(k))]];
  const q = find.toLowerCase();
  return (
    <div className="form">
      <h2>All other text</h2>
      <Field label="Find a text" type="search" value={find} onChange={setFind} placeholder="Type any word from the website" />
      {groups.map(([name, keys]) => {
        const shown = keys.flatMap(k => leaves([k])).filter(p => !q || `${p.join(' ')} ${get('en', p)} ${get('id', p)}`.toLowerCase().includes(q));
        return shown.length > 0 && (
          <details key={name + Boolean(q)} open={Boolean(q)}>
            <summary>{name} <small>{shown.length}</small></summary>
            {shown.map(p => (
              <Both key={p.join('.')} label={p.map((k, i) => (/^\d+$/.test(k) ? Number(k) + 1 : i ? k : words(k))).join(' ')} area={(get('en', p) || '').length > 60}
                value={{ en: get('en', p), id: get('id', p) }}
                onChange={v => set({ ...data, text: v.en !== get('en', p) ? put('en', p, v.en) : put('id', p, v.id) })} />
            ))}
          </details>
        );
      })}
    </div>
  );
}

function Publish({ dirty, onError }) {
  const [git, setGit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { gitStatus().then(setGit).catch(e => onError(e.message)); }, [dirty]);
  const go = async () => {
    setBusy(true); setDone(false); onError('');
    try { setGit(await gitPublish()); setDone(true); } catch (e) { onError(`GitHub didn’t accept it. ${e.message}`); }
    setBusy(false);
  };
  if (!git) return <div className="form"><h2>Publish</h2><p>Checking…</p></div>;
  const pending = git.changed > 0 || git.waiting > 0;
  return (
    <div className="form">
      <h2>Publish</h2>
      {!git.repo && <p>This folder isn’t a Git repository yet. Run <code>git init</code> in it first.</p>}
      {git.repo && !git.remote && (
        <>
          <p>Saved changes are on your computer. To put them online from here, connect a GitHub repository once:</p>
          <ol>
            <li>Create an empty repository on <a href="https://github.com/new" target="_blank" rel="noreferrer">github.com/new</a>, without a README.</li>
            <li>In this project’s folder, run the line below with your repository’s name.</li>
          </ol>
          <pre>git remote add origin https://github.com/dandy63609/YOUR-REPO.git</pre>
          <p>Then open this page again.</p>
        </>
      )}
      {git.remote && (
        <>
          <p>Sends your saved content to <a href={git.remote.replace(/\.git$/, '')} target="_blank" rel="noreferrer">{git.remote.replace(/^https:\/\/|\.git$/g, '')}</a>. If your hosting is connected to that repository, the website updates by itself.</p>
          <p className="big">{dirty ? 'Save your changes first.' : pending ? 'There are saved changes to publish.' : done ? 'Published to GitHub.' : 'Everything is published.'}</p>
          <button type="button" className="main" disabled={busy || dirty || !pending} onClick={go}><LuCloudUpload />{busy ? 'Publishing…' : 'Publish to GitHub'}</button>
        </>
      )}
    </div>
  );
}

const PAGES = [
  ['projects', 'Projects', LuLayers, Projects], ['certificates', 'Certificates', LuAward, Certificates], ['activities', 'Activities', LuCamera, Activities],
  ['profile', 'Profile and links', LuUser, Profile], ['about', 'Timeline', LuMilestone, About], ['hobbies', 'Hobbies', LuHeart, Hobbies], ['texts', 'All other text', LuType, Texts], ['publish', 'Publish', LuCloudUpload, Publish]
];

export default function Admin() {
  const [data, setData] = useState(null);
  const [saved, setSaved] = useState('');
  const [page, setPage] = useState(location.hash.slice(1) || 'projects');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dirty = data !== null && JSON.stringify(data) !== saved;

  useEffect(() => { load().then(d => { setData(d); setSaved(JSON.stringify(d)); }).catch(e => setError(e.message)); }, []);

  const keep = async () => {
    if (!dirty || busy) return;
    setBusy(true);
    const sent = JSON.stringify(data);
    try { await save(data); setSaved(sent); setError(''); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const latest = useRef(keep);
  latest.current = keep;
  const unsaved = useRef(false);
  unsaved.current = dirty;
  useEffect(() => {
    const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); latest.current(); } };
    const leave = e => { if (unsaved.current) e.preventDefault(); };
    addEventListener('keydown', key);
    addEventListener('beforeunload', leave);
    return () => { removeEventListener('keydown', key); removeEventListener('beforeunload', leave); };
  }, []);

  const open = id => { setPage(id); history.replaceState(null, '', `#${id}`); };
  const View = (PAGES.find(p => p[0] === page) || PAGES[0])[3];
  return (
    <div className="window">
      <header>
        <span className="lights" aria-hidden="true"><i /><i /><i /></span>
        <h1>Portfolio admin</h1>
        <span className="state" role="status">{busy ? 'Saving…' : dirty ? 'Unsaved changes' : data ? 'All saved' : ''}</span>
        <a className="ghost" href="/" target="_blank" rel="noreferrer">View website<LuExternalLink /></a>
        <button type="button" className="main" disabled={!dirty || busy} onClick={keep}>Save</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="body">
        <nav>{PAGES.map(([id, name, Icon]) => (
          <button key={id} type="button" aria-current={page === id} onClick={() => open(id)}><Icon aria-hidden="true" />{name}
            {Array.isArray(data?.[id]) && <small>{data[id].length}</small>}</button>
        ))}</nav>
        <main>{data && <View key={page} data={data} set={setData} dirty={dirty} onError={setError} />}</main>
      </div>
    </div>
  );
}
