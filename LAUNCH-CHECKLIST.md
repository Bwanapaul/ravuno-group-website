# Production launch checklist

## Before connecting the production domain

- [ ] Remove every `<meta name="robots" content="noindex, nofollow">` review tag from the root HTML pages, `public/about.html`, and `src/pages/index.astro`. The review copy must remain noindexed; remove these tags only for the production launch.
- [ ] Replace the review Worker URLs in `og:url` with the confirmed production URLs.
- [ ] Create and publish a 1200 × 630 WebP or JPEG social-sharing image, then update `og:image` and Twitter image metadata to the production URL.
- [ ] Confirm the final image-source register in `IMAGE-SOURCES.md`, add required credits, and ensure all approved third-party images are self-hosted under `assets/images/`.
- [ ] Run the full test suite and build, then verify every route, anchor, language switch, external link, and WhatsApp action in a real browser.
