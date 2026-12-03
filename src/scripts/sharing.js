import { products, minPrice, formatPrice, packDescription } from '../data/products.js';

export const productPath = product => `/products/${product.id}/`;
export const productUrl = (product, origin) => new URL(productPath(product), origin).href;
export function shareText(product) {
  const price = minPrice(product);
  const amount = price === null ? 'Price and pack size on request' : `${product.variants?.length ? 'From ' : ''}${formatPrice(price)} per ${packDescription(product)} (advertised price; confirm with seller)`;
  return `${product.name} — Zorina’s Delights. ${amount}.`;
}
export const whatsappShareUrl = (product, origin) => `https://wa.me/?text=${encodeURIComponent(`${shareText(product)}\n${productUrl(product, origin)}`)}`;
export function getLinkedProduct(search) {
  const params = new URLSearchParams(search);
  return products.find(product => product.id === params.get('product')) || null;
}

// An inline disclosure avoids clipped popovers in the existing CSS masonry layout.
export function createShareControl(product, doc = document) {
  const details = doc.createElement('details');
  details.className = 'product-share';
  const summary = doc.createElement('summary');
  summary.textContent = 'Share a delight ↗';
  summary.setAttribute('aria-label', `Share ${product.name}`);
  const panel = doc.createElement('div');
  panel.className = 'product-share__panel';
  const status = doc.createElement('p');
  status.className = 'product-share__status';
  status.setAttribute('role', 'status');
  const url = productUrl(product, window.location.origin);
  const button = (text, callback) => {
    const el = doc.createElement('button');
    el.type = 'button'; el.textContent = text; el.addEventListener('click', callback); return el;
  };
  const whatsapp = doc.createElement('a');
  whatsapp.href = whatsappShareUrl(product, window.location.origin);
  whatsapp.target = '_blank'; whatsapp.rel = 'noopener noreferrer';
  whatsapp.textContent = 'Share on WhatsApp ↗';
  const fallback = doc.createElement('input');
  fallback.type = 'text'; fallback.readOnly = true; fallback.value = url; fallback.hidden = true;
  fallback.setAttribute('aria-label', 'Product link to copy manually');
  const showLink = () => { fallback.hidden = false; fallback.focus(); fallback.select(); status.textContent = 'Select and copy this product link.'; };
  const copy = button('Copy product link', async () => {
    try { await navigator.clipboard.writeText(url); status.textContent = 'Link copied.'; fallback.hidden = true; }
    catch { showLink(); }
  });
  panel.append(whatsapp, copy);
  if (typeof navigator.share === 'function') {
    panel.append(button('More sharing options', async () => {
      try { await navigator.share({ title: product.name, text: shareText(product), url }); status.textContent = 'Sharing menu completed.'; }
      catch (error) { if (error?.name !== 'AbortError') status.textContent = 'Sharing unavailable. Try WhatsApp or copy the link.'; }
    }));
  }
  panel.append(fallback, status); details.append(summary, panel);
  details.addEventListener('keydown', event => { if (event.key === 'Escape') { details.open = false; summary.focus(); } });
  return details;
}

export function initShareControls(doc = document) {
  doc.querySelectorAll('[data-share-product]').forEach(node => {
    const product = products.find(item => item.id === node.dataset.shareProduct);
    if (product) node.replaceChildren(createShareControl(product, doc));
  });
  doc.addEventListener('click', event => {
    doc.querySelectorAll('.product-share[open]').forEach(details => { if (!details.contains(event.target)) details.open = false; });
  });
}

export function initProductLink(onProductChosen, doc = document, win = window) {
  const product = getLinkedProduct(win.location.search);
  if (!product) return;
  const params = new URLSearchParams(win.location.search);
  if (params.get('enquire') === '1') {
    const select = doc.querySelector('#product');
    if (!select) return;
    select.value = product.id;
    onProductChosen(product.id);
    doc.querySelector('#order')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    return;
  }
  const card = doc.getElementById(`product-${product.id}`);
  if (!card) return;
  card.classList.add('is-visible', 'product-card--linked');
  card.setAttribute('tabindex', '-1');
  card.focus({ preventScroll: true });
  card.scrollIntoView({ behavior: 'instant', block: 'start' });
  win.setTimeout(() => card.classList.remove('product-card--linked'), 3500);
}
