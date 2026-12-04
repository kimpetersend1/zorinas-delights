# V2.3 — Google Search & Local SEO

This release starts from the complete V2.2 Share a Delight archive, not a partial integration kit. It keeps the homepage and ten existing product URLs, the approved 3.9-second Signature Reveal, testimonials, branding, catalogue and both enquiry paths. No npm dependency or Netlify configuration changes.

## What is included

- Unique, search-focused titles and descriptions on all 11 indexable pages, with owner-provided Halaal positioning and the advertised Bonnie Brae collection area. Product page copy retains the existing varieties, pack sizes and enquiry caveats. No additional service areas, business hours, private address or availability are assumed.
- A crawlable catalogue link fallback in the initial homepage HTML; normal JavaScript replaces it with the existing interactive cards. Related product links remain ordinary HTML anchors on the individual pages.
- The existing build-time sitemap and robots.txt remain at the same URLs and list exactly 11 public pages. The private-by-convention brand library is still `noindex, follow`, excluded from the sitemap and not linked from the homepage. `noindex` is not access control.
- One canonical URL, matching Open Graph URL, absolute social image URLs and JSON-LD block per public production page. The homepage identifies the business (`Organization`), website (`WebSite`), page and catalogue (`ItemList`). Individual pages include `WebPage`, a product-topic `Thing` with its genuine name, image and description, and `BreadcrumbList`. They deliberately do not publish Google `Product` rich-result markup yet: a qualifying offer, product review or aggregate rating is needed for product snippets. Flyer prices remain estimates and the four business testimonials have no verified star ratings; don't manufacture these values.
- The existing favicon SVG is retained, with a 96×96 PNG fallback from the same artwork. The social images are unchanged; the home page now includes image dimensions and alt metadata.
- Existing product gallery images use lazy loading below the fold, preserving the hero image's high fetch priority. The original photos, fonts, image dimensions, design and animations are preserved. No real Core Web Vitals scores were measured here.

## Deploy safely

1. Extract this complete ZIP into a fresh directory. Compare it with your current repository before committing. If you added a Google Search Console verification HTML file or verification meta tag after V2.2, **carry it over unchanged**: no Google verification token was present in the supplied V2.2 baseline. Do not replace the current verified file with a new invented token or remove it. Verification files belong in `public/` so Vite copies them to `dist/`.
2. Use Node 22 and run `npm ci`, `npm test`, `npm run dev` and `npm run build`. Netlify uses the unchanged `netlify.toml` with form submission enabled. For a local production metadata check: `SITE_URL=https://zorinas-delights.netlify.app npm run build` (macOS/Linux). The postbuild accepts a known HTTPS origin via `SITE_URL`, Netlify's `URL`, or `VITE_SITE_URL`, in that order. Ensure it matches the actual production property; do not set a placeholder domain.
3. Deploy from Git to the existing Netlify project. Keep form detection enabled and verify the new deployment detects `zorinas-order`. Make a controlled test enquiry and check Netlify's dashboard and notification delivery. No live submission has been made as part of this update.
4. Open the live homepage and `/products/pre-fried-rotis/`, `/products/samoosas/`, `/sitemap.xml` and `/robots.txt`. Confirm the sitemap still contains 11 HTTPS URLs and no brand-library URL. Verify a product share and the preselected enquiry link. Verify the Google ownership file remains available if HTML-file verification was used.
5. In Search Console, keep the existing submitted sitemap (the user already reported successful retrieval). There is no need to remove it or create a new property. Inspect the homepage and representative product pages, use Test live URL and request indexing once where appropriate. The URL itself being available is not proof of indexing. Monitor the Pages and Performance reports as Google recrawls.
6. Use Google's Rich Results Test (`https://search.google.com/test/rich-results`) on the live homepage and a product page, and Schema Markup Validator (`https://validator.schema.org/`) for general JSON-LD. This release does not guarantee rich results or rankings.
7. Run PageSpeed Insights (`https://pagespeed.web.dev/`) for the homepage and a product page on mobile. The approved first-visit overlay is still 3.9 seconds and can delay the perceived main-content appearance and Largest Contentful Paint; changing it requires a separate design decision. Product pages skip the loader. Keep an eye on LCP, INP and CLS in Search Console when sufficient field data exists.

## Local visibility and future information

Confirm public business name, collection and service areas, business hours, contact details and Google Business Profile eligibility with the owner. If eligible, create/verify the profile separately and link the website. A home-based business should not expose a private address unless appropriate to its actual customer-facing operation. Confirm current product prices/pack sizes, availability, rights to promotional photographs and any named customer review permissions before adding more detailed business or commercial structured data. No Business Profile has been created and no Search Console changes have been made by this release.

## Official references

- Google site names: https://developers.google.com/search/docs/appearance/site-names
- Organization markup: https://developers.google.com/search/docs/appearance/structured-data/organization
- Breadcrumbs: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- Product snippets (required fields): https://developers.google.com/search/docs/appearance/structured-data/product-snippet
- Favicons: https://developers.google.com/search/docs/appearance/favicon-in-search
- Sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Request recrawling: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl

## Development

Edit `scripts/seo.mjs` for per-product SEO text and metadata, `scripts/generate-product-pages.mjs` for the existing product template, and `scripts/postbuild.mjs` for build-time absolute metadata. Run `node scripts/generate-product-pages.mjs` and `npm test` after changing copy. Product facts and prices remain in `src/data/products.js` and are unchanged in V2.3. If adding products in the future, update the static homepage fallback links and the metadata tests alongside the catalogue.
