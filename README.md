# Dandy's portfolio

React + Vite, with animations from [React Bits](https://reactbits.dev). English and Indonesian.

## Add projects, certificates or anything else

1. Double-click **Open admin.bat**. The first time it installs what it needs, which takes a few minutes.
2. The admin page opens at http://localhost:5173/admin.
3. Change what you want and press **Save** (or Ctrl+S). The website next to it refreshes by itself.
4. Press **Publish** to send it to GitHub.

You need [Node.js](https://nodejs.org) 20.19 or newer. Without the .bat file: `npm install`, then `npm run admin`.

The admin page runs only on your computer. It is not part of the website that goes online, so there is no password to lose.

- Every save keeps the version before it in `.admin-backups/`. To go back, copy one over `src/data/site.json`.
- Photos nothing uses any more move to `.admin-backups/removed-images/`.
- Photos are made smaller automatically. For a PDF, the first page is used.
- If you leave one language empty, the other one is shown.

## The live website

https://porto.dandy-adya2006.workers.dev

Cloudflare rebuilds it by itself, a minute or two after every push to `main` on https://github.com/dandy63609/porto.
**Publish** in the admin page does that push for content and photos. For design or code changes, use `git add`, `git commit` and `git push`.

The settings are in `wrangler.jsonc`. Build results are in the Cloudflare dashboard, under Workers & Pages, porto, Deployments.

## Where things are

| What | Where |
| --- | --- |
| All content (edited by the admin page) | `src/data/site.json` |
| Photos and certificates | `public/media/` |
| Admin page | `admin/` |
| Colors and layout | `src/styles.css` |
| Light mode | `src/light.css`, colors for drawings in `src/theme.js`, landscape in `public/scene/` |
| Step simulation and detectors | `src/steps.js` |
| Tennis court and hobby drawings | `src/TennisCourt.jsx`, `src/Hobbies.jsx` |
| Saved copy of the GitHub graph | `src/data/github.json` |

The GitHub graph asks github-contributions-api.jogruber.de for today's numbers. If that fails, it shows the saved copy.

## React Bits

Used: BlurText, TiltedCard, SpotlightCard, LogoLoop, Magnet, CountUp, Dock, ScrollReveal, and ASCIIPhoto (their ASCIIText, changed to draw the hero photo in dark mode). They are in `src/reactbits/`.
Their license (`LICENSE.md` there) lets you use them in your own site, but not resell or redistribute the components on their own.
