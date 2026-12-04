/** Generate production metadata and sitemap only with a known HTTPS origin. */
import { readFile, writeFile } from 'node:fs/promises';
import { products } from '../src/data/products.js';
import { escapeHtml, pathFor } from './generate-product-pages.mjs';
import { schemaFor, serializeSchema } from './seo.mjs';

const dist = new URL('../dist/', import.meta.url);
const candidate = process.env.SITE_URL || process.env.URL || process.env.VITE_SITE_URL || '';
let siteUrl;
try {
  const parsed = new URL(candidate);
  if (parsed.protocol === 'https:' && !parsed.hostname.endsWith('.example') && parsed.hostname !== 'example.com') siteUrl = parsed.origin;
} catch { /* intentionally skip unknown domain */ }

if (siteUrl) {
  const pages = ['/', ...products.map(pathFor)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(path => `  <url><loc>${escapeHtml(siteUrl + path)}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(new URL('sitemap.xml', dist), xml);
  await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  for (const path of pages) {
    const file = new URL(`${path.slice(1)}index.html`, dist);
    let html = await readFile(file, 'utf8');
    const url = escapeHtml(siteUrl + path);
    const product = products.find(p => pathFor(p) === path) ?? null;
    const tags = `<!-- SEO:production:start -->\n    <link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />\n    <script type="application/ld+json" id="zd-seo">${serializeSchema(schemaFor(siteUrl, product))}</script>\n    <!-- SEO:production:end -->\n`;
    html = html.replace(/<!-- SEO:production:start -->[\s\S]*?<!-- SEO:production:end -->\n?/g, '');
    html = html.replace(/<link rel="canonical"[^>]*>\s*|<meta property="og:url"[^>]*>\s*/g, '');
    html = html.replace('<title>', tags + '    <title>');
    html = html.replace(/content="(?:https:\/\/[^"/]+)?(\/(?:og\/[^"/]+\.jpg|social-preview\.jpg))"/g, (_, image) => `content="${escapeHtml(siteUrl + image)}"`);
    await writeFile(file, html);
  }
  console.log(`Created sitemap and canonical URLs for ${pages.length} pages on ${siteUrl}`);
} else {
  await writeFile(new URL('robots.txt', dist), 'User-agent: *\nAllow: /\n');
  console.log('No HTTPS site URL set: skipped canonical and sitemap; set SITE_URL for production.');
}
