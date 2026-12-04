/** V2.3: honest, catalogue-led search metadata. No invented stock, prices or ratings. */
import { business } from '../src/data/business.js';
import { products } from '../src/data/products.js';

export const homeTitle = `${business.name} | Halaal Food in ${business.collectionArea}`;
export const homeDescription = `Explore Halaal frozen savouries, pre-fried rotis, Cape Malay koesisters and doughnuts from ${business.name}. Enquire for collection in ${business.collectionArea}.`;

const copy = {
  samoosas: 'Chicken, mince or cheese Halaal frozen samoosas, advertised in packs of 100. Keep frozen as advised on the flyer.',
  pies: 'Halaal frozen mini pies in chicken, mince or steak varieties, advertised in packs of 100.',
  'spring-rolls': 'Halaal frozen spring rolls in vegetable or chicken varieties, advertised in packs of 100.',
  'sausage-rolls': 'Golden Halaal frozen sausage rolls, advertised in packs of 100.',
  quiche: 'Halaal frozen quiche in spinach & feta or chicken & mushroom varieties, advertised in packs of 100.',
  'half-moons': 'Halaal frozen half-moon savoury pastries in chicken or steak varieties, advertised in packs of 100.',
  'ready-koesisters': 'Traditional Halaal Cape Malay koesisters, with cinnamon, aniseed and a hint of ginger as described on the flyer. Advertised in packs of 12.',
  doughnuts: 'Halaal golden-brown doughnuts. Enquire for current prices and selling pack sizes.',
  'koesisters-diy-kit': 'Halaal koesisters DIY kit with 12 koesisters, syrup and desiccated coconut. Add the finishing touches yourself.',
  'pre-fried-rotis': 'Halaal pre-fried rotis in plain, garlic & dhanya or garlic & chilli varieties, advertised in packs of 10. Fry for 1 minute on each side.',
};
export const productTitle = p => `Halaal ${p.name} | ${business.collectionArea} | ${business.name}`;
export const productCopy = p => copy[p.id] ?? p.description;
export const productDescription = p => `${productCopy(p)} Enquire for collection in ${business.collectionArea}.`;
export const pathForProduct = p => `/products/${p.id}/`;

export function schemaFor(origin, product = null) {
  const orgId = `${origin}/#organization`;
  const siteId = `${origin}/#website`;
  const url = origin + (product ? pathForProduct(product) : '/');
  const base = { '@context': 'https://schema.org' };
  if (!product) return { ...base, '@graph': [
    { '@type': 'Organization', '@id': orgId, name: business.name, url: `${origin}/`, logo: `${origin}/branding/logo-primary.png`, description: homeDescription },
    { '@type': 'WebSite', '@id': siteId, name: business.name, url: `${origin}/`, inLanguage: 'en-ZA', publisher: { '@id': orgId } },
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: homeTitle, description: homeDescription, inLanguage: 'en-ZA', isPartOf: { '@id': siteId }, about: { '@id': orgId }, mainEntity: { '@id': `${url}#catalogue` } },
    { '@type': 'ItemList', '@id': `${url}#catalogue`, name: 'Product collection', numberOfItems: products.length, itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: origin + pathForProduct(p) })) },
  ] };
  const productId = `${url}#product`;
  const breadcrumbId = `${url}#breadcrumb`;
  return { ...base, '@graph': [
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: productTitle(product), description: productDescription(product), inLanguage: 'en-ZA', isPartOf: { '@id': siteId }, mainEntity: { '@id': productId }, breadcrumb: { '@id': breadcrumbId } },
    // Generic product-topic data, not Google Product rich-result markup. Google requires
    // a qualifying offer, review or aggregate rating for Product snippets. None is verified.
    { '@type': 'Thing', '@id': productId, name: product.name, url, description: productCopy(product), image: `${origin}${product.image}` },
    { '@type': 'BreadcrumbList', '@id': breadcrumbId, itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: product.name, item: url },
    ] },
  ] };
}

export const serializeSchema = value => JSON.stringify(value).replace(/</g, '\\u003c');
