import content from "./content.json" with { type: "json" };
const translations = content.translations;
export const READ_MORE_THRESHOLD = 320;
export function getInitialScrollPolicy({ hash = "", navigationType = "navigate" } = {}) {
  const isHistoryTraversal = navigationType === "back_forward";
  return {
    scrollToTop: !hash && !isHistoryTraversal,
    scrollRestoration: isHistoryTraversal ? "auto" : "manual"
  };
}
export function shouldShowReadMore(text, threshold = READ_MORE_THRESHOLD) {
  return String(text ?? "").replace(/\s+/g, " ").trim().length > threshold;
}
export const WHATSAPP_NUMBER = content.contacts.whatsapp.replace(/\D/g, "");
export function buildWhatsAppUrl(message, number = WHATSAPP_NUMBER) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
export function buildProductEnquiryMessage(name, size, language = "fr") {
  const heading = translations[language].whatsappProductHeading;
  const ending = translations[language].whatsappProductEnding;
  return [heading, `- ${name} — ${size}`, ending].join("\n");
}
export function buildOrderMessage(items, language = "fr") {
  const chosen = items.filter(item => Number.isInteger(item.quantity) && item.quantity > 0);
  if (!chosen.length) return "";
  const heading = translations[language].whatsappOrderHeading;
  const lines = chosen.map(item => `- ${item.name}: ${item.quantity}`);
  const ending = translations[language].whatsappOrderEnding;
  return [heading, ...lines, ending].join("\n");
}
export function buildDistributorMessage(fields, language = "fr") {
  const dictionary = translations[language];
  const labels = dictionary.distributorFieldLabels;
  const role = fields.contactType === "distributor" ? dictionary.formDistributor : dictionary.formMerchant;
  const product = fields.product === "both" ? dictionary.productBoth : fields.product;
  const lines = [
    dictionary.whatsappDistributorHeading,
    `${labels[0]}: ${role}`,
    `${labels[1]}: ${product}`,
    `${labels[2]}: ${fields.name}`,
    `${labels[3]}: ${fields.town}`,
    `${labels[4]}: ${fields.phone}`
  ];
  if (String(fields.volume ?? "").trim()) lines.push(`${labels[5]}: ${fields.volume}`);
  return lines.join("\n");
}
if (typeof document !== "undefined") {
  const navigationType = performance.getEntriesByType?.("navigation")?.[0]?.type || "navigate";
  const initialScroll = getInitialScrollPolicy({ hash: window.location.hash, navigationType });
  if ("scrollRestoration" in history) history.scrollRestoration = initialScroll.scrollRestoration;
  if (initialScroll.scrollToTop) window.scrollTo(0, 0);
  let language = content.defaultLanguage;
  try {
    const savedLanguage = localStorage.getItem("ravuno-language");
    if (content.availableLanguages.includes(savedLanguage)) language = savedLanguage;
  } catch { /* use the French default */ }

  const applyContentAssets = () => {
    const productById = Object.fromEntries(content.products.map(product => [product.id, product]));
    const sectorById = Object.fromEntries(content.sectors.map(sector => [sector.id, sector]));
    const setPicture = (image, src) => {
      if (!image || !src) return;
      image.src = src;
      image.removeAttribute("srcset");
      image.closest("picture")?.querySelectorAll("source").forEach(source => source.remove());
    };
    const dosh = productById.dosh;
    const zuri = productById.zuri;
    const doshImage = document.querySelector("[data-product-image]");
    if (doshImage) setPicture(doshImage, dosh.image);
    const zuriImage = document.querySelector(".zuri-product-visual img");
    if (zuriImage) setPicture(zuriImage, zuri.image);
    document.querySelectorAll("[data-product-size]").forEach(button => {
      const size = dosh.sizes.find(item => item.labelKey === button.dataset.sizeKey)
        || zuri.sizes.find(item => item.labelKey === button.dataset.sizeKey);
      if (size?.image) button.dataset.imageSrc = size.image;
    });
    document.querySelectorAll("[data-promo-open]").forEach((button, index) => {
      const poster = content.posters[index];
      if (!poster) return;
      button.dataset.promoSrc = poster.image;
      const image = button.querySelector("img");
      if (image) setPicture(image, poster.image);
    });
    document.querySelectorAll(".all-sector-entry").forEach(section => {
      const sector = sectorById[section.id.replace(/^sector-/, "")];
      const image = section.querySelector(".sector-detail-image img");
      if (sector && image) setPicture(image, sector.image);
    });
    document.querySelectorAll(".sector-card[href*=\"#sector-\"]").forEach(card => {
      const id = card.getAttribute("href").split("#sector-")[1];
      const sector = sectorById[id];
      const image = card.querySelector("img");
      if (sector && image) setPicture(image, sector.image);
    });
    document.querySelectorAll('a[href^="tel:"]').forEach(link => link.href = "tel:" + content.contacts.phone);
    document.querySelectorAll('a[href^="mailto:"]').forEach(link => link.href = "mailto:" + content.contacts.email);
  };
  applyContentAssets();
  const syncReadMore = () => {
    const preview = document.querySelector("[data-about-preview]");
    const link = document.querySelector("[data-read-more]");
    if (!preview || !link) return;
    const isLong = shouldShowReadMore(preview.textContent);
    link.hidden = !isLong;
    preview.classList.toggle("is-long", isLong);
  };
  const translate = () => {
    document.documentElement.lang = language;
    const dictionary = translations[language];
    document.querySelectorAll("[data-i18n]").forEach(node => {
      const value = dictionary[node.dataset.i18n];
      if (value !== undefined) node.innerHTML = value;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(node => {
      const value = dictionary[node.dataset.i18nAria];
      if (value !== undefined) node.setAttribute("aria-label", value);
    });
    document.querySelectorAll("[data-i18n-content]").forEach(node => {
      const value = dictionary[node.dataset.i18nContent];
      if (value !== undefined) node.setAttribute("content", value);
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(node => {
      const value = dictionary[node.dataset.i18nAlt];
      if (value !== undefined) node.alt = value;
    });
    document.querySelectorAll("[data-size-key]").forEach(node => {
      const value = dictionary[node.dataset.sizeKey];
      if (value !== undefined) node.textContent = value;
    });
    syncReadMore();
    document.querySelectorAll("[data-product-card]").forEach(card => {
      const link = card.querySelector("[data-order-product]");
      const selected = [...card.querySelectorAll("[data-product-size]")].find(option => option.getAttribute("aria-pressed") === "true");
      if (link && selected) link.href = buildWhatsAppUrl(buildProductEnquiryMessage(card.dataset.productName, dictionary[selected.dataset.sizeKey], language));
    });
    const floatingLink = document.querySelector("[data-whatsapp-float]");
    if (floatingLink) floatingLink.href = buildWhatsAppUrl(dictionary.whatsappGreeting);
    document.querySelectorAll(".language-switch").forEach(button => {
      const label = button.querySelector("span");
      if (label) label.textContent = language === "fr" ? "EN" : "FR";
      button.setAttribute("aria-label", translations[language][language === "fr" ? "switchToEnglish" : "switchToFrench"]);
      button.setAttribute("translate", "no");
    });
    document.documentElement.classList.remove("language-pending");
  };
  const drawer = document.querySelector(".navigation-drawer");
  const drawerToggle = document.querySelector(".drawer-toggle");
  const siteHeader = document.querySelector(".site-header");
  const setDrawerOpen = open => {
    if (!drawer || !drawerToggle) return;
    const wasOpen = drawer.getAttribute("aria-hidden") === "false";
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    drawer.inert = !open;
    drawerToggle.setAttribute("aria-expanded", String(open));
    drawerToggle.setAttribute("aria-label", translations[language][open ? "closeMenu" : "openMenu"]);
    const menuIcon = drawerToggle.querySelector("svg");
    if (menuIcon) menuIcon.innerHTML = open
      ? '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
      : '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    if (open) {
      siteHeader?.classList.remove("is-hidden");
      drawer.querySelector("a")?.focus();
    } else if (wasOpen && drawer.contains(document.activeElement)) {
      drawerToggle.focus();
    }
  };
  drawerToggle?.addEventListener("click", () => setDrawerOpen(drawer?.getAttribute("aria-hidden") === "true"));
  drawer?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    setDrawerOpen(false);
    siteHeader?.classList.remove("is-hidden");
  }));
  document.addEventListener("click", event => {
    if (!drawer?.contains(event.target) && !drawerToggle?.contains(event.target)) setDrawerOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && drawer?.getAttribute("aria-hidden") === "false") {
      event.preventDefault();
      setDrawerOpen(false);
    }
  });
  document.querySelectorAll(".language-switch").forEach(button => button.addEventListener("click", () => {
    language = language === "fr" ? "en" : "fr";
    localStorage.setItem("ravuno-language", language);
    translate();
  }));
  document.querySelectorAll("[data-product-card]").forEach(card => {
    const sizeButtons = [...card.querySelectorAll("[data-product-size]")];
    sizeButtons.forEach(button => button.addEventListener("click", () => {
      sizeButtons.forEach(option => {
        const selected = option === button;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      const orderLink = card.querySelector("[data-order-product]");
      const productImage = card.querySelector("[data-product-image]");
      if (productImage && button.dataset.imageSrc && productImage.src !== new URL(button.dataset.imageSrc, window.location.href).href) {
        productImage.classList.add("product-image-changing");
        const revealProductImage = () => productImage.classList.remove("product-image-changing");
        productImage.addEventListener("load", revealProductImage, { once: true });
        productImage.addEventListener("error", revealProductImage, { once: true });
        requestAnimationFrame(() => { productImage.src = button.dataset.imageSrc; });
      }
      if (orderLink) orderLink.href = buildWhatsAppUrl(buildProductEnquiryMessage(card.dataset.productName, translations[language][button.dataset.sizeKey], language));
    }));
    card.querySelector("[data-order-product]")?.addEventListener("click", event => {
      const selectedSize = sizeButtons.find(option => option.getAttribute("aria-pressed") === "true") || sizeButtons[0];
      if (!selectedSize) event.preventDefault();
    });
  });
  const promoDialog = document.querySelector("[data-promo-dialog]");
  const promoDialogImage = promoDialog?.querySelector("[data-promo-image]");
  document.querySelectorAll("[data-promo-open]").forEach(button => button.addEventListener("click", () => {
    if (!promoDialog || !promoDialogImage) return;
    promoDialogImage.src = button.dataset.promoSrc;
    promoDialogImage.alt = translations[language][button.dataset.promoAltKey] || "";
    if (!promoDialog.open) promoDialog.showModal();
  }));
  promoDialog?.querySelector("[data-promo-close]")?.addEventListener("click", () => promoDialog.close());
  promoDialog?.addEventListener("click", event => {
    if (event.target === promoDialog) promoDialog.close();
  });
  const distributorForm = document.querySelector("#distributor-form");
  const floatingWhatsApp = document.querySelector(".whatsapp-float");
  if (floatingWhatsApp && "IntersectionObserver" in window) {
    const coveredZones = new Set();
    const floatingVisibilityObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) coveredZones.add(entry.target);
        else coveredZones.delete(entry.target);
      });
      floatingWhatsApp.classList.toggle("is-hidden", coveredZones.size > 0);
    }, { threshold: 0.01 });
    [distributorForm, ...document.querySelectorAll("[data-order-product], .site-footer")].filter(Boolean).forEach(zone => floatingVisibilityObserver.observe(zone));
  }
  document.querySelector("#distributor-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const errorMessage = form.querySelector(".form-error");
    if (!form.checkValidity()) {
      if (errorMessage) errorMessage.hidden = false;
      form.reportValidity();
      return;
    }
    if (errorMessage) errorMessage.hidden = true;
    const fields = Object.fromEntries(new FormData(form).entries());
    window.open(buildWhatsAppUrl(buildDistributorMessage(fields, language)), "_blank", "noopener,noreferrer");
  });
  const companyPeople = document.querySelector("[data-company-people]");
  const peopleGrid = document.querySelector("[data-company-people-grid]");
  if (companyPeople && peopleGrid?.querySelector("img[src]")) companyPeople.hidden = false;

  const gallery = document.querySelector(".gallery-section");
  const galleryTrack = document.querySelector("[data-gallery-track]");
  const gallerySlides = galleryTrack ? [...galleryTrack.querySelectorAll("[data-gallery-slide]")] : [];
  if (gallery && gallerySlides.length) {
    gallery.hidden = false;
    const previous = gallery.querySelector("[data-gallery-prev]");
    const next = gallery.querySelector("[data-gallery-next]");
    const status = gallery.querySelector("[data-gallery-status]");
    let activeIndex = 0;
    const showSlide = index => {
      activeIndex = (index + gallerySlides.length) % gallerySlides.length;
      gallerySlides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });
      const caption = gallerySlides[activeIndex].querySelector("img")?.alt || "";
      if (status) status.textContent = caption ? `${activeIndex + 1} / ${gallerySlides.length} — ${caption}` : `${activeIndex + 1} / ${gallerySlides.length}`;
    };
    gallerySlides.forEach((slide, index) => {
      slide.hidden = false;
      slide.classList.toggle("is-active", index === 0);
    });
    if (gallerySlides.length > 1) {
      if (previous) previous.hidden = false;
      if (next) next.hidden = false;
      previous?.addEventListener("click", () => showSlide(activeIndex - 1));
      next?.addEventListener("click", () => showSlide(activeIndex + 1));
      let touchStartX = 0;
      galleryTrack.addEventListener("touchstart", event => { touchStartX = event.changedTouches[0]?.clientX ?? 0; }, { passive: true });
      galleryTrack.addEventListener("touchend", event => {
        const endX = event.changedTouches[0]?.clientX ?? touchStartX;
        const delta = endX - touchStartX;
        if (Math.abs(delta) < 45) return;
        showSlide(activeIndex + (delta < 0 ? 1 : -1));
      }, { passive: true });
    }
    showSlide(0);
  }


  document.querySelectorAll(".year").forEach(node => { node.textContent = new Date().getFullYear(); });
  // Direction-aware masthead: collapse on downward scroll and reveal on upward scroll.
  if (siteHeader) {
    let lastScrollY = Math.max(0, window.scrollY);
    let scrollFrame = 0;
    const updateHeader = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollY;
      if (drawer?.classList.contains("is-open") || currentY < 72) {
        siteHeader.classList.remove("is-hidden");
      } else if (delta > 7 && currentY > 140) {
        siteHeader.classList.add("is-hidden");
      } else if (delta < -7) {
        siteHeader.classList.remove("is-hidden");
      }
      lastScrollY = currentY;
      scrollFrame = 0;
    };
    window.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(updateHeader);
    }, { passive: true });
    window.addEventListener("pageshow", () => {
      lastScrollY = Math.max(0, window.scrollY);
      siteHeader.classList.remove("is-hidden");
    });
  }
  translate();
}