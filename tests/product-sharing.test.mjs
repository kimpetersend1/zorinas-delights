import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
import { products, minPrice } from '../src/data/products.js';
import { productPath, productUrl, shareText, whatsappShareUrl, getLinkedProduct, initProductLink } from '../src/scripts/sharing.js';
import { renderProductPage } from '../scripts/generate-product-pages.mjs';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const origin = 'https://zorinas-delights.netlify.app';
const home = read('index.html');

test('all ten product detail pages are current static HTML with distinct OG assets and enquiry links', () => {
  assert.equal(products.length,10);
  for (const p of products) {
    const html = read(`products/${p.id}/index.html`);
    assert.equal(html,renderProductPage(p));
    assert.ok(html.includes(`content="/og/${p.id}.jpg"`));
    assert.ok(html.includes(`href="/?product=${p.id}&amp;enquire=1#order"`));
    assert.ok(html.includes(`data-share-product="${p.id}"`));
    assert.ok(html.includes(`src="${p.image}"`));
    assert.ok(existsSync(new URL(`../public/og/${p.id}.jpg`, import.meta.url)));
    assert.doesNotMatch(html,/signature-reveal|data-netlify|src\/main\.js/);
  }
  assert.match(read('vite.config.js'), /\.\.\.generateProductPages\(\)/);
  assert.match(read('src/scripts/gallery.js'), /productPath\(product\)/);
});

test('share links are absolute unique routes and encoded for WhatsApp recipients without a preset number', () => {
  const urls = new Set();
  for (const p of products) {
    const url=productUrl(p,origin); urls.add(url);
    assert.equal(url,origin+productPath(p));
    const wa=new URL(whatsappShareUrl(p,origin));
    assert.equal(wa.origin,'https://wa.me'); assert.equal(wa.pathname,'/');
    assert.ok(wa.searchParams.get('text').includes(p.name));
    assert.ok(wa.searchParams.get('text').includes(url));
    if(minPrice(p)===null) assert.match(shareText(p),/Price and pack size on request/);
    else {assert.ok(shareText(p).includes(`R${minPrice(p)}`));assert.match(shareText(p),/confirm with seller/);}
  }
  assert.equal(urls.size,10);
});

test('linked product lookup rejects unknown or malicious identifiers', () => {
  assert.equal(getLinkedProduct('?product=pre-fried-rotis').id,'pre-fried-rotis');
  for(const query of ['', '?product=unknown', '?product=%3Cscript%3E']) assert.equal(getLinkedProduct(query),null);
});

test('legacy links highlight the right card; enquiry links select product and scroll to the original form', () => {
  let selected, scrolled, focused, removed;
  const select={value:''};
  const order={scrollIntoView(){scrolled='order';}};
  const card={classList:{add(...names){assert.ok(names.includes('product-card--linked'));},remove(name){removed=name;}},setAttribute(){},focus(){focused=true;},scrollIntoView(){scrolled='card';}};
  const doc={querySelector:s=>s==='#product'?select:order,getElementById:id=>id==='product-pre-fried-rotis'?card:null};
  const win={location:{search:'?product=pre-fried-rotis'},setTimeout(fn){fn();}};
  initProductLink(id=>selected=id,doc,win);
  assert.equal(scrolled,'card');assert.equal(focused,true);assert.equal(removed,'product-card--linked');assert.equal(selected,undefined);
  win.location.search='?product=pre-fried-rotis&enquire=1';
  initProductLink(id=>selected=id,doc,win);
  assert.equal(selected,'pre-fried-rotis');assert.equal(select.value,selected);assert.equal(scrolled,'order');
});

test('shared homepage link skips loader before setting the session playback marker',()=>{
  const bootstrap=home.match(/<script>\s*(\(\(\) => \{[\s\S]*?\}\)\(\);)\s*<\/script>/)[1];
  runInNewContext(bootstrap,{document:{documentElement:{}},window:{location:{search:'?product=samoosas'},matchMedia(){throw Error('intro should not run');}},URLSearchParams,sessionStorage:{setItem(){throw Error('session should remain untouched');}}});
});

test('production postbuild emits eleven absolute sitemap URLs and product-specific canonical/OG URLs, excluding branding', () => {
  const temp=mkdtempSync(join(tmpdir(),'zd-sharing-'));
  try {
    mkdirSync(join(temp,'scripts'),{recursive:true});mkdirSync(join(temp,'src/data'),{recursive:true});mkdirSync(join(temp,'dist'),{recursive:true});
    writeFileSync(join(temp,'package.json'),'{"type":"module"}');
    for (const p of ['scripts/postbuild.mjs','scripts/generate-product-pages.mjs','scripts/seo.mjs','src/data/products.js','src/data/business.js']) cpSync(new URL(`../${p}`,import.meta.url),join(temp,p));
    writeFileSync(join(temp,'dist/index.html'),home);
    for(const p of products){mkdirSync(join(temp,'dist/products',p.id),{recursive:true});writeFileSync(join(temp,'dist/products',p.id,'index.html'),renderProductPage(p));}
    execFileSync(process.execPath,[join(temp,'scripts/postbuild.mjs')],{env:{...process.env,SITE_URL:origin}});
    const xml=readFileSync(join(temp,'dist/sitemap.xml'),'utf8');
    assert.equal((xml.match(/<loc>/g)||[]).length,11);assert.ok(xml.includes(`<loc>${origin}/</loc>`));assert.doesNotMatch(xml,/branding/);
    assert.ok(readFileSync(join(temp,'dist/robots.txt'),'utf8').includes(`${origin}/sitemap.xml`));
    const processedHome=readFileSync(join(temp,'dist/index.html'),'utf8');
    assert.equal(processedHome.match(/<form id="order-form"[\s\S]*?<\/form>/)[0],home.match(/<form id="order-form"[\s\S]*?<\/form>/)[0]);
    for(const p of products){const html=readFileSync(join(temp,'dist/products',p.id,'index.html'),'utf8');assert.ok(html.includes(`rel="canonical" href="${origin}${productPath(p)}"`));assert.ok(html.includes(`property="og:url" content="${origin}${productPath(p)}"`));assert.equal((html.match(new RegExp(`${origin}/og/${p.id}\\.jpg`,'g'))||[]).length,2);assert.ok(xml.includes(`${origin}${productPath(p)}`));}
  } finally {rmSync(temp,{recursive:true,force:true});}
});
