// The part of the admin page that saves files. It exists only while `npm run dev`
// or `npm run admin` is running on your computer; the built website does not contain it.
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];
const LISTS = ['projects', 'activities', 'certificates', 'story', 'facts', 'hobbies'];

export default function admin() {
  let root;
  const at = (...p) => path.join(root, ...p);
  const git = (...args) => run('git', args, { cwd: root, timeout: 90_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).then(r => r.stdout.trim());

  const body = (req, limit) => new Promise((ok, no) => {
    const parts = [];
    let size = 0;
    req.on('data', d => { size += d.length; if (size > limit) { no(new Error('That file is too large.')); req.destroy(); } else parts.push(d); });
    req.on('end', () => ok(Buffer.concat(parts)));
    req.on('error', no);
  });

  const check = data => {
    if (!data || typeof data !== 'object') throw new Error('The content is empty.');
    for (const key of LISTS) if (!Array.isArray(data[key])) throw new Error(`"${key}" is missing.`);
    if (!data.links || !data.text?.en || !data.text?.id) throw new Error('Links or texts are missing.');
    const urls = [...Object.entries(data.links).filter(([k]) => k !== 'email').map(l => l[1]), ...data.projects.flatMap(p => [p.repo, p.site])];
    for (const url of urls) if (url && !/^https?:\/\//.test(url)) throw new Error(`This link should start with https:// — ${url}`);
    for (const list of [data.projects, data.activities, data.hobbies]) {
      const ids = list.map(x => x.id);
      if (ids.some(id => !/^[a-z0-9]+$/.test(id)) || new Set(ids).size !== ids.length) throw new Error('Two items share the same internal name.');
    }
  };

  // Keep the last 30 versions, and move images nothing uses any more out of the website.
  const save = async data => {
    check(data);
    const file = at('src/data/site.json');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await mkdir(at('.admin-backups/removed-images'), { recursive: true });
    await copyFile(file, at('.admin-backups', `${stamp}.json`));
    await writeFile(`${file}.tmp`, `${JSON.stringify(data, null, 2)}\n`);
    await rename(`${file}.tmp`, file);
    const used = new Set([data.photo, data.cutout, data.cv, ...data.projects.map(p => p.image), ...data.activities.flatMap(a => a.photos), ...data.certificates.map(c => c.image)]);
    for (const name of await readdir(at('public/media'))) {
      if (!used.has(name) && !name.startsWith('.')) await rename(at('public/media', name), at('.admin-backups/removed-images', name));
    }
  };

  const addImage = async (req, wanted) => {
    const bytes = await body(req, 15 * 1024 * 1024);
    const kind = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg' : bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : bytes.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : '';
    if (!kind) throw new Error('That file could not be read.');
    const base = wanted.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'image';
    await mkdir(at('public/media'), { recursive: true });
    let name = `${base}.${kind}`;
    for (let n = 2; existsSync(at('public/media', name)) || existsSync(at('.admin-backups/removed-images', name)); n++) name = `${base}-${n}.${kind}`;
    await writeFile(at('public/media', name), bytes);
    return { file: name };
  };

  const status = async () => {
    if (!existsSync(at('.git'))) return { repo: false };
    const changed = (await git('status', '--porcelain', '--', 'src/data', 'public/media')).split('\n').filter(Boolean).length;
    const remote = await git('remote', 'get-url', 'origin').catch(() => '');
    const waiting = remote ? Number(await git('rev-list', '--count', '@{u}..HEAD').catch(() => '1')) : 0;
    return { repo: true, remote: remote.replace(/\/\/[^@/]*@/, '//'), changed, waiting };
  };

  const publish = async () => {
    await git('add', '-A', '--', 'src/data', 'public/media');
    const staged = await git('diff', '--cached', '--name-only', '--', 'src/data', 'public/media');
    if (staged) await git('commit', '-m', 'Update portfolio content', '--', 'src/data', 'public/media');
    await git('push', '-u', 'origin', 'HEAD');
    return status();
  };

  const routes = {
    'GET /content': async () => JSON.parse(await readFile(at('src/data/site.json'), 'utf8')),
    'PUT /content': async req => { await save(JSON.parse(await body(req, 5 * 1024 * 1024))); return { ok: true }; },
    'POST /image': (req, query) => addImage(req, query.get('name') || ''),
    'GET /git': status,
    'POST /git': publish
  };

  return {
    name: 'portfolio-admin',
    apply: 'serve',
    configResolved(config) { root = config.root; },
    // site.json changed (by the admin page or by hand): refresh the website, not the admin page.
    handleHotUpdate({ file, server, modules }) {
      if (!file.replace(/\\/g, '/').endsWith('/src/data/site.json')) return;
      modules.forEach(m => server.moduleGraph.invalidateModule(m));
      server.ws.send({ type: 'custom', event: 'content-saved' });
      return [];
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (/^\/admin\/?$/.test(url.pathname)) { req.url = '/admin.html'; return next(); }
        if (!url.pathname.startsWith('/admin-api/')) return next();

        const send = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
        // Only this computer, and only the admin page itself. Other websites open in your browser are refused.
        const host = req.headers.host || '';
        const local = LOCAL.includes(host.replace(/:\d+$/, '')) && /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '');
        const own = req.headers['x-admin'] === '1' && (!req.headers.origin || req.headers.origin === `http://${host}`);
        if (!local || !own) return send(403, { error: 'The admin page only works on the computer it runs on.' });

        const route = routes[`${req.method} ${url.pathname.slice('/admin-api'.length)}`];
        if (!route) return send(404, { error: 'Not found' });
        try { send(200, await route(req, url.searchParams)); }
        catch (e) { send(400, { error: String(e.stderr || e.message).trim() }); }
      });
    }
  };
}
