// Rebuild public/sitemap.xml from the pages that actually exist on disk.
// Each URL gets a full 6-language hreflang alternates block.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const BASE = 'https://scan.aixuno.com';
const LANGS = ['en', 'zh', 'ja', 'ko', 'fr', 'de'];
const hreflangOf = (l) => (l === 'zh' ? 'zh-CN' : l === 'ko' ? 'ko-KR' : l);

const SLUGS = [
  'index',
  'about',
  'contact',
  'privacy',
  'terms',
  'disclaimer',
  'changelog',
  'guides/index',
  'guides/paper-to-pdf-scan',
  'guides/ocr-editable-text',
  'guides/scan-id-card',
  'guides/remove-shadow-clear',
  'guides/multi-page-pdf',
];

const pathFor = (slug) => (slug === 'index' ? 'index.html' : `${slug}.html`);

// git last commit date per file, mtime fallback
import { execSync } from 'node:child_process';
const lastmod = (relFile) => {
  try {
    const out = execSync(`git log -1 --format=%cs -- "${relFile}"`, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {}
  return '2026-12-15';
};

const items = [];
for (const slug of SLUGS) {
  const p = pathFor(slug);
  const avail = LANGS.filter((l) => {
    const f = l === 'en' ? join(root, p) : join(root, l, p);
    return existsSync(f);
  });
  if (avail.length === 0) continue;
  const urlOf = (l) =>
    slug === 'index' ? (l === 'en' ? `${BASE}/` : `${BASE}/${l}/`) : l === 'en' ? `${BASE}/${p}` : `${BASE}/${l}/${p}`;
  const alt = avail
    .map((l) => `<xhtml:link rel="alternate" hreflang="${hreflangOf(l)}" href="${urlOf(l)}"/>`)
    .join('');
  alt.concat(`<xhtml:link rel="alternate" hreflang="x-default" href="${urlOf('en')}"/>`);
  const altBlock =
    avail.map((l) => `<xhtml:link rel="alternate" hreflang="${hreflangOf(l)}" href="${urlOf(l)}"/>`).join('') +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${urlOf('en')}"/>`;
  for (const l of avail) {
    const relFile = l === 'en' ? p : `${l}/${p}`;
    items.push(      [
        '  <url>',
        `    <loc>${urlOf(l)}</loc>`,
        `    <lastmod>${lastmod(relFile)}</lastmod>`,
        `    <changefreq>weekly</changefreq>`,
        `    <priority>${slug === 'index' ? '1.0' : slug.startsWith('guides/') ? '0.7' : '0.6'}</priority>`,
        ...altBlock.match(/<xhtml:link[^>]+\/>/g).map((x) => `    ${x}`),
        '  </url>',
      ].join('\n')
    );
  }
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${items.join('\n')}\n</urlset>\n`;
writeFileSync(join(root, 'public', 'sitemap.xml'), xml);
console.log(`sitemap: ${items.length} URLs`);
