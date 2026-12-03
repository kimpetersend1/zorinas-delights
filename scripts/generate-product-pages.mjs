import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { products, minPrice, formatPrice, packDescription } from '../src/data/products.js';

const root = fileURLToPath(new URL('../', import.meta.url));
export const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const pathFor = p => `/products/${p.id}/`;
export function descriptionFor(p) {
  const price = minPrice(p);
  return `${p.description} ${price === null ? 'Price and pack size on request.' : `${p.variants?.length ? 'From ' : ''}${formatPrice(price)} per ${packDescription(p)} (advertised; confirm with seller).`} Enquire with Zorina’s Delights.`;
}
export function renderProductPage(p) {
  const e = escapeHtml;
  const title = `${p.name} | Zorina's Delights`;
  const description = descriptionFor(p);
  const price = minPrice(p);
  const label = price === null ? 'Price on request' : `${p.variants?.length ? 'From ' : ''}${formatPrice(price)}`;
  const variants = p.variants?.length ? `<h2>Choose your variety</h2><ul class="detail-variants">${p.variants.map(v => `<li><span>${e(v.name)}</span><strong>${e(formatPrice(v.price))}</strong></li>`).join('')}</ul>` : '';
  const enquire = `/?product=${encodeURIComponent(p.id)}&amp;enquire=1#order`;
  const more = [...products.filter(x=>x.id!==p.id && x.category===p.category),...products.filter(x=>x.category!==p.category)].slice(0,3);
  return `<!doctype html>
<html lang="en-ZA">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="theme-color" content="#f9f5ed" />
<title>${e(title)}</title>
<meta name="description" content="${e(description)}" />
<meta name="robots" content="index, follow" />
<meta property="og:type" content="website" />
<meta property="og:locale" content="en_ZA" />
<meta property="og:site_name" content="Zorina's Delights" />
<meta property="og:title" content="${e(title)}" />
<meta property="og:description" content="${e(description)}" />
<meta property="og:image" content="/og/${p.id}.jpg" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${e(p.name)} — Zorina's Delights product preview" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${e(title)}" />
<meta name="twitter:description" content="${e(description)}" />
<meta name="twitter:image" content="/og/${p.id}.jpg" />
<meta name="twitter:image:alt" content="${e(p.name)} — Zorina's Delights product preview" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&amp;family=Fraunces:ital,wght@0,400;0,500;0,600;1,400;1,500&amp;display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/src/styles/main.css" />
<link rel="stylesheet" href="/src/styles/sharing.css" />
<link rel="stylesheet" href="/src/styles/product-page.css" />
<script type="module" src="/src/product-page.js"></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="detail-header"><div class="container detail-header__inner"><a class="brand" href="/" aria-label="Zorina's Delights home"><img class="brand__wordmark" src="/branding/logo-horizontal.svg" alt="Zorina's Delights" width="1585" height="606" /></a><nav class="detail-header__links" aria-label="Product navigation"><a href="/#collection">The collection</a><a href="${enquire}">Enquire ↗</a></nav><span class="nav-halaal" aria-label="All products are Halaal"><span class="nav-halaal__icon"><img src="/images/halaal-logo.webp" alt="" width="296" height="293" /></span><span class="nav-halaal__label">Halaal</span></span></div></header>
<main class="container detail-main" id="main">
<nav class="detail-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/#collection">Collection</a><span aria-hidden="true">/</span><span aria-current="page">${e(p.name)}</span></nav>
<div class="detail-grid"><figure class="detail-image"><div class="detail-image__frame"><img src="${e(p.image)}" alt="${e(p.alt)}" width="${p.imageWidth}" height="${p.imageHeight}" fetchpriority="high" /></div><figcaption>${e(p.imageNote)}</figcaption></figure>
<div class="detail-copy"><p class="eyebrow"><span class="eyebrow__line"></span>${e(p.kicker)}</p><h1 class="detail-title">${e(p.name)}</h1><p class="detail-lead">${e(p.description)}</p><div class="detail-price"><strong>${e(label)}</strong><small>${e(p.packSize ? `Advertised per ${packDescription(p)} · verify price` : 'Price and selling pack size to confirm')}</small></div>${variants}
<div class="detail-actions"><a class="button button--dark" href="${enquire}">Enquire now <span aria-hidden="true">↗</span></a><div data-share-product="${e(p.id)}"></div></div><p class="detail-note">Enquiries are not confirmed orders or payments. Zorina will confirm availability, current pricing and collection arrangements. All products are Halaal.</p><a class="text-link" href="/?product=${e(p.id)}">Find in the collection ↗</a></div></div>
<section class="detail-more" aria-labelledby="more-title"><h2 id="more-title">More to share.</h2><div class="detail-more__grid">${more.map(x=>`<a href="${pathFor(x)}">${e(x.name)} ↗</a>`).join('')}</div></section>
</main><footer class="detail-footer"><div class="container">Zorina's Delights · The Sweet Atelier · <a href="/#collection">Explore all delights ↗</a></div></footer>
</body></html>\n`;
}
export function generateProductPages() {
  return Object.fromEntries(products.map(p => {
    if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error(`Invalid product slug: ${p.id}`);
    const directory = resolve(root, 'products', p.id);
    const path = resolve(directory, 'index.html');
    mkdirSync(directory, { recursive: true });
    const html = renderProductPage(p);
    if (!existsSync(path) || readFileSync(path,'utf8') !== html) writeFileSync(path, html);
    return [`product-${p.id}`, path];
  }));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) generateProductPages();
