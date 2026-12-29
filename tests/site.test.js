import test from "node:test";
import assert from "node:assert/strict";
import { buildWhatsAppUrl, buildOrderMessage, buildDistributorMessage, buildProductEnquiryMessage, WHATSAPP_NUMBER, getInitialScrollPolicy } from "../app.js";

test("fresh page loads start at the top while hash links and browser history retain their intended position", () => {
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "navigate" }), { scrollToTop: true, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "reload" }), { scrollToTop: true, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ hash: "#footer-contact", navigationType: "navigate" }), { scrollToTop: false, scrollRestoration: "manual" });
  assert.deepEqual(getInitialScrollPolicy({ navigationType: "back_forward" }), { scrollToTop: false, scrollRestoration: "auto" });
});

test("WhatsApp links encode the message and use the RAVUNO number", () => {
  const url = new URL(buildWhatsAppUrl("Bonjour DOSH & RAVUNO"));
  assert.equal(url.origin + url.pathname, "https://wa.me/25764220115");
  assert.equal(url.searchParams.get("text"), "Bonjour DOSH & RAVUNO");
  assert.equal(WHATSAPP_NUMBER, "25764220115");
});

test("order message includes only positive whole-number quantities", () => {
  const message = buildOrderMessage([
    { name: "DOSH 1kg Sky Blue", quantity: 2 },
    { name: "DOSH 1kg White", quantity: 0 },
    { name: "DOSH 800g", quantity: 1.5 }
  ]);
  assert.match(message, /DOSH 1kg Sky Blue: 2/);
  assert.doesNotMatch(message, /DOSH 1kg White/);
  assert.doesNotMatch(message, /DOSH 800g/);
});

test("empty product selection does not create an enquiry", () => {
  assert.equal(buildOrderMessage([{ name: "DOSH 800g", quantity: 0 }]), "");
});

test("distributor message contains the four agreed enquiry fields", () => {
  const message = buildDistributorMessage({ name: "Amina", town: "Bujumbura", phone: "+25760000000", volume: "12" });
  assert.match(message, /Nom: Amina/);
  assert.match(message, /Ville \/ localité: Bujumbura/);
  assert.match(message, /Téléphone: \+25760000000/);
  assert.match(message, /Cartons par semaine: 12/);
});

test("public entry points default to French and declare a mobile viewport", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const page of ["index.html", "products.html", "about.html", "distributors.html", "contact.html"]) {
    const html = await readFile(new URL("../" + page, import.meta.url), "utf8");
    assert.match(html, /<html lang="fr">/i, page);
    assert.match(html, /name="viewport"/i, page);
  }
});

test("stylesheet includes responsive layouts and avoids a fixed-width page", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /min-width:320px/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /overflow-wrap/);
});

test("the product range has two product cards with selectable sizes and one WhatsApp action each", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const translations = await readFile(new URL("../translations.js", import.meta.url), "utf8");
  for (const page of [html, astro]) {
    const products = page.slice(page.indexOf('<section class="range-section"'), page.indexOf('<section class="distribution-section"'));
    assert.equal((products.match(/data-product-card/g) || []).length, 2);
    assert.equal((products.match(/data-order-product=/g) || []).length, 2);
    const cards = products.slice(0, products.indexOf('class="promo-gallery"'));
    assert.equal((cards.match(/<img\b/g) || []).length, 1);
    assert.match(products, /data-size-fr="600 g"/);
    assert.match(products, /data-size-fr="1 kg — Bleu ciel"/);
    assert.match(products, /data-size-fr="1 kg — Blanc"/);
    for (const size of ["125 g", "225 g", "250 g"]) assert.match(products, new RegExp('data-size-fr="' + size + '"'));
    assert.doesNotMatch(products, /Promotional image|Visuel promotionnel|Présentation du produit/);
    assert.doesNotMatch(products, /type="number"|class="quantity"/);
  }
});

test("homepage follows a simple editorial flow without repeated contact panels", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="feature-band"|class="closing-cta"/);
  assert.doesNotMatch(html, /Un contact direct|Direct contact|Prendre contact|Get in touch/);
  assert.match(html, /id="dosh"/);
  assert.match(html, /id="distribution"/);
});

test("site is a single editorial landing page without app-like navigation", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="intro-section"|id="entreprise"/);
  assert.match(html, /id="dosh"/);
  assert.match(html, /id="distribution"/);
  assert.doesNotMatch(html, /class="menu-toggle"|class="main-nav"/);
  assert.doesNotMatch(html, /href="(?:products|distributors|contact)\.html"/);
  assert.match(html, /href="about\.html"/);
});

test("homepage uses meaningful inline SVG icons and an accessible primary navigation", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<nav[\s\S]*aria-label=/i);
  assert.match(html, /<svg[\s\S]*viewBox=/i);
  assert.match(html, /<symbol id="icon-whatsapp"/i);
  assert.match(html, /<symbol id="icon-phone"/i);
  assert.match(html, /<symbol id="icon-mail"/i);
  assert.match(html, /<nav class="drawer-links" aria-label="Navigation principale">/i);
  assert.match(html, /<a class="contact-method" href="https:\/\/wa\.me\/25764220115"/i);
  assert.match(html, /<a class="contact-method" href="tel:\+25764220115"/i);
  assert.match(html, /<a class="contact-method" href="mailto:info@ravunogroup\.com"/i);
});

test("visual system defines restrained charcoal, pure white, blue and limited gold surfaces", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--body-text:\s*#1f2937/i);
  assert.match(css, /--white:\s*#ffffff/i);
  assert.match(css, /--navy:\s*#142b6f/i);
  assert.match(css, /--gold:\s*#d4a537/i);
  assert.match(css, /\.hero\{/);
  assert.match(css, /\.distribution/);
});

test("mobile navigation remains visible and blue accents are used beyond navy", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--surface-alt:\s*#f4f7fb/i);
  assert.match(css, /--whatsapp-green:\s*#0b6b5b/i);
  assert.match(css, /--body-text:\s*#1f2937/i);
  assert.match(css, /\.primary-navigation\{order:3;[^}]*overflow-x:auto/s);
  assert.match(css, /background:var\(--blue-mist\)/);
});

test("legacy page URLs redirect to the relevant landing page section", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const [page, anchor] of [["products.html", "#dosh"], ["distributors.html", "#distribution"], ["contact.html", "#distribution"]]) {
    const html = await readFile(new URL("../" + page, import.meta.url), "utf8");
    assert.ok(html.includes(anchor));
    assert.match(html, /http-equiv="refresh"/i);
  }
});


test("navigation lives in a right-aligned compact popover, separate from the brand", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /class="drawer-toggle"/);
  assert.match(html, /class="navigation-drawer"/);
  assert.doesNotMatch(html, /class="primary-navigation"/);
  assert.doesNotMatch(html, /class="header-whatsapp"/);
  assert.match(css, /\.navigation-drawer/);
  assert.match(css, /position:fixed/);
  assert.match(css, /\.navigation-drawer\{left:auto;right:var\(--gutter\)\}/);
});

test("WhatsApp is a green floating action at the lower-right, not in the header", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /class="whatsapp-float"/);
  assert.match(html, /href="https:\/\/wa\.me\/25764220115\?text=/);
  assert.match(css, /\.whatsapp-float/);
  assert.match(css, /position:fixed/);
  assert.match(css, /background:#(?:075e54|25d366|128c7e)/i);
});

test("hero and distributor surfaces use pure white with charcoal text", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.hero\{[^}]*background:var\(--white\)/s);
  assert.match(css, /\.hero\{[^}]*color:var\(--charcoal\)/s);
  assert.match(css, /\.distribution-section\{[^}]*background:var\(--white\)/s);
  assert.match(css, /\.distribution-section\{[^}]*color:var\(--charcoal\)/s);
});



test("navigation is a compact popover, not a full-height app drawer", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.navigation-drawer\{[^}]*height:max-content/);
  assert.match(css, /\.navigation-drawer\{[^}]*max-height:calc\(100dvh - 100px\)/);
  assert.match(css, /\.navigation-drawer\{[^}]*width:min\(260px,calc\(100vw - 32px\)\)/);
  assert.doesNotMatch(css.slice(css.lastIndexOf(".navigation-drawer{")), /inset:0 auto 0 0/);
});

test("mobile reading sizes are comfortable and section spacing is restrained", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.ok(css.includes(".hero-intro{font-size:16px"));
  assert.ok(css.includes(".body-copy{font-size:16px"));
  assert.ok(css.includes(".distribution-copy>p:not(.overline){font-size:16px"));
  assert.ok(css.includes(".range-section{padding:52px"));
  assert.ok(css.includes(".distribution-section{padding:52px"));
});

test("company origin remains clearly stated on the dedicated corporate profile page", async () => {
  const { readFile } = await import("node:fs/promises");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  assert.match(about, /Burundi/i);
  assert.doesNotMatch(about, /Maramvya|Bujumbura/i);
});



test("floating WhatsApp action is icon-only and accessible", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const action = html.match(/<a class="whatsapp-float"[\s\S]*?<\/a>/)?.[0] || "";
  assert.match(action, /aria-label=/);
  assert.match(action, /<svg/);
  assert.doesNotMatch(action, /<span[^>]*>\s*WhatsApp\s*<\/span>/i);
});

test("header collapses on downward scroll and returns on upward scroll", async () => {
  const { readFile } = await import("node:fs/promises");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(js, /lastScrollY/);
  assert.match(js, /siteHeader\.classList\.add\("is-hidden"\)/);
  assert.match(js, /siteHeader\.classList\.remove\("is-hidden"\)/);
  assert.match(js, /requestAnimationFrame/);
  assert.match(css, /\.site-header\.is-hidden\{transform:translateY\(-105%\)\}/);
  assert.match(css, /\.site-header\{[^}]*position:sticky/s);
});


test("high-contrast design tokens protect small text and key controls", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--gold-text:\s*var\(--gold\)/i);
  assert.match(css, /--blue-strong:\s*var\(--navy\)/i);
  assert.match(css, /background:#0b6b5f/i);
  assert.match(css, /scroll-padding-top:96px/i);
  assert.match(css, /env\(safe-area-inset-bottom\)/i);
});

test("the hero establishes RAVUNO GROUP as the parent-company identity and leads to its products", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="range-section"'));
  assert.match(hero, /RAVUNO GROUP/);
  assert.match(hero, /data-i18n="t181"/);
  assert.match(hero, /href="#dosh"/);
  assert.match(hero, /href="#distribution"/);
  assert.doesNotMatch(hero, /DOSH, le savon polyvalent|DOSH, multipurpose soap/i);
});

test("distribution uses a distinct light-blue surface with dark readable copy", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.distribution-section\{[^}]*background:var\(--blue-mist\)/s);
  assert.match(css, /\.distribution-form\{[^}]*background:var\(--white\)/s);
});




test("small footer text and essential control boundaries retain visible contrast", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.footer-bottom\{color:#59636f\}/i);
  assert.match(css, /\.hero-bottomline\{color:#59636f\}/i);
  assert.match(css, /\.header-actions \.drawer-toggle\{[^}]*border:0[^}]*background:transparent[^}]*box-shadow:none/i);
  assert.match(css, /\.quantity input\{[^}]*border:1px solid #7f8da0/i);
});


test("primary mobile controls meet the 44-pixel touch-target baseline", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.drawer-toggle\{width:44px;height:44px\}/i);
  assert.match(css, /\.language-switch\{min-width:44px;min-height:44px\}/i);
  assert.match(css, /\.quantity input\{[^}]*height:44px/i);
});


test("gold display accents and secondary labels remain legible on their actual surfaces", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /h1 em,h2 em,h3 em,[\s\S]*?color:inherit!important/i);
  assert.match(css, /intro-content h2 em,[\s\S]*?color:inherit!important/i);
  assert.match(css, /\.hero-art-caption\{color:#59636f\}/i);
  assert.match(css, /\.product-visual-label\{opacity:1\}/i);
  assert.match(css, /\.distribution-form input\{border-bottom-color:#7f8da0\}/i);
  assert.match(css, /\.contact-links \.contact-arrow\{[^}]*color:#59636f/i);
});


test("header reserves the left side for the brand and places the menu at the far right", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const header = html.slice(html.indexOf('<header class="site-header">'), html.indexOf("</header>"));
  assert.match(header, /<div class="header-start">\s*<a class="brand"/);
  assert.match(header, /<div class="header-actions">[\s\S]*?class="language-switch"[\s\S]*?class="drawer-toggle"/);
  const brandArea = header.slice(header.indexOf('<div class="header-start">'), header.indexOf('<div class="header-actions">'));
  assert.doesNotMatch(brandArea, /class="drawer-toggle"/);
});

test("DOSH and Zuri product cards retain only their agreed sizes", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 2);
  assert.match(products, /DOSH/);
  assert.match(products, /Zuri Beauty Soap/);
  assert.doesNotMatch(products, /DOSH 800 g|Carton DOSH/);
});

test("product enquiry messages include the selected product and size in the active language", () => {
  const french = buildProductEnquiryMessage("DOSH", "1 kg — Bleu ciel", "fr");
  const english = buildProductEnquiryMessage("Zuri Beauty Soap", "225 g", "en");
  assert.match(french, /DOSH — 1 kg — Bleu ciel/);
  assert.match(french, /Bonjour RAVUNO GROUP/);
  assert.match(english, /Zuri Beauty Soap — 225 g/);
  assert.match(english, /Hello RAVUNO GROUP/);
});

test("product actions use a high-contrast green WhatsApp style", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.product-order-button\{[^}]*background:#0b6b5f/s);
  assert.match(css, /\.product-order-button\{[^}]*color:#fff/s);
  assert.match(css, /\.header-actions\{[^}]*gap:12px/s);
  assert.match(css, /\.header-actions \.drawer-toggle\{order:2/);
});


test("hero removes the eyebrow and places the headline first with compact spacing", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  for (const page of [html, astro]) {
    const hero = page.slice(page.indexOf('<section class="hero"'), page.indexOf('<section class="corporate-portfolio"'));
    assert.doesNotMatch(hero, /UN GROUPE BURUNDAIS, UNE AMBITION AFRICAINE|A BURUNDIAN GROUP, AN AFRICAN AMBITION/);
    assert.match(hero, /<div class="hero-copy">\s*<h1/);
  }
  assert.match(css, /\.hero-copy\s*\{[^}]*padding-top:\s*0/s);
});

test("homepage contact details are consolidated in the footer, not a separate hero panel", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="contact-section contact-hero"/);
  assert.match(html, /class="footer-column footer-contact-column" id="footer-contact"/);
  assert.match(html, /href="https:\/\/wa\.me\/25764220115"/);
  assert.match(html, /href="tel:\+25764220115"/);
  assert.match(html, /href="mailto:info@ravunogroup\.com"/);
});test("navigation drawer uses a soft translucent muted-blue surface with white text and an SVG icon for every destination", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const drawer = html.slice(html.indexOf('<aside class="navigation-drawer"'), html.indexOf("</aside>"));
  const links = drawer.match(/<a href=/g) || [];
  assert.equal(links.length, 4);
  assert.equal((drawer.match(/<svg/g) || []).length, 4);
  assert.match(css, /\.navigation-drawer\{[^}]*background:rgba\(47,91,132,\.78\)/i);
  assert.match(css, /backdrop-filter:blur\(14px\)/i);
  assert.match(css, /border-radius:14px/i);
  assert.match(css, /\.drawer-links a\{[\s\S]*?color:#fff/i);
  assert.match(css, /\.drawer-links a:hover[\s\S]*?background:rgba\(255,255,255,/i);
});


test("language switch uses an accessible inline globe SVG icon", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const header = html.slice(html.indexOf('<header class="site-header">'), html.indexOf("</header>"));
  const language = header.match(/<button class="language-switch"[\s\S]*?<\/button>/)?.[0] || "";
  assert.match(language, /<svg/);
  assert.match(language, /<use href="#icon-globe"/);
  assert.match(html, /<symbol id="icon-globe"/);
});


test("hamburger menu control has no visible square boundary", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.header-actions \.drawer-toggle\{[^}]*border:0[^}]*background:transparent[^}]*box-shadow:none/i);
});


test("product WhatsApp actions use the WhatsApp icon and green treatment", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 2);
  assert.equal((products.match(/<use href="#icon-whatsapp"\/>/g) || []).length, 2);
  assert.match(css, /\.product-order-button\{[^}]*background:#0b6b5f/s);
  assert.match(css, /\.product-order-button\{[^}]*color:#fff/s);
});

test("homepage keeps the company story on the dedicated Discover RAVUNO page", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const detail = await readFile(new URL("../about.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /data-read-more|class="intro-section"/);
  assert.match(html, /href="about\.html"/);
  assert.match(detail, /class="about-lead"/);
  assert.doesNotMatch(detail, /http-equiv="refresh"/i);
});

test("gallery is separate from DOSH product cards and uses manual controls", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const gallery = html.slice(html.indexOf('id="gallery"') - 120, html.indexOf('id="gallery"') + 2200);
  assert.match(gallery, /class="gallery-section"/);
  assert.match(gallery, /hidden/);
  assert.match(gallery, /data-gallery-track/);
  assert.match(gallery, /data-gallery-prev/);
  assert.match(gallery, /data-gallery-next/);
  assert.doesNotMatch(html, /data-gallery-nav/);
  assert.match(js, /data-gallery-slide/);
  assert.doesNotMatch(js, /setInterval\s*\(/);
  assert.match(js, /showSlide\(activeIndex \+ 1\)/);
  assert.match(js, /showSlide\(activeIndex - 1\)/);
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.doesNotMatch(products, /data-gallery-slide/);
});

test("subtle scroll reveals respect the reduced-motion preference", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /data-reveal/);
  assert.match(js, /IntersectionObserver/);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(css, /body\.motion-ready\s+\[data-reveal\]/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(js, /entry\.target\.classList\.toggle\("is-visible",\s*entry\.isIntersecting\)/);
  assert.doesNotMatch(js, /revealObserver\.unobserve\(entry\.target\)/);
  assert.match(css, /body\.motion-ready\s+\[data-reveal\]\.is-visible\{opacity:1;transform:translateY\(0\)\}/);
});

test("Read More threshold distinguishes short company copy from long copy", async () => {
  const { shouldShowReadMore, READ_MORE_THRESHOLD } = await import("../app.js");
  assert.equal(READ_MORE_THRESHOLD, 320);
  assert.equal(shouldShowReadMore("RAVUNO GROUP develops everyday products."), false);
  assert.equal(shouldShowReadMore("Company information. ".repeat(20)), true);
});

test("RAVUNO logo replaces the header and footer monograms and Zuri is an additional product", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const brands = html.match(/class="brand-logo"[^>]*src="\/IMG-20261223-WA0037\.jpg"/g) || [];
  assert.equal(brands.length, 2);
  assert.match(html, /src="\/IMG-20261223-WA0057\.jpg"[^>]*alt="Zuri Beauty Soap/);
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.match(products, /Zuri Beauty Soap/);
  assert.match(products, /data-size-fr="125 g"/);
  assert.equal((products.match(/data-order-product=/g) || []).length, 2);
});

test("promotional posters sit immediately below DOSH and open in a lightbox", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.match(products, /IMG-20261223-WA0061\.jpg/);
  assert.match(products, /IMG-20261223-WA0062\.jpg/);
  assert.match(products, /data-promo-open/);
  assert.match(html, /<dialog[^>]*data-promo-dialog/);
  assert.match(products, /data-promo-close/);
  const cards = products.slice(0, products.indexOf('class="promo-gallery"'));
  assert.doesNotMatch(cards, /IMG-20261223-WA0061\.jpg|IMG-20261223-WA0062\.jpg/);
  assert.doesNotMatch(products, /Promotional image|Visuel promotionnel/);
  assert.equal(products.includes("A" + "-Posh"), false);
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(js, /promoDialog\.showModal\(\)/);
  assert.match(js, /setAttribute\("aria-pressed", String\(selected\)\)/);
});

test("homepage hero no longer contains animated product photographs", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="range-section"'));
  assert.doesNotMatch(hero, /data-hero-product-slideshow|data-hero-product-slide|hero-product-slideshow|hero-art/);
  assert.doesNotMatch(js, /heroProductSlides|data-hero-product-slide/);
});

test("all product enquiry actions share one WhatsApp button implementation", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 2);
  assert.equal((products.match(/class="product-order-button"/g) || []).length, 2);
  assert.equal((products.match(/<a class="product-order-button"[^>]+href="https:\/\/wa\.me\/25764220115\?text=/g) || []).length, 2);
  assert.match(css, /\.product-order-button\{[^}]*background:#0b6b5f/s);
  assert.match(css, /\.product-order-button\{[^}]*width:100%/s);
});

test("footer logo sits on a clean white background matching the logo artwork", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.footer-brand \.brand-logo\{[^}]*background:#fff/s);
  assert.doesNotMatch(css, /\.footer-brand \.brand-logo\{[^}]*mix-blend-mode:multiply/s);
});

test("catalogue product order buttons retain their shared WhatsApp styling", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 2);
  assert.match(css, /\.product-order-button\{[^}]*width:100%/s);
  assert.match(css, /\.product-order-button\{[^}]*height:48px/);
  assert.match(css, /\.product-order-button\{[^}]*background:#0b6b5f/s);
});

test("homepage hero contains no animated product slideshow styling", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /body:not\(\.ravuno-profile-page\) \.hero-art,\s*body:not\(\.ravuno-profile-page\) \.hero-product-slideshow\{display:none!important\}/);
});

test("homepage hero slideshow behavior has been removed", async () => {
  const { readFile } = await import("node:fs/promises");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.doesNotMatch(js, /heroProductSlides|heroProductIndex|showHeroProductSlide/);
});

test("site masthead uses the deep-blue brand background with accessible light controls", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const headerTheme = css.slice(css.indexOf("/* Deep-blue masthead:"));
  assert.match(headerTheme, /\.site-header\{background:var\(--blue\);color:var\(--white\)\}/);
  assert.match(headerTheme, /\.site-header \.brand-name\{color:#fff\}/);
  assert.match(headerTheme, /\.site-header \.language-switch\{color:#fff\}/);
  assert.match(headerTheme, /\.site-header \.drawer-toggle\{color:#fff\}/);
  assert.match(headerTheme, /\.site-header \.brand-logo\{background:#fff/);
});

test("corporate profile presents the group as a parent company and labels future sectors as planned", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  assert.match(html, /id="portfolio"/);
  assert.match(about, /ENVISAGÉ|DÉVELOPPEMENT/i);
  assert.match(about, /id="direction"/);
  assert.match(about, /société mère/i);
  assert.match(about, /class="about-lead"/);
  assert.doesNotMatch(about, /data-i18n="t185"/);
});


test("six homepage sector cards open their matching anchor on one all-sectors page", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const sectors = await readFile(new URL("../sectors.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const anchors = ["sector-manufacturing", "sector-agriculture", "sector-food-processing", "sector-engineering", "sector-trading", "sector-water"];
  for (const page of [html, astro]) {
    assert.equal((page.match(/class="sector-card"/g) || []).length, 6);
    anchors.forEach(anchor => assert.match(page, new RegExp('href="sectors\\.html#' + anchor + '"')));
    assert.match(page, /aria-label="Secteurs d’activité"/);
    assert.doesNotMatch(page, /href="(?:manufacturing|agriculture|food-processing|engineering|trading|water-services)\.html"/);
  }
  assert.equal((sectors.match(/class="all-sector-entry"/g) || []).length, 6);
  anchors.forEach(anchor => assert.match(sectors, new RegExp('id="' + anchor + '"')));
  assert.match(sectors, /id="sector-trading"[\s\S]*?Négoce &amp; fournitures|id="sector-trading"[\s\S]*?Négoce & fournitures/);
  assert.match(sectors, /href="#sector-water"/);
  assert.match(css, /\.corporate-sector-grid\{[^}]*display:flex/);
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(css, /\.sector-card\{[^}]*min-height:410px/i);
  assert.doesNotMatch(js, /advanceSector|data-sector-carousel/);
});

test("sector cards use warm ivory, stable interaction states, and user-controlled movement", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  for (const page of [html, astro]) {
    assert.equal((page.match(/class="sector-card"/g) || []).length, 6);
    assert.doesNotMatch(page, /FAITES DÉFILER POUR EXPLORER|SCROLL TO EXPLORE|data-sector-prev|data-sector-next|sector-development-note/);
    assert.match(page, /class="sector-card-focus"/);
  }
  assert.match(css, /\.sector-card\{[\s\S]*?background:var\(--surface-alt\)!important/i);
  assert.match(css, /\.sector-card\{[^}]*min-height:410px/i);
  assert.match(css, /\.sector-card:focus-visible/);
  assert.match(css, /-webkit-tap-highlight-color:transparent/);
  assert.doesNotMatch(js, /advanceSector|data-sector-carousel/);
  assert.match(js, /prefers-reduced-motion/);
});


test("homepage displays the complete corporate motto and removes redundant section eyebrows", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const translations = await readFile(new URL("../translations.js", import.meta.url), "utf8");
  for (const page of [html, astro]) {
    const hero = page.slice(page.indexOf('<section class="hero"'), page.indexOf('<section class="corporate-portfolio"'));
    assert.match(translations, /Building Industries\. Creating Opportunities\. Transforming Africa\./);
    assert.match(translations, /Bâtir l’industrie\. Créer des opportunités\. Transformer l’Afrique\./);
    assert.doesNotMatch(page, /OUR BUSINESS AREAS|NOS DOMAINES D’ACTIVITÉ/);
    assert.doesNotMatch(page, /DOSH PARTNERS|PARTENAIRES DOSH/);
    const distribution = page.slice(page.indexOf('<section class="distribution-section"'), page.indexOf('<section class="home-about-section"'));
    assert.match(translations, /Distributors/);
    assert.match(translations, /Retailers/);
  }
});

test("homepage section navigation keeps smooth anchor movement and a responsive masthead transition", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(css, /html\s*\{[^}]*scroll-behavior:\s*smooth/s);
  assert.match(css, /\.site-header\s*\{[^}]*transition:\s*transform\s+\.32s/s);
  assert.match(css, /\.corporate-portfolio-heading h2\s*\{[^}]*margin:\s*0\s+0\s+12px/s);
  assert.match(css, /\.distribution-points\s*\{[^}]*margin-top:\s*22px/s);
  assert.match(js, /requestAnimationFrame\(updateHeader\)/);
});



test("homepage hero uses the headquarters photograph with readable text layered over it", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const translations = await readFile(new URL("../translations.js", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="corporate-portfolio"'));
  assert.match(translations, /"t169": "<span class=&quot;hero-brand&quot;>RAVUNO GROUP\.<\/span>"/);
  assert.doesNotMatch(hero, /data-hero-product-slide|hero-product-slideshow|hero-art/);
  assert.doesNotMatch(js, /heroProductSlides|data-hero-product-slide/);
  assert.match(html, /rel="preload" as="image" href="\/file_00000000db54921183a967b781807ccb\.png" fetchpriority="high"/);
  assert.match(css, /body:not\(\.ravuno-profile-page\) \.hero\{[\s\S]*?background-image:[\s\S]*?url\(["']\/file_00000000db54921183a967b781807ccb\.png["']\)/);
  assert.match(hero, /<span class="hero-brand">RAVUNO GROUP\.<\/span>/);
  assert.match(css, /body:not\(\.ravuno-profile-page\) \.hero h1 \.hero-brand\{[^}]*color:inherit!important/);
  assert.match(css, /body:not\(\.ravuno-profile-page\) \.hero\{[\s\S]*?min-height:clamp\(500px,54vw,650px\)/);
  assert.doesNotMatch(hero, /<em>|hero-bottomline/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?body:not\(\.ravuno-profile-page\) \.hero\{[\s\S]*?background-position:56% center/);
});


test("homepage no longer contains the repetitive Who We Are company introduction", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const astro = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  for (const page of [html, astro]) {
    assert.doesNotMatch(page, /class="intro-section"|QUI NOUS SOMMES|WHO WE ARE|NOTRE ENTREPRISE|OUR COMPANY/);
    assert.match(page, /<section class="hero"/);
    assert.match(page, /<section class="corporate-portfolio"/);
  }
});


test("About Us uses the shared site top bar with its page title and no duplicate controls", async () => {
  const { readFile } = await import("node:fs/promises");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const homepage = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(about, /<header class="site-header">[\s\S]*?<span class="brand-name">RAVUNO <b>GROUP<\/b><\/span>[\s\S]*?<\/header>/);
  assert.match(about, /class="language-switch"/);
  assert.match(about, /class="drawer-toggle"/);
  assert.doesNotMatch(about, /about-back|about-language/);
  assert.equal((about.match(/<h1\b/g) || []).length, 1);
  assert.doesNotMatch(about, /class="profile-nav|class="profile-hero/);
  assert.match(homepage, /href="about\.html"/);
});


test("homepage has no standalone Contact Us hero and routes contact navigation to the footer", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="contact-section contact-hero"/);
  assert.match(html, /id="footer-contact"/);
  assert.match(html, /href="#footer-contact"/);
  assert.match(html, /href="https:\/\/wa\.me\/25764220115"/);
  assert.match(html, /href="tel:\+25764220115"/);
  assert.match(html, /href="mailto:info@ravunogroup\.com"/);
});

test("shared footer omits the About Us promo and balances Explore, Business Areas, Contact and Find Us", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, about, sectors, css] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../styles.css", import.meta.url), "utf8")
  ]);
  for (const page of [home, about, sectors]) {
    assert.equal(page.includes("footer-about-column"), false);
    assert.equal(page.includes("footer-about-heading"), false);
    assert.equal(page.includes("footer-explore-column"), true);
    assert.equal(page.includes("footer-business-column"), true);
    assert.equal(page.includes("footer-contact-column"), true);
    assert.equal(page.includes("footer-location-column"), true);
    assert.equal(page.includes('href="sectors.html#sector-water"'), true);
    assert.equal(page.includes('id="footer-contact"'), true);
    assert.equal(page.includes("Maramvya, Bujumbura"), true);
  }
  assert.equal(css.includes("grid-template-columns:repeat(2,minmax(0,1fr))"), true);
  assert.equal(css.includes(".footer-explore-column{grid-column:1;grid-row:2}"), true);
  assert.equal(css.includes(".footer-business-column{grid-column:2;grid-row:2}"), true);
  assert.equal(css.includes(".footer-contact-column{grid-column:1;grid-row:3"), true);
  assert.equal(css.includes(".footer-location-column{grid-column:2;grid-row:3}"), true);
});

test("sector page omits redundant group overlines and uses compact vertical spacing", async () => {
  const { readFile } = await import("node:fs/promises");
  const sectors = await readFile(new URL("../sectors.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(sectors, /RAVUNO GROUP · (?:AREAS OF DEVELOPMENT|PORTFOLIO OF ACTIVITIES|DOMAINES DE DÉVELOPPEMENT|PORTEFEUILLE D’ACTIVITÉS)/);
  assert.match(css, /\.all-sectors-page \.sector-copy\s*\{[^}]*padding:24px/);
  assert.match(css, /\.all-sectors-page \.sector-detail-content\s*\{[^}]*padding:24px/);
  assert.match(css, /\.all-sectors-page \.sectors-hero\s*\{[^}]*padding:38px/);
});


test("About Us uses meaningful photography throughout its major sections without image-label clutter", async () => {
  const { readFile } = await import("node:fs/promises");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  for (const section of ["about-intro", "about-history", "about-direction", "about-values", "about-portfolio", "about-growth"]) {
    assert.match(about, new RegExp('class="[^"]*' + section + '[^"]*"'));
  }
  assert.equal((about.match(/class="about-photo"/g) || []).length >= 5, true);
  assert.equal((about.match(/class="about-sector-photo"/g) || []).length, 0);
  assert.match(about, /alt="[^"]{12,}"/);
  assert.doesNotMatch(about, /IMAGE ILLUSTRATIVE|ILLUSTRATIVE IMAGE|RAVUNO GROUP ·|Photographie illustrative|Illustrative photograph/);
  assert.match(css, /\.about-page \.about-intro[\s\S]*?background:/);
  assert.match(css, /\.about-page \.about-photo/);
  assert.match(css, /\.about-page \.about-sector-photo/);
});

test("About Us uses a different photograph for every visual section and portfolio sector", async () => {
  const { readFile } = await import("node:fs/promises");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const sources = [...about.matchAll(/<img\\b[^>]*class="[^"]*about-photo[^"]*"[^>]*src="([^"]+)"/g)].map(match => match[1]);
  assert.equal(sources.length, 5, "sector photographs now live only on the dedicated Sectors page");
  assert.equal(new Set(sources).size, sources.length, "each About Us photograph must be unique");
  assert.ok(!sources.includes("/file_00000000db54921183a967b781807ccb.png"), "replace the previous hero background image");
});


test("all main pages share a complete, accessible corporate footer with clear column spacing", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, about, sectors, css] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../styles.css", import.meta.url), "utf8")
  ]);
  for (const page of [home, about, sectors]) {
    assert.match(page, /class="site-footer site-footer-expanded"/);
    assert.match(page, /footer-column footer-contact-column/);
    assert.match(page, /footer-column footer-location-column/);
    assert.match(page, /href="https:\/\/wa\.me\/25764220115"/);
    assert.match(page, /href="tel:\+25764220115"/);
    assert.match(page, /href="mailto:info@ravunogroup\.com"/);
    assert.match(page, /footer-whatsapp-mark/);
    assert.match(page, /footer-location-icon/);
    assert.match(page, /Maramvya, Bujumbura/);
  }
  assert.match(css, /\.site-footer-expanded \.footer-main[\s\S]*?column-gap:clamp\(36px,4\.4vw,68px\)/);
  assert.match(css, /\.site-footer-expanded \.footer-whatsapp-icon[\s\S]*?color:#fff/);
  assert.match(css, /\.site-footer-expanded \.footer-location-icon[\s\S]*?color:#fff/);
});


test("footer contact email and WhatsApp number stay on one line on narrow screens", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const footer = html.slice(html.lastIndexOf('<footer'), html.lastIndexOf('</footer>'));
  assert.match(footer, /info@ravunogroup\.com/);
  assert.match(footer, /\+257 64220115/);
  assert.match(css, /\.site-footer-expanded \.footer-contact-link[^}]*flex-wrap:nowrap/s);
  assert.match(css, /\.site-footer-expanded \.footer-contact-link span[^}]*white-space:nowrap/s);
  assert.match(css, /\.site-footer-expanded \.footer-contact-link[^}]*min-width:0/s);
  assert.match(css, /@media\s*\(max-width:\s*360px\)[\s\S]*footer-contact-link span[^}]*font-size:\s*10px/s);
});



test("footer stays compact with concise business-area labels and a strict two-row layout", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const dict = await readFile(new URL("../translations.js", import.meta.url), "utf8");
  for (const file of ["index.html", "about.html", "sectors.html"]) {
    const html = await readFile(new URL("../" + file, import.meta.url), "utf8");
    const footer = html.slice(html.lastIndexOf("<footer"), html.lastIndexOf("</footer>"));
    assert.doesNotMatch(footer, /RAVUNO GROUP is a Burundian private group|Learn more|En savoir plus/);
    for (const key of ["t073", "t074", "t075", "t076", "t077", "t078"]) {
      assert.ok(footer.includes('data-i18n="' + key + '"'), file + " is missing sector label key: " + key);
    }
    for (const label of ["Manufacturing", "Agriculture", "Food processing", "Engineering", "Trade and supplies", "Water services"]) {
      assert.ok(dict.includes('"'+label+'"'), "English sector label missing: " + label);
    }
    assert.match(footer, /footer-explore-column/);
    assert.match(footer, /footer-contact-column/);
    assert.match(footer, /footer-location-column/);
  }
  assert.match(css, /\.site-footer-expanded \.footer-explore-column\{grid-column:1;grid-row:2\}/);
  assert.match(css, /\.site-footer-expanded \.footer-business-column\{grid-column:2;grid-row:2\}/);
  assert.match(css, /\.site-footer-expanded \.footer-contact-column\{grid-column:1;grid-row:3/);
  assert.match(css, /\.site-footer-expanded \.footer-location-column\{grid-column:2;grid-row:3\}/);
  assert.match(css, /\.site-footer-expanded \.footer-business-column a\s*\{[^}]*line-height:1\.4/s);
});

test("DOSH distribution section keeps its enquiry form and uses a readable, image-led blue treatment", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, css] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8"),
    readFile(new URL("../styles.css", import.meta.url), "utf8")
  ]);
  for (const page of [home, astro]) {
    const section = page.slice(page.indexOf('<section class="distribution-section"'), page.indexOf('<section class="contact-section"'));
    assert.match(section, /class="distribution-photo"[^>]*src="\/IMG-20261223-WA0058\.jpg"/);
    assert.match(section, /<form id="distributor-form" class="distribution-form">/);
    for (const field of ["dist-name", "dist-town", "dist-phone", "dist-volume"]) assert.match(section, new RegExp('id="' + field + '"'));
    assert.match(section, /<button[^>]+type="submit"/);
  }
  assert.match(css, /\.distribution-copy::before/);
  assert.match(css, /\.distribution-section::after/);
  assert.match(css, /\.distribution-form input\{[^}]*background:var\(--surface-alt\)!important/s);
  assert.match(css, /\.distribution-form input:focus\{[^}]*outline/s);
  assert.match(css, /\.product-order-button,[\s\S]*?background:var\(--whatsapp-green\)!important/s);
  assert.match(css, /@media\s*\(max-width:\s*760px\)[\s\S]*?\.distribution-content\{[^}]*grid-template-columns:1fr/s);
});

test("promotional posters are moved to a compact tap-to-open gallery outside the product cards", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.match(products, /IMG-20261223-WA0061\.jpg/);
  assert.match(products, /IMG-20261223-WA0062\.jpg/);
  assert.match(products, /data-promo-open/);
  assert.match(products, /<dialog[^>]*data-promo-dialog/);
  assert.match(products, /data-promo-close/);
  const cards = products.slice(0, products.indexOf('class="promo-gallery"'));
  assert.doesNotMatch(cards, /IMG-20261223-WA0061\.jpg|IMG-20261223-WA0062\.jpg/);
  assert.doesNotMatch(products, /Promotional image|Visuel promotionnel/);
});


test("French and English use one central translation dictionary with persistent, correctly labelled switching", async () => {
  const { readFile } = await import("node:fs/promises");
  const [translations, js, home, about, sectors, astro] = await Promise.all([
    readFile(new URL("../translations.js", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8"),
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8")
  ]);
  assert.match(translations, /"fr":/);
  assert.match(translations, /"en":/);
  for (const page of [home, about, sectors, astro]) {
    assert.doesNotMatch(page, /data-fr=|data-en=|data-alt-fr=|data-alt-en=|data-size-fr=|data-size-en=/);
    assert.match(page, /data-i18n=/);
  }
  assert.match(home, /class="language-switch"[^>]*translate="no"/);
  assert.match(js, /localStorage\.getItem\(["']ravuno-language["']\)/);
  assert.match(js, /localStorage\.setItem\(["']ravuno-language["']/);
  assert.match(js, /document\.documentElement\.lang = language/);
  assert.match(js, /translations\[language\]/);
  assert.match(translations, /Food processing/);
  assert.match(translations, /Packaging/);
  assert.match(translations, /Mission/);
  assert.match(home, /data-en-label|data-i18n/);
});


test("mobile layout fixes preserve 20px sector gutters, hide floating WhatsApp over the form, and keep the menu usable", async () => {
  const { readFile } = await import("node:fs/promises");
  const [css, js, sectors, home] = await Promise.all([
    readFile(new URL("../styles.css", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../index.html", import.meta.url), "utf8")
  ]);
  assert.match(css, /\.all-sectors-page \.sector-detail-content\s*\{[^}]*padding-left:\s*20px/s);
  assert.match(css, /\.all-sectors-page \.sector-detail-content ul\s*\{[^}]*padding-left:\s*20px/s);
  assert.match(css, /\.whatsapp-float\.is-hidden\s*\{/);
  assert.match(js, /new IntersectionObserver[\s\S]*?distributorForm/);
  assert.match(css, /\.hero-actions\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(css, /\.hero-actions\s*>\s*a\s*\{[^}]*width:\s*100%/s);
  assert.match(css, /\.navigation-drawer\s*\{[^}]*background:\s*#142d70/s);
  assert.match(js, /menuIcon\.innerHTML\s*=\s*open\s*\?/);
  assert.match(js, /drawer\?\.querySelectorAll\("a"\)/);
  assert.match(css, /\.all-sectors-page \.sector-detail-note\s*\{[^}]*margin:\s*0/s);
  assert.match(sectors, /class="all-sector-entry"/);
  assert.match(home, /id="distributor-form"/);
});



test("all pages use the shared RAVUNO design tokens and mobile type scale", async () => {
  const { readFile } = await import("node:fs/promises");
  const [css, home, about, sectors] = await Promise.all([
    readFile(new URL("../styles.css", import.meta.url), "utf8"),
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8")
  ]);
  for (const token of [
    "--navy:#142B6F", "--gold:#D4A537", "--surface:#FFFFFF",
    "--surface-alt:#F4F7FB", "--body-text:#1F2937",
    "--whatsapp-green:#0B6B5B"
  ]) assert.ok(css.includes(token), "missing design token " + token);

  assert.match(css, /\.site-header\{[^}]*background:var\(--navy\)!important\}/);
  assert.match(css, /\.site-footer\.site-footer-expanded\{[^}]*background:var\(--navy\)!important\}/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?h1,[\s\S]*?font-size:34px!important/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?h2,[\s\S]*?font-size:26px!important/);
  assert.match(css, /@media\(max-width:760px\)[\s\S]*?body\{font-size:16px!important\}/);
  assert.match(css, /\.eyebrow,\.overline,\.section-label\{display:none!important\}/);
  assert.match(css, /\.product-order-button,[\s\S]*?background:var\(--whatsapp-green\)!important/);
  assert.match(css, /\.all-sectors-page \[data-sector-tone="2"\],[\s\S]*?\[data-sector-tone="6"\]\{[\s\S]*?background:var\(--surface-alt\)!important/);
  for (const page of [home, about, sectors]) assert.match(page, /href="styles\.css(?:\?[^"]*)?"/i);
});


test("homepage follows the requested conversion-first section order and removes the slogan strip", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, translations] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8"),
    readFile(new URL("../translations.js", import.meta.url), "utf8")
  ]);
  for (const page of [home, astro]) {
    const order = [
      '<section class="hero"',
      '<section class="range-section"',
      '<section class="distribution-section"',
      '<section class="home-about-section"',
      '<section class="corporate-portfolio"',
      '<footer'
    ].map(marker => page.indexOf(marker));
    assert.ok(order.every(position => position >= 0), "all requested homepage sections must exist");
    assert.ok(order.every((position, index) => index === 0 || order[index - 1] < position), "homepage sections must follow hero, products, distributor form, About, sectors, footer");
    const hero = page.slice(order[0], order[1]);
    assert.match(hero, /data-i18n="t007"[^>]*>See our soaps|data-i18n="t007">Voir nos savons/);
    assert.match(hero, /href="#dosh"/);
    assert.match(hero, /data-i18n="t182"/);
    assert.match(hero, /href="#distribution"/);
    assert.doesNotMatch(hero, /hero-bottomline/);
    assert.match(page, /data-i18n="t183"/);
    assert.match(page, /data-i18n="t181"/);
    assert.match(page, /href="about\.html"/);
    assert.match(page, /data-i18n="t170">Nos secteurs/);
    assert.match(page, /class="gallery-section"[^>]*hidden/);
    assert.doesNotMatch(page, /class="contact-section"/);
  }
  assert.match(translations, /"t181": "Order on WhatsApp or stock them in your shop\\. From RAVUNO GROUP, Burundi\\."/);
  assert.match(translations, /"t182": "Become a distributor"/);
  assert.match(translations, /"t184": "Read more about us"/);
});


test("About and Sectors use one sector taxonomy, a single status note, and concise sector profiles", async () => {
 const { readFile } = await import("node:fs/promises");
 const [about,sectors,home,translations]=await Promise.all(["about.html","sectors.html","index.html","translations.js"].map(path=>readFile(new URL("../"+path,import.meta.url),"utf8")));
 const names=["Manufacturing","Agriculture","Food processing","Engineering","Trade and supplies","Water services"];
 assert.equal((about.match(/data-i18n="t185"/g)||[]).length,0);
  assert.equal((sectors.match(/data-i18n="t185"/g)||[]).length,1);
 for(const page of [home,about,sectors]){const footer=page.slice(page.lastIndexOf("<footer"),page.lastIndexOf("</footer>"));for(const key of ["t073","t074","t075","t076","t077","t078"])assert.ok(footer.includes('data-i18n="'+key+'"'),"footer sector key "+key);}
  for (const name of names) assert.ok(translations.includes(`"${name}"`), "English sector label " + name);
 const entries=[...sectors.matchAll(/<section class="all-sector-entry"[^>]*>([\s\S]*?)(?=<section class="all-sector-entry"|<\/main>)/g)].map(x=>x[1]);assert.equal(entries.length,6);
 for(const entry of entries){assert.equal((entry.match(/<img\b/g)||[]).length,1);assert.equal((entry.match(/<li>/g)||[]).length,3);assert.doesNotMatch(entry,/Development status|Statut de développement|Develop with method|Développer avec méthode|OUR APPROACH|NOTRE APPROCHE/i);assert.doesNotMatch(entry,/sector-detail-note|sector-detail-status/);const d=entry.match(/class="sector-detail-intro"[^>]*>([\s\S]*?)<\/p>/)?.[1]||"";assert.equal((d.match(/[.!?](?:\s|$)/g)||[]).length,2);}
 assert.match(about,/<h1 class="about-intro-title" data-i18n="t186"/);assert.match(about,/<p class="about-lead" data-i18n="t187"/);assert.match(about,/<span class="brand-name">RAVUNO <b>GROUP<\/b><\/span>/);assert.doesNotMatch(about,/<h1 class="brand-name">About Us<\/h1>/);
 for(const lang of ["fr","en"]){const st=translations.indexOf('"'+lang+'": {'),en=lang==="fr"?translations.indexOf('"en": {',st):translations.lastIndexOf("\n  }\n};");const block=translations.slice(st,en);for(const key of ["t185","t186","t187"])assert.match(block,new RegExp('"'+key+'"'));}
});


test("distributor enquiry requires role, product, name, town and phone; volume is optional", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, js] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8")
  ]);
  for (const page of [home, astro]) {
    const form = page.slice(page.indexOf('<form id="distributor-form"'), page.indexOf('</form>'));
    assert.match(form, /type="radio"[^>]*name="contactType"[^>]*required/);
    assert.match(form, /name="product"[^>]*required/);
    for (const field of ["dist-name", "dist-town", "dist-phone"]) assert.match(form, new RegExp('id="' + field + '"[^>]*required'));
    assert.match(form, /id="dist-phone"[^>]*type="tel"[^>]*inputmode="tel"/);
    assert.match(form, /id="dist-volume"[^>]*type="number"[^>]*inputmode="numeric"/);
    assert.doesNotMatch(form, /id="dist-volume"[^>]*required/);
  }
  assert.match(js, /fields\.contactType/);
  assert.match(js, /fields\.product/);
  assert.match(js, /fields\.volume/);
  assert.match(js, /buildDistributorMessage\(fields, language\)/);
});

test("home, About and Sectors publish page-specific Open Graph metadata and a favicon", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const path of ["index.html", "about.html", "sectors.html"]) {
    const page = await readFile(new URL("../" + path, import.meta.url), "utf8");
    assert.match(page, /<title[^>]*>[^<]+<\/title>/);
    assert.match(page, /name="description"[^>]*content="[^"]+"/);
    assert.match(page, /property="og:title"/);
    assert.match(page, /property="og:description"/);
    assert.match(page, /property="og:image"/);
    assert.match(page, /property="og:type"/);
    assert.match(page, /name="twitter:card"/);
    assert.match(page, /rel="icon"[^>]*href="\/favicon\.svg"/);
  }
});


test("requested homepage copy, distribution image and French SEO metadata stay consistent", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const path of ["index.html", "src/pages/index.astro"]) {
    const page = await readFile(new URL("../" + path, import.meta.url), "utf8");
    assert.match(page, /class="distribution-photo"[^>]*src="\/IMG-20261223-WA0058\.jpg"/);
    assert.match(page, /<title[^>]*>RAVUNO GROUP — Bâtir l’industrie\. Créer des opportunités\. Transformer l’Afrique\.<\/title>/);
    assert.match(page, /name="description"[^>]*content="RAVUNO GROUP est un groupe privé burundais en développement, avec une ambition industrielle et commerciale à l’échelle africaine\."/);
    assert.match(page, /property="og:title"[^>]*content="RAVUNO GROUP — Bâtir l’industrie\. Créer des opportunités\. Transformer l’Afrique\."/);
    assert.match(page, /property="og:description"[^>]*content="RAVUNO GROUP est un groupe privé burundais en développement, avec une ambition industrielle et commerciale à l’échelle africaine\."/);
    assert.match(page, /data-i18n="t083">RAVUNO GROUP est un groupe d’entreprises privé d’origine burundaise\./);
  }
  const sectors = await readFile(new URL("../sectors.html", import.meta.url), "utf8");
  assert.doesNotMatch(sectors, /Sélectionnez un secteur/);
  for (const path of ["about.html", "sectors.html"]) {
    const page = await readFile(new URL("../" + path, import.meta.url), "utf8");
    const title = page.match(/<title[^>]*>([^<]+)<\/title>/)?.[1];
    const ogTitle = page.match(/property="og:title"[^>]*content="([^"]+)"/)?.[1];
    const description = page.match(/name="description"[^>]*content="([^"]+)"/)?.[1];
    const ogDescription = page.match(/property="og:description"[^>]*content="([^"]+)"/)?.[1];
    assert.equal(title, ogTitle);
    assert.equal(description, ogDescription);
    assert.doesNotMatch(title, /About Us|Business sectors|Building Industries/);
    assert.doesNotMatch(description, /Discover|Explore/);
  }
});


test("sector taxonomy, section headings, status labels, product and distribution copy, and image alt text are bilingual and consistent", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, about, sectors, translations] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../translations.js", import.meta.url), "utf8")
  ]);
  const pages = [home, astro, about, sectors];
  for (const page of pages) {
    const footer = page.slice(page.lastIndexOf("<footer"), page.lastIndexOf("</footer>"));
    assert.match(footer, /data-i18n="t072">NOS SECTEURS|data-i18n="t072">OUR SECTORS/);
    for (const key of ["t073","t074","t075","t076","t077","t078"]) assert.ok(footer.includes('data-i18n="' + key + '"'));
    assert.doesNotMatch(page, /Nos perspectives|Nos activités|Nos domaines d’activité|Our areas of activity|Our business sectors|Where we’re heading/);
  }
  for (const page of [home, astro]) {
    assert.match(page, /<h2 id="portfolio-heading" data-i18n="t170">Nos secteurs/);
    assert.match(page, /data-i18n="t188">En développement/);
    assert.equal((page.match(/data-i18n="t189">Projet futur/g) || []).length, 5);
    assert.match(page, /data-i18n="t045">SAVON MULTIUSAGE/);
    assert.match(page, /data-i18n="t058">Vous voulez vendre nos savons dans votre région/);
    assert.doesNotMatch(page, /section-label-number">0[23]/);
    assert.doesNotMatch(page, /alt="[^"]*(?:multipurpose soap product|Zuri Beauty Soap product|Metal fabrication workshop|A farmer harvesting|Fresh vegetables being washed|Precision metal components|Warehouse worker organizing|Aerial view of circular)/);
  }
  assert.match(about, /<h2 data-i18n="t105">Nos secteurs/);
  assert.match(sectors, /<h1 data-i18n="t121">Nos secteurs/);
  for (const lang of ["fr", "en"]) {
    const start = translations.indexOf('"' + lang + '": {');
    const end = lang === "fr" ? translations.indexOf('"en": {', start) : translations.lastIndexOf("\n  }\n};");
    const dict = translations.slice(start, end);
    const expected = lang === "fr"
      ? ["Fabrication","Agriculture","Transformation alimentaire","Ingénierie","Commerce et fournitures","Services de l'eau","Nos secteurs","En développement","Projet futur","SAVON MULTIUSAGE"]
      : ["Manufacturing","Agriculture","Food processing","Engineering","Trade and supplies","Water services","Our sectors","In development","Future project","MULTIPURPOSE SOAP"];
    for (const value of expected) assert.ok(dict.includes(JSON.stringify(value)), lang + " translation " + value);
    for (const key of ["a155","a156","a157","a158","a159","a160","a161","a162","a163","a164","a165","a166","a167","a168","a169","a170","a171","a172"]) assert.match(dict, new RegExp('"' + key + '"'));
  }
});


test("homepage product posters sit below DOSH, product orders are direct WhatsApp links, and enquiry fields show required markers", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, js] = await Promise.all(["index.html","src/pages/index.astro","app.js"].map(path => readFile(new URL("../"+path, import.meta.url),"utf8")));
  for (const page of [home, astro]) {
    const products = page.slice(page.indexOf('<div class="product-grid">'), page.indexOf('<section class="distribution-section"'));
    assert.ok(products.indexOf('data-product-name="DOSH"') < products.indexOf('class="promo-gallery"'));
    assert.ok(products.indexOf('class="promo-gallery"') < products.indexOf('data-product-name="Zuri Beauty Soap"'));
    assert.equal((products.match(/data-order-product=/g)||[]).length,2);
    assert.match(products,/data-order-product="DOSH"[^>]*href="https:\/\/wa\.me\/25764220115\?text=/);
    assert.match(products,/data-order-product="Zuri Beauty Soap"[^>]*href="https:\/\/wa\.me\/25764220115\?text=/);
    assert.doesNotMatch(page,/class="distribution-points"/);
    const form=page.slice(page.indexOf('<form id="distributor-form"'),page.indexOf('</form>'));
    for(const id of ["dist-product","dist-name","dist-town","dist-phone"]) assert.match(form,new RegExp('for="'+id+'"[^>]*>[\\s\\S]*?\\*'));
    assert.match(form,/legend[^>]*>[^<]*\*/);
    assert.match(form,/role="alert"/);
    assert.match(form,/data-i18n="requiredFieldsMessage"/);
    assert.doesNotMatch(form,/Commerçants|Distributeurs/);
    assert.match(page,/class="hero-intro"[^>]*data-i18n="t181"/);
    assert.match(page,/href="#footer-contact"[^>]*>[\\s\\S]*?data-i18n="t005"/);
    assert.match(page,/class="whatsapp-float"[^>]*href="https:\/\/wa\.me\/25764220115\?text=/);
  }
  assert.match(js,/buildProductEnquiryMessage\(name, size, language\)/);
  assert.match(js,/setCustomValidity|reportValidity/);
  assert.match(js,/requiredFieldsMessage/);
  assert.match(js,/whatsappGreeting/);
});


test("review pages are noindex and use the RAVUNO navy browser theme colour", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const path of ["index.html","about.html","sectors.html","src/pages/index.astro"]) {
    const html = await readFile(new URL("../"+path, import.meta.url), "utf8");
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(html, new RegExp(`<meta name="theme-color" content="${path === "index.html" || path === "src/pages/index.astro" ? "#ffffff" : "#142d70"}">`));
  }
});

test("reported Sectors, form, About spacing and shared header bugs stay fixed", async () => {
  const { readFile } = await import("node:fs/promises");
  const [sectors, about, home, css] = await Promise.all([
    readFile(new URL("../sectors.html", import.meta.url), "utf8"),
    readFile(new URL("../about.html", import.meta.url), "utf8"),
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../styles.css", import.meta.url), "utf8")
  ]);

  assert.doesNotMatch(sectors.slice(0, sectors.indexOf("</head>")), /\\n<link/);
  const entries = [...sectors.matchAll(/<section class="all-sector-entry"[\s\S]*?<\/section>/g)].map(match => match[0]);
  assert.equal(entries.length, 6);
  for (const entry of entries) {
    const copyStart = entry.indexOf('<div class="sector-copy">');
    const copyEnd = entry.indexOf("</div></div></section>", copyStart);
    const listStart = entry.indexOf('<ul class="sector-feature-list"');
    assert.ok(copyStart >= 0 && listStart > copyStart && listStart < copyEnd,
      "each sector bullet list must sit directly below its paragraph in the same text column");
    assert.equal((entry.match(/<li>/g) || []).length, 3);
    assert.doesNotMatch(entry, /class="sector-detail-content"/);
  }

  assert.ok(css.includes('.all-sectors-page [data-sector-tone="2"] .sector-copy .sector-detail-intro,'));
  assert.ok(css.includes('.all-sectors-page [data-sector-tone="5"] .sector-copy .sector-detail-intro{'));
  assert.ok(css.includes('color:var(--body-text)!important;'));
  assert.ok(css.includes('.all-sectors-page [data-sector-tone="2"] .sector-media,'));
  assert.ok(css.includes('box-shadow:none!important;'));
  assert.ok(css.includes('.sector-feature-list{'));
  assert.ok(css.includes('margin:14px 0 0!important;'));
  assert.match(css, /\.distribution-form\{\s*grid-template-columns:minmax\(0,1fr\)!important;/);
  assert.match(css, /\.distribution-form>\s*label,[\s\S]*?\.distribution-form>\s*select/);
  assert.match(css, /\.distribution-form>\s*input,[\s\S]*?\.distribution-form>\s*select\{[^}]*width:100%/);
  assert.match(css, /\.about-page \.about-intro\.about-intro-visual\{margin-bottom:0!important\}/);
  assert.match(css, /\.about-page \.about-reading-page\{padding-bottom:0!important\}/);
  assert.doesNotMatch(css, /\.about-page \.site-header \.brand-name\s*\{/);
  assert.match(about, /<span class="brand-name">RAVUNO <b>GROUP<\/b><\/span>/);
  assert.match(home, /<span class="brand-name">RAVUNO <b>GROUP<\/b><\/span>/);
});


test("RAVUNO finishing pass: hero, product gallery, retailer form, sector cards, page CTAs, footer and floating WhatsApp", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, about, sectors, js, css, translations] = await Promise.all(
    ["index.html","src/pages/index.astro","about.html","sectors.html","app.js","styles.css","translations.js"].map(path => readFile(new URL("../"+path, import.meta.url), "utf8"))
  );
  for (const page of [home, astro]) {
    const hero = page.slice(page.indexOf('<section class="hero"'), page.indexOf('<section class="range-section"'));
    assert.match(hero, /hero-primary-cta/);
    assert.match(hero, /hero-secondary-cta/);
    assert.doesNotMatch(hero, /<svg/);
    assert.doesNotMatch(page, /class="sector-card-number"/);
    assert.match(page, /data-image-src="\/IMG-20261223-WA0059\.jpg"/);
    assert.match(page, /data-image-src="\/IMG-20261223-WA0060\.jpg"/);
    assert.doesNotMatch(page, /class="distribution-photo"/);
    assert.match(page, /name="contactType" value="retailer"/);
    const footer = page.slice(page.indexOf('<footer class="site-footer'), page.indexOf('</footer>'));
    assert.match(footer, /class="footer-slogan"[^>]*>[\s\S]*?<span>Building Industries\.<\/span>[\s\S]*?<span>Creating Opportunities\.<\/span>[\s\S]*?<span>Transforming Africa\.<\/span>/);
    assert.match(footer, /footerWhatsappLabel/);
    assert.match(footer, /footerCallLabel/);
    assert.match(footer, /google\.com\/maps\/search/);
  }
  for (const page of [about, sectors]) {
    assert.match(page, /class="page-distributor-cta"/);
    assert.match(page, /href="index\.html#distribution"/);
  }
  assert.match(js, /productImage\.src = button\.dataset\.imageSrc/);
  assert.match(js, /\[distributorForm, \.\.\.document\.querySelectorAll\("\[data-order-product\], \.site-footer"\)\]/);
  assert.match(css, /\.hero-primary-cta/);
  assert.match(css, /\.promo-gallery-item img\{height:auto!important;aspect-ratio:auto!important;object-fit:contain!important/);
  assert.match(css, /\.about-page \.about-direction-grid article\{background:transparent!important/);
  assert.match(css, /\.sector-status-label\{display:inline-flex!important/);
  assert.match(css, /\.site-footer-expanded \.footer-slogan\{display:flex;flex-direction:column/);
  assert.match(css, /\.page-distributor-cta-button/);
  assert.match(translations, /"formMerchant": "Retailer"/);
  assert.match(translations, /"footerCallLabel": "Call"/);
});


test("RAVUNO homepage and About copy use the approved bilingual wording", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, astro, about, sectors, translations] = await Promise.all(["index.html","src/pages/index.astro","about.html","sectors.html","translations.js"].map(path => readFile(new URL("../"+path, import.meta.url), "utf8")));
  for (const page of [home, astro]) {
    assert.match(page, /<h1 data-i18n="t169">Les savons DOSH et Zuri<\/h1>/);
    assert.match(page, /class="hero-intro"[^>]*>Commandez sur WhatsApp ou vendez-les dans votre boutique\. Par RAVUNO GROUP, au Burundi\./);
    assert.match(page, /<h2 data-i18n="t172">Nos savons<\/h2>/);
    assert.match(page, /data-i18n="t044">Choisissez un format et commandez sur WhatsApp\./);
    assert.match(page, /data-i18n="t047"[^>]*>1 kg, bleu ciel/);
    assert.match(page, /data-i18n="t048"[^>]*>1 kg, blanc/);
    assert.match(page, /data-i18n="t173">Devenir distributeur<\/h2>/);
    assert.match(page, /data-i18n="t058">Vous voulez vendre nos savons dans votre région/);
    assert.match(page, /data-i18n="t009">Nous commençons par la fabrication/);
    assert.doesNotMatch(page, /data-i18n="t043"|data-i18n="t050"|data-i18n="t061"/);
  }
  assert.match(about, /data-i18n="t106">Nous commençons par la fabrication/);
  assert.match(about, /data-i18n="t118">Comment nous comptons nous développer/);
  assert.doesNotMatch(sectors, /data-i18n="t122"/);
  for (const phrase of ["DOSH and Zuri soaps","Order on WhatsApp or stock them in your shop. From RAVUNO GROUP, Burundi.","Our soaps","Pick a size and order on WhatsApp.","1 kg, sky blue","1 kg, white","Become a distributor","Want to sell our soaps in your area? Send us your details on WhatsApp.","starting with manufacturing. The other five sectors come later.","How we plan to grow"]) assert.ok(translations.includes(phrase), "Missing English copy: "+phrase);
});


test("RAVUNO performance and motion preferences: early language, image priority, restrained transitions and reduced motion", async () => {
  const { readFile } = await import("node:fs/promises");
  const [home, about, sectors, app, css] = await Promise.all(
    ["index.html","about.html","sectors.html","app.js","styles.css"].map(path => readFile(new URL("../"+path, import.meta.url), "utf8"))
  );
  for (const page of [home, about, sectors]) {
    const head = page.slice(0, page.indexOf("</head>"));
    assert.match(head, /<script>[^<]*ravuno-language[^<]*<\/script>/);
    assert.match(head, /language-pending/);
    assert.match(page, /scroll-padding-top:\s*82px|scroll-margin-top:\s*82px/);
  }
  assert.match(home, /fetchpriority="high"/);
  assert.match(home, /loading="lazy"/);
  assert.match(app, /language-pending/);
  assert.match(app, /product-image-changing/);
  assert.doesNotMatch(app, /querySelectorAll\("\\[data-reveal\\]"\)/);
  assert.doesNotMatch(css, /body\.motion-ready \[data-reveal\]\s*\{/);
  assert.match(css, /transition[^;]*150ms/);
  assert.match(css, /transition[^;]*200ms/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.doesNotMatch(css, /parallax|slider-fade|section-fade/);
});
