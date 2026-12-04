import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { products } from '../src/data/products.js';
import { homeTitle, homeDescription, productTitle, productDescription, schemaFor, serializeSchema, pathForProduct } from '../scripts/seo.mjs';
import { renderProductPage } from '../scripts/generate-product-pages.mjs';
const root = new URL('../',import.meta.url);
const read = file => readFileSync(new URL(file,root),'utf8');
const origin = 'https://zorinas-delights.netlify.app';
const home = read('index.html');
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json" id="zd-seo">([\s\S]+?)<\/script>/)[1]);

test('unique local titles, descriptions and crawlable homepage links for all public products',()=>{
  assert.ok(home.includes(`<title>${homeTitle}</title>`));
  assert.ok(home.includes(homeDescription));
  assert.doesNotMatch(home,/Business story placeholder/);
  const titles = new Set([homeTitle]), descriptions = new Set([homeDescription]);
  for(const p of products){
    const html=renderProductPage(p);
    assert.match(productTitle(p), /Halaal.*Bonnie Brae/);
    assert.match(productDescription(p), /collection in Bonnie Brae/);
    assert.ok(home.includes(`href="${pathForProduct(p)}"`));
    assert.equal(html,read(`products/${p.id}/index.html`));
    assert.match(html,/name="robots" content="index, follow"/);
    titles.add(productTitle(p));descriptions.add(productDescription(p));
  }
  assert.equal(titles.size,11);assert.equal(descriptions.size,11);
  assert.match(read('branding/index.html'),/noindex, follow/);
});

test('structured data describes real catalogue and brand without unverified commercial claims',()=>{
  const h=schemaFor(origin)['@graph'];
  assert.equal(h.find(n=>n['@type']==='Organization').name,"Zorina's Delights");
  assert.equal(h.find(n=>n['@type']==='WebSite').url,origin+'/');
  assert.deepEqual(h.find(n=>n['@type']==='ItemList').itemListElement.map(n=>n.url),products.map(p=>origin+pathForProduct(p)));
  for(const p of products){
    const graph=schemaFor(origin,p)['@graph'];
    const item=graph.find(n=>n['@type']==='Thing');
    assert.ok(!graph.some(n=>n['@type']==='Product')); // defer Product rich results until offers are verified
    assert.equal(item.name,p.name);assert.equal(item.image,origin+p.image);
    assert.equal(item.url,origin+pathForProduct(p));
    assert.equal(graph.find(n=>n['@type']==='BreadcrumbList').itemListElement.at(-1).item,item.url);
    assert.doesNotMatch(JSON.stringify(graph),/"(?:offers|aggregateRating|review|availability|price|priceCurrency|address|openingHours)":/);
  }
  assert.doesNotMatch(serializeSchema({text:'</script>'}), /<\/script>/);
});

test('square PNG favicon exists; existing vector icon and product media are preserved',()=>{
  const png=readFileSync(new URL('public/favicon-96.png',root));
  assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);
  assert.match(home,/href="\/favicon\.svg"/);
  assert.match(home,/href="\/favicon-96\.png"[^>]*sizes="96x96"/);
  for(const p of products){assert.ok(existsSync(new URL('public'+p.image,root)));assert.match(renderProductPage(p),/fetchpriority="high"/);}
  assert.match(read('src/scripts/gallery.js'),/image\.loading = 'lazy'/);
  assert.match(home,/class="hero__art"[^>]*fetchpriority="high"/);
});

test('production SEO postbuild: all eleven pages, one schema and canonical each, no duplicate tags, no form changes',()=>{
  const temp=mkdtempSync(join(tmpdir(),'zd-seo-'));
  try{
    for(const folder of ['scripts','src/data','dist'])mkdirSync(join(temp,folder),{recursive:true});
    writeFileSync(join(temp,'package.json'),'{"type":"module"}');
    for(const f of ['scripts/seo.mjs','scripts/postbuild.mjs','scripts/generate-product-pages.mjs','src/data/products.js','src/data/business.js'])cpSync(new URL(f,root),join(temp,f));
    writeFileSync(join(temp,'dist/index.html'),home);
    for(const p of products){mkdirSync(join(temp,'dist',pathForProduct(p)),{recursive:true});writeFileSync(join(temp,'dist',pathForProduct(p),'index.html'),renderProductPage(p));}
    const env={...process.env,SITE_URL:origin};
    for(let i=0;i<2;i++)execFileSync(process.execPath,[join(temp,'scripts/postbuild.mjs')],{env});
    const paths=['/',...products.map(pathForProduct)];
    const sitemap=readFileSync(join(temp,'dist/sitemap.xml'),'utf8');
    assert.equal((sitemap.match(/<loc>/g)||[]).length,paths.length);
    for(const path of paths){
      const html=readFileSync(join(temp,'dist',path,'index.html'),'utf8');
      assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
      assert.equal((html.match(/property="og:url"/g)||[]).length,1);
      assert.equal((html.match(/id="zd-seo"/g)||[]).length,1);
      assert.ok(html.includes(`href="${origin+path}"`));
      assert.ok(sitemap.includes(`<loc>${origin+path}</loc>`));
      assert.equal(schema(html)['@context'],'https://schema.org');
      assert.equal(schema(html)['@graph'].find(n=>n['@type']==='WebPage').url,origin+path);
    }
    assert.equal(readFileSync(join(temp,'dist/index.html'),'utf8').match(/<form id="order-form"[\s\S]*?<\/form>/)[0],home.match(/<form id="order-form"[\s\S]*?<\/form>/)[0]);
    assert.match(readFileSync(join(temp,'dist/robots.txt'),'utf8'),/Sitemap: https:\/\/zorinas-delights\.netlify\.app\/sitemap\.xml/);
    assert.doesNotMatch(sitemap,/branding|\?product=/);
  }finally{rmSync(temp,{recursive:true,force:true});}
});
