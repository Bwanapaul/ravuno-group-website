# RAVUNO GROUP website

French-first bilingual website for RAVUNO GROUP. The shared content and image manifest lives in `content.json`; page translations, product variants, posters, sector photography and contact details are maintained there.

## Setup and preview

Node.js 20+:

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

## Add a photo

1. Put the original product or poster photo in the repository root, or add its source URL to the matching asset entry in `content.json`.
2. Set its output path under `/products/`, `/posters/` or `/sectors/` and give it a descriptive filename.
3. Run `npm run images:build`. The script resizes without enlarging, converts to WebP, and writes the generated files to the site folders (and Astro's `public/` copy).

## Add a product

1. Add the product and its size variants to `products` in `content.json`.
2. Add French and English labels to `translations.fr` and `translations.en`; use the corresponding translation keys in the product entry.
3. Add the original image source and a named WebP output path, then run `npm run images:build`.
4. Connect the product's id to its product-card markup and verify its WhatsApp enquiry on both languages.

## Deploy

Commit and push the changes to `main`. The Cloudflare review Worker follows the repository's `main` branch. For the production launch, remove the review-only `noindex` directives, set the final canonical/Open Graph domain and verify the production build before publishing.

## Contact details

- WhatsApp / phone: +257 64 22 01 15
- Email: info@ravunogroup.com
- Location: Maramvya, Bujumbura, Burundi

Keep image-source and licence records in `IMAGE-SOURCES.md`. Do not add unverified product claims, certifications, prices or company details.
