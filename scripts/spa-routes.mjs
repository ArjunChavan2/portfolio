// GitHub Pages serves files, not an SPA. After `vite build`, give every client
// route its own index.html (so deep links return 200, not 404), add a 404.html
// fallback, and keep the old static-site URLs working with redirects.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
// Same base as vite.config.js: the deploy workflow sets VITE_BASE per repo.
const base = process.env.VITE_BASE || '/';
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const { PAGES, projectMeta } = await import('../src/seo.js');
const { slugify } = await import('../src/slugify.js');
// Link previews need an absolute image URL; the origin is the same for dev and prod.
const ORIGIN = 'https://arjunchavan2.github.io';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// Swap in a route's title and description and add Open Graph tags.
const withMeta = ({ title, description }, route) => shell
  .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
  .replace(/(<meta name="description" content=")[^"]*"/, (_, open) => `${open}${esc(description)}"`)
  .replace('</head>', () => `    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${ORIGIN}${base}${route}" />
    <meta property="og:image" content="${ORIGIN}${base}media/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>`);

// Project slugs: explicit ones from src/data/slugs.json, plus the slugified title for
// any synced project without one (same slugify as src/data/projects.js).
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const slugByTitle = readJson('src/data/slugs.json');
const titles = [...readJson('src/data/resume.json').projects.map((p) => p.title), ...Object.keys(slugByTitle)];
const slugs = [...new Set(titles.map((t) => slugByTitle[t] || slugify(t)))];
const titleBySlug = new Map(titles.map((t) => [slugByTitle[t] || slugify(t), t]));
const projectBySlug = new Map(readJson('src/data/resume.json').projects.map((p) => [slugByTitle[p.title] || slugify(p.title), p]));

const routes = ['projects', 'experience', 'contact', 'autorob', ...slugs.map((s) => `projects/${s}`)];
for (const route of routes) {
  const dir = path.join(dist, route);
  fs.mkdirSync(dir, { recursive: true });
  const slug = route.replace('projects/', '');
  // A site-only project has no resume entry: keep its title, fall back to the generic description.
  const meta = route.startsWith('projects/')
    ? projectMeta(projectBySlug.get(slug) || { title: titleBySlug.get(slug), bullets: [] })
    : PAGES[route];
  fs.writeFileSync(path.join(dir, 'index.html'), withMeta(meta, `${route}/`));
}
fs.writeFileSync(path.join(dist, 'index.html'), withMeta(PAGES[''], ''));
fs.writeFileSync(path.join(dist, '404.html'), shell);

const redirect = (to) => `<!doctype html>
<meta charset="utf-8">
<title>Redirecting…</title>
<link rel="canonical" href="${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<a href="${to}">Continue to ${to}</a>
`;
// Targets end in a slash on purpose: Pages serves projects.html for the extensionless
// /projects, so a stub pointing there would redirect to itself. /projects/ resolves to
// projects/index.html (the real page).
const legacy = { 'about.html': `${base}experience/`, 'projects.html': `${base}projects/` };
for (const [file, to] of Object.entries(legacy)) fs.writeFileSync(path.join(dist, file), redirect(to));

console.log(`spa-routes: ${routes.length} routes, 404.html, ${Object.keys(legacy).length} legacy redirects`);
