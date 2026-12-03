import { renderGallery } from './scripts/gallery.js';
import { initNavigation } from './scripts/navigation.js';
import { initOrders, selectOrderProduct } from './scripts/orders.js';
import { initAnimations } from './scripts/animations.js';
import { afterSignatureReveal } from './scripts/preloader.js';
import { initTestimonials } from './scripts/testimonials.js';
import { initShareControls, initProductLink } from './scripts/sharing.js';

renderGallery(selectOrderProduct);
initNavigation();
initOrders();
initTestimonials();
initShareControls();
initProductLink(selectOrderProduct);
afterSignatureReveal(initAnimations);

document.querySelector('#year').textContent = String(new Date().getFullYear());
