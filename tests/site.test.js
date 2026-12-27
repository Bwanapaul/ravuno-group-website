import test from "node:test";
import assert from "node:assert/strict";
import { buildWhatsAppUrl, buildOrderMessage, buildDistributorMessage, WHATSAPP_NUMBER } from "../app.js";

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

test("each product has an individual bilingual enquiry action", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
  assert.match(products, /data-product-fr="DOSH 1 kg – Bleu ciel"/);
  assert.match(products, /data-product-fr="DOSH 1 kg – Blanc"/);
  assert.match(products, /data-product-fr="DOSH 800 g"/);
  assert.doesNotMatch(products, /type="number"|class="quantity"/);
  assert.doesNotMatch(products, /Sélectionnez les quantités|Select the quantities/i);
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
  assert.match(html, /id="entreprise"/);
  assert.match(html, /id="dosh"/);
  assert.match(html, /id="distribution"/);
  assert.doesNotMatch(html, /class="menu-toggle"|class="main-nav"/);
  assert.doesNotMatch(html, /href="(?:products|distributors|contact)\.html"/);
  assert.match(html, /href="about\.html"[^>]*data-read-more/);
});

test("homepage uses meaningful inline SVG icons and an accessible primary navigation", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<nav[\s\S]*aria-label=/i);
  assert.match(html, /<svg[\s\S]*viewBox=/i);
  assert.match(html, /aria-label="WhatsApp"/i);
  assert.match(html, /aria-label="Location"/i);
  assert.match(html, /aria-label="Email"/i);
  assert.match(html, /aria-label="Phone"/i);
  assert.match(html, /class="contact-links"/i);
});

test("visual system defines restrained charcoal, pure white, blue and limited gold surfaces", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--charcoal:\s*#20252b/i);
  assert.match(css, /--white:\s*#ffffff/i);
  assert.match(css, /--blue:\s*#(?:0c2078|142d70)/i);
  assert.match(css, /--gold:\s*#c[0-9a-f]{5}/i);
  assert.match(css, /\.hero\{/);
  assert.match(css, /\.distribution/);
});

test("mobile navigation remains visible and blue accents are used beyond navy", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /--blue-sky:\s*#9ed4ef/i);
  assert.match(css, /--blue-ice:\s*#e8f3fb/i);
  assert.match(css, /--blue-cobalt:\s*#2856a5/i);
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
  assert.match(html, /href="https:\/\/wa\.me\/25764220115"/);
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
  assert.ok(css.includes(".intro-section{padding:52px"));
  assert.ok(css.includes(".range-section{padding:52px"));
  assert.ok(css.includes(".distribution-section{padding:52px"));
});

test("company origin is stated without repeating the street-level contact location", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const intro = html.slice(html.indexOf('<section class="intro-section"'), html.indexOf('<section class="corporate-portfolio"'));
  assert.doesNotMatch(intro, /intro-aside|Bujumbura|Maramvya|Location/i);
  assert.match(intro, /Burundi/i);
  assert.doesNotMatch(intro, /Maramvya|Bujumbura/i);
});


test("company story is a curved blue feature with readable white typography", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.intro-section\{[^}]*background:linear-gradient/i);
  assert.match(css, /\.intro-section\{[^}]*border-radius:132px 0 132px 0/i);
  assert.match(css, /\.intro-section \.intro-content h2\{color:#fff\}/i);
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
  assert.match(css, /--gold-text:\s*#80611f/i);
  assert.match(css, /--blue-strong:\s*#23458f/i);
  assert.match(css, /background:#128c7e/i);
  assert.match(css, /scroll-padding-top:96px/i);
  assert.match(css, /env\(safe-area-inset-bottom\)/i);
});

test("the hero establishes RAVUNO GROUP as the parent-company identity and leads to its products", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="intro-section"'));
  assert.match(hero, /RAVUNO GROUP/);
  assert.match(hero, /Bâtir l’industrie|Building industries/i);
  assert.match(hero, /Créer des opportunités|Creating opportunities/i);
  assert.match(hero, /href="#dosh"/);
  assert.doesNotMatch(hero, /DOSH, le savon polyvalent|DOSH, multipurpose soap/i);
});

test("distribution uses a distinct light-blue surface with dark readable copy", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.distribution-section\{[^}]*background:var\(--blue-mist\)/s);
  assert.match(css, /\.distribution-form\{[^}]*background:var\(--white\)/s);
});


test("dark company feature keeps both white and gold typography above AA contrast", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /background:linear-gradient\(122deg,#23458f 0%,#1b397d 52%,#142d70 100%\)/i);
  assert.match(css, /\.intro-section \.section-label\{color:#fff\}/i);
  assert.match(css, /\.intro-section \.intro-content \.overline\{color:#f0d9a5\}/i);
  assert.match(css, /\.distribution-copy \.overline\{color:var\(--gold-text\)\}/i);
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
  assert.match(css, /\.hero h1 em,.distribution-copy h2 em\{color:var\(--gold-text\)\}/i);
  assert.match(css, /\.intro-section \.intro-content h2 em\{color:#f0d9a5\}/i);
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

test("DOSH product cards use individual WhatsApp enquiry actions instead of quantity inputs", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
  assert.doesNotMatch(products, /type="number"|class="quantity"|id="send-order"|class="order-strip"/);
  assert.match(products, /DOSH 1 kg – Bleu ciel/);
  assert.match(products, /DOSH 1 kg – Blanc/);
  assert.match(products, /DOSH 800 g/);
});

test("product enquiry message identifies one selected DOSH format without requiring quantity", async () => {
  const { buildProductEnquiryMessage } = await import("../app.js");
  assert.match(buildProductEnquiryMessage("DOSH 1 kg – Bleu ciel", "fr"), /DOSH 1 kg – Bleu ciel/);
  assert.match(buildProductEnquiryMessage("DOSH 800 g", "en"), /DOSH 800 g/);
});

test("product actions use a high-contrast green WhatsApp style", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.product-order-button\{[^}]*background:#128c7e/s);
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
    const hero = page.slice(page.indexOf('<section class="hero"'), page.indexOf('<section class="intro-section"'));
    assert.doesNotMatch(hero, /UN GROUPE BURUNDAIS, UNE AMBITION AFRICAINE|A BURUNDIAN GROUP, AN AFRICAN AMBITION/);
    assert.match(hero, /<div class="hero-copy">\s*<h1/);
  }
  assert.match(css, /\.hero-copy\s*\{[^}]*padding-top:\s*0/s);
});

test("contact section is a sapphire-blue inset panel with four rounded corners", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /<section class="contact-section" id="contact">/);
  assert.match(css, /\.contact-section\{[^}]*background:#2856a5[^}]*border-radius:48px[^}]*margin:0 clamp\(16px,3vw,44px\)/s);
});

test("navigation drawer uses a soft translucent muted-blue surface with white text and an SVG icon for every destination", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const drawer = html.slice(html.indexOf('<aside class="navigation-drawer"'), html.indexOf("</aside>"));
  const links = drawer.match(/<a href=/g) || [];
  assert.equal(links.length, 6);
  assert.equal((drawer.match(/<svg/g) || []).length, 6);
  assert.match(css, /\.navigation-drawer\{[^}]*background:rgba\(47,91,132,\.78\)/i);
  assert.match(css, /backdrop-filter:blur\(14px\)/i);
  assert.match(css, /border-radius:14px/i);
  assert.match(css, /\.drawer-links a\{[\s\S]*?color:#fff/i);
  assert.match(css, /\.drawer-links a:hover[\s\S]*?background:rgba\(255,255,255,/i);
});

test("company section keeps its original corner treatment", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.intro-section\{[\s\S]*?border-radius:132px 0 132px 0;/);
  assert.match(css, /\.intro-section\{border-radius:0 0 76px 0\}/);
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
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
  assert.equal((products.match(/<use href="#icon-whatsapp"\/>/g) || []).length, 9);
  assert.match(css, /\.product-order-button\{[^}]*background:#128c7e/s);
  assert.match(css, /\.product-order-button\{[^}]*color:#fff/s);
});

test("Read More is hidden for short copy and opens a real company detail page when copy grows", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const detail = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(html, /data-read-more[^>]*hidden/);
  assert.match(html, /href="about\.html"/);
  assert.match(js, /READ_MORE_THRESHOLD/);
  assert.match(js, /shouldShowReadMore/);
  assert.match(detail, /data-about-full-story/);
  assert.doesNotMatch(detail, /http-equiv="refresh"/i);
});

test("gallery is separate from DOSH product cards and waits for real uploaded photographs", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const gallery = html.slice(html.indexOf('id="gallery"') - 120, html.indexOf('id="gallery"') + 2200);
  assert.match(gallery, /class="gallery-section"/);
  assert.match(gallery, /hidden/);
  assert.match(gallery, /data-gallery-track/);
  assert.match(gallery, /data-gallery-prev/);
  assert.match(gallery, /data-gallery-next/);
  assert.match(html, /data-gallery-nav[^>]*hidden/);
  assert.match(js, /data-gallery-slide/);
  assert.match(js, /5500/);
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.doesNotMatch(products, /data-gallery-slide/);
});

test("About section has an optional staff-photo area that stays hidden until real profiles are added", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const intro = html.slice(html.indexOf('<section class="intro-section"'), html.indexOf('<section class="gallery-section"'));
  assert.match(intro, /data-company-people[^>]*hidden/);
  assert.match(intro, /data-company-people-grid/);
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
  assert.match(products, /125 g, 225 g and 250 g formats/);
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
});

test("uploaded DOSH and A-Posh product images appear in the product range without replacing existing products", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  for (const filename of ["IMG-20261223-WA0058.jpg","IMG-20261223-WA0059.jpg","IMG-20261223-WA0060.jpg","IMG-20261223-WA0061.jpg","IMG-20261223-WA0062.jpg"]) {
    assert.ok(products.includes(filename), filename + " should be displayed in the product range");
  }
  for (const name of ["DOSH 600 g","Carton DOSH","A-Posh"]) assert.ok(products.includes(name), name + " product label should be present");
  for (const existing of ["DOSH 1 kg","DOSH 800 g","Zuri Beauty Soap"]) assert.ok(products.includes(existing), existing + " must remain visible");
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
});

test("hero image area below Explore DOSH rotates through every supplied product photograph", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="intro-section"'));
  const heroSlideshow = hero.slice(hero.indexOf('data-hero-product-slideshow'), hero.indexOf('</div>', hero.indexOf('data-hero-product-slideshow')));
  assert.match(heroSlideshow, /data-hero-product-slideshow/);
  for (const image of ["WA0057", "WA0058", "WA0059", "WA0060", "WA0061", "WA0062"]) assert.match(heroSlideshow, new RegExp(image));
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.doesNotMatch(products, /data-hero-product-slideshow|data-hero-product-slide/);
  assert.match(js, /data-hero-product-slide/);
  assert.match(js, /heroProductSlides/);
});

test("all product enquiry actions share one WhatsApp button implementation", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const products = html.slice(html.indexOf('<section class="range-section"'), html.indexOf('<section class="distribution-section"'));
  assert.equal((products.match(/data-order-product=/g) || []).length, 9);
  assert.equal((products.match(/class="product-order-button"/g) || []).length, 9);
  assert.doesNotMatch(products, /<a class="product-order-button"/);
  assert.match(css, /\.product-order-button\{[^}]*background:#128c7e/s);
  assert.match(css, /\.product-order-button\{[^}]*width:100%/s);
});

test("footer logo sits on a clean white background matching the logo artwork", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.footer-brand \.brand-logo\{[^}]*background:#fff/s);
  assert.doesNotMatch(css, /\.footer-brand \.brand-logo\{[^}]*mix-blend-mode:multiply/s);
});

test("the hero slideshow is separate from catalogue images and all product order buttons share one style", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('<section class="intro-section"'));
  assert.match(hero, /data-hero-product-slideshow/);
  assert.match(css, /\.hero-product-slideshow/);
  assert.match(css, /\.product-order-button\{[^}]*width:100%/s);
  assert.match(css, /\.product-order-button\{[^}]*height:48px/);
  assert.match(css, /\.product-order-button\{[^}]*background:#128c7e/s);
});

test("hero product slideshow has no card treatment and preserves source image proportions", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const heroRules = css.slice(css.lastIndexOf("/* Hero product images:"));
  assert.match(heroRules, /\.hero-art\{[^}]*width:100%[^}]*max-width:none[^}]*aspect-ratio:auto/s);
  assert.match(heroRules, /\.hero-product-slideshow\{[^}]*background:transparent[^}]*border:0[^}]*box-shadow:none/s);
  assert.match(heroRules, /\.hero-product-slideshow img\{[^}]*padding:0[^}]*object-fit:contain/s);
  assert.match(css, /\.hero-product-slideshow\{aspect-ratio:1\.5;height:auto\}/);
  assert.match(css, /\.hero-product-slideshow img:first-child\{position:absolute;inset:0;width:100%;height:100%;object-fit:contain\}/);
});

test("hero slideshow crossfades one active photograph without layout shifts", async () => {
  const { readFile } = await import("node:fs/promises");
  const js = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(js, /const active = slideIndex === heroProductIndex/);
  assert.doesNotMatch(js, /slide\.hidden = !active/);
  assert.match(js, /slide\.classList\.toggle\("is-active", active\)/);
  assert.match(js, /slide\.setAttribute\("aria-hidden", String\(!active\)\)/);
  const motionRules = css;
  assert.match(motionRules, /\.hero-product-slideshow img[\s\S]*?opacity:0 !important/);
  assert.match(motionRules, /\.hero-product-slideshow img\.is-active\{\s*opacity:1 !important/);
  assert.match(motionRules, /transition:opacity \.55s ease !important/);
  assert.match(css, /\.hero-product-slideshow\{aspect-ratio:1\.5;height:auto\}/);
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
  assert.match(about, /data-about-full-story/);
  assert.match(about, /DÉVELOPPEMENT INITIAL/);
  assert.match(about, /ENVISAGÉ/);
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
  assert.match(css, /\.sector-card\{[\s\S]*?background:#f3efe6/i);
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
  for (const page of [html, astro]) {
    const hero = page.slice(page.indexOf('<section class="hero"'), page.indexOf('<section class="intro-section"'));
    assert.match(hero, /data-en="Building Industries\. Creating Opportunities\. Transforming Africa\."/);
    assert.match(hero, /data-fr="Bâtir l’industrie\. Créer des opportunités\. Transformer l’Afrique\."/);
    assert.doesNotMatch(page, /OUR BUSINESS AREAS|NOS DOMAINES D’ACTIVITÉ/);
    assert.doesNotMatch(page, /DOSH PARTNERS|PARTENAIRES DOSH/);
    const distribution = page.slice(page.indexOf('<section class="distribution-section"'), page.indexOf('<section class="contact-section"'));
    assert.match(distribution, /data-en="Distributors"/);
    assert.match(distribution, /data-en="Retailers"/);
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


test("Discover RAVUNO uses the supplied square headquarters photograph behind the existing profile copy", async () => {
  const { readFile } = await import("node:fs/promises");
  const about = await readFile(new URL("../about.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const hero = about.slice(about.indexOf('<section class="profile-hero">'), about.indexOf("</section>", about.indexOf('<section class="profile-hero">')) + 10);
  assert.match(hero, /<h1[\s\S]*?Building industries|Bâtir des industries/);
  assert.match(hero, /RAVUNO GROUP est un groupe|RAVUNO GROUP is a privately owned/);
  assert.match(css, /\.ravuno-profile-page \.profile-hero\{[\s\S]*?background-image:[\s\S]*?url\(["']\/images\/ravuno-discover\.webp["']\)/);
  assert.match(css, /\.ravuno-profile-page \.profile-hero\{[\s\S]*?background-size:cover/);
  assert.match(css, /\.ravuno-profile-page \.profile-hero\{[\s\S]*?min-height:clamp/);
  assert.match(css, /\.ravuno-profile-page \.profile-hero::before/);
});
