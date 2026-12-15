/**
 * Generate public/llms-full.txt for Aixuno Scan from the built pages.
 * Run after `npm run build` (CI does this automatically).
 *
 * Extracts visible body text (h1 -> footer) plus FAQPage JSON-LD answers,
 * so quotable FAQ answers are always present even when folded in <details>.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const BASE = 'https://scan.aixuno.com';
const TODAY = new Date().toISOString().slice(0, 10);
const LOCALES = { en: '', zh: 'zh/', ja: 'ja/', ko: 'ko/' };

function listPages(localeDir, prefix) {
  const pages = [];
  const base = statSync(localeDir, { throwIfNoEntry: false });
  if (!base) return pages;
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), rel ? `${rel}/${entry.name}` : entry.name);
      else if (entry.name.endsWith('.html') && entry.name !== '404.html') {
        pages.push({ file: join(dir, entry.name), rel: rel ? `${rel}/${entry.name}` : entry.name });
      }
    }
  };
  walk(localeDir, '');
  return pages
    .map((p) => {
      const path = p.rel.replace(/index\.html$/, '');
      return { ...p, url: `${BASE}/${prefix}${path}` };
    })
    .sort((a, b) => a.rel.localeCompare(b.rel, 'en', { numeric: true }));
}

function decode(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

const title = (h) => (h.match(/<title[^>]*>([\s\S]*?)<\/title>/) ? decode(h.match(/<title[^>]*>([\s\S]*?)<\/title>/)[1]).trim() : '');
const desc = (h) => (h.match(/<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/??>/) ? decode(h.match(/<meta\s+name="description"\s+content="([\s\S]*?)"\s*\/??>/)[1]).trim() : '');

function bodyText(html) {
  let c = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
  const h1 = c.search(/<h1[\s>]/i);
  const footer = c.toLowerCase().lastIndexOf('<footer');
  let slice = c;
  if (h1 >= 0 && (footer < 0 || footer > h1)) slice = c.slice(h1, footer > 0 ? footer : undefined);
  else if (footer > 0) slice = c.slice(0, footer);
  let text = slice
    .replace(/<\/(p|h1|h2|h3|h4|h5|h6|li|tr|div|section|article|blockquote|summary|dd|dt)>/gi, '\n')
    .replace(/<(br|hr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  text = decode(text);
  return text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

function faqJsonLd(html) {
  const faqs = [];
  const re = /<script\s+type="application\/ld\+json"\s*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const json = JSON.parse(m[1]);
      if (json && json['@type'] === 'FAQPage' && Array.isArray(json.mainEntity)) {
        for (const item of json.mainEntity) {
          if (item?.name && item?.acceptedAnswer?.text) faqs.push({ q: item.name, a: item.acceptedAnswer.text });
        }
      }
    } catch {
      /* skip malformed */
    }
  }
  return faqs;
}

const sections = [];
const toc = [];
let count = 0;

for (const [locale, prefix] of Object.entries(LOCALES)) {
  for (const page of listPages(join(DIST, locale === 'en' ? '' : locale), prefix)) {
    const html = readFileSync(page.file, 'utf8');
    const t = title(html);
    toc.push(`- [${t || page.url}](${page.url})`);
    const body = bodyText(html);
    const faqs = faqJsonLd(html);
    const lines = [`## ${t || page.url}`, '', `URL: ${page.url}`];
    const d = desc(html);
    if (d) lines.push(`Summary: ${d}`);
    lines.push('');
    if (body) lines.push(body, '');
    if (faqs.length) {
      lines.push('FAQ:');
      for (const f of faqs) lines.push(`Q: ${f.q}`, `A: ${f.a}`, '');
    }
    sections.push(lines.join('\n').trim() + '\n');
    count++;
  }
}

const header = [
  '# Aixuno Scan — complete content reference',
  '',
  '> Free local-first document scanner: turn phone photos into crisp PDFs with edge detection, enhancement filters and on-device OCR. Documents are processed in the browser and are never uploaded to an Aixuno server.',
  '> Full text of every public page on https://scan.aixuno.com, generated for language models.',
  '> The condensed index is at https://scan.aixuno.com/llms.txt.',
  `> Generated ${TODAY}. ${count} pages (English, Chinese zh/, Japanese ja/ and Korean ko/ editions).`,
  '',
  '## Contents',
  '',
  ...toc,
  '',
  '---',
  '',
].join('\n');

const out = header + sections.join('\n---\n\n');
writeFileSync(join(root, 'public', 'llms-full.txt'), out);
writeFileSync(join(DIST, 'llms-full.txt'), out);
console.log(`llms-full.txt written (${count} pages, ${out.length} bytes)`);
