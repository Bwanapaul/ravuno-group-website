export const READ_MORE_THRESHOLD = 320;
export function shouldShowReadMore(text, threshold = READ_MORE_THRESHOLD) {
  return String(text ?? "").replace(/\s+/g, " ").trim().length > threshold;
}
export const WHATSAPP_NUMBER = "25764220115";
export function buildWhatsAppUrl(message, number = WHATSAPP_NUMBER) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
export function buildProductEnquiryMessage(name, language = "fr") {
  const heading = language === "en" ? "Hello RAVUNO GROUP, I would like to enquire about:" : "Bonjour RAVUNO GROUP, je souhaite avoir des informations sur :";
  const ending = language === "en" ? "Please share availability and details. Thank you." : "Merci de me communiquer la disponibilité et les détails. Merci.";
  return [heading, `- ${name}`, ending].join("\n");
}
export function buildOrderMessage(items, language = "fr") {
  const chosen = items.filter(item => Number.isInteger(item.quantity) && item.quantity > 0);
  if (!chosen.length) return "";
  const heading = language === "en" ? "Hello RAVUNO GROUP, I would like to enquire about:" : "Bonjour RAVUNO GROUP, je souhaite me renseigner sur :";
  const lines = chosen.map(item => `- ${item.name}: ${item.quantity}`);
  const ending = language === "en" ? "Please share availability and details. Thank you." : "Merci de me communiquer la disponibilité et les détails. Merci.";
  return [heading, ...lines, ending].join("\n");
}
export function buildDistributorMessage(fields, language = "fr") {
  const heading = language === "en" ? "DOSH distribution enquiry" : "Demande de distribution DOSH";
  const labels = language === "en" ? ["Name", "Town", "Phone", "Cartons per week"] : ["Nom", "Ville / localité", "Téléphone", "Cartons par semaine"];
  return [heading, `${labels[0]}: ${fields.name}`, `${labels[1]}: ${fields.town}`, `${labels[2]}: ${fields.phone}`, `${labels[3]}: ${fields.volume}`].join("\n");
}
if (typeof document !== "undefined") {
  let language = "fr";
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
    document.querySelectorAll("[data-fr][data-en]").forEach(node => {
      node.innerHTML = node.dataset[language];
    });
    syncReadMore();
    document.querySelectorAll(".language-switch").forEach(button => {
      const label = button.querySelector("span");
      if (label) label.textContent = language === "fr" ? "EN" : "FR";
      button.setAttribute("aria-label", language === "fr" ? "Passer en anglais" : "Switch to French");
    });
  };
  const drawer = document.querySelector(".navigation-drawer");
  const drawerToggle = document.querySelector(".drawer-toggle");
  const setDrawerOpen = open => {
    if (!drawer || !drawerToggle) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    drawerToggle.setAttribute("aria-expanded", String(open));
    drawerToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  };
  drawerToggle?.addEventListener("click", () => setDrawerOpen(drawer?.getAttribute("aria-hidden") === "true"));
  drawer?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setDrawerOpen(false)));
  document.addEventListener("click", event => {
    if (!drawer?.contains(event.target) && !drawerToggle?.contains(event.target)) setDrawerOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setDrawerOpen(false);
  });
  document.querySelectorAll(".language-switch").forEach(button => button.addEventListener("click", () => {
    language = language === "fr" ? "en" : "fr";
    translate();
  }));
  const heroProductSlides = [...document.querySelectorAll("[data-hero-product-slide]")];
  if (heroProductSlides.length) {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let heroProductIndex = 0;
    const showHeroProductSlide = index => {
      heroProductIndex = (index + heroProductSlides.length) % heroProductSlides.length;
      heroProductSlides.forEach((slide, slideIndex) => {
        const active = slideIndex === heroProductIndex;
        slide.hidden = !active;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });
    };
    showHeroProductSlide(0);
    if (!reducedMotion && heroProductSlides.length > 1) {
      window.setInterval(() => showHeroProductSlide(heroProductIndex + 1), 3600);
    }
  }
  document.querySelectorAll("[data-order-product]").forEach(button => button.addEventListener("click", () => {
    const name = language === "en" ? (button.dataset.productEn || button.dataset.orderProduct) : (button.dataset.productFr || button.dataset.orderProduct);
    window.open(buildWhatsAppUrl(buildProductEnquiryMessage(name, language)), "_blank", "noopener,noreferrer");
  }));
  document.querySelector("#distributor-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(form).entries());
    window.open(buildWhatsAppUrl(buildDistributorMessage(fields, language)), "_blank", "noopener,noreferrer");
  });
  const companyPeople = document.querySelector("[data-company-people]");
  const peopleGrid = document.querySelector("[data-company-people-grid]");
  if (companyPeople && peopleGrid?.querySelector("img[src]")) companyPeople.hidden = false;

  const gallery = document.querySelector(".gallery-section");
  const galleryTrack = document.querySelector("[data-gallery-track]");
  const gallerySlides = galleryTrack ? [...galleryTrack.querySelectorAll("[data-gallery-slide]")] : [];
  const galleryNav = document.querySelector("[data-gallery-nav]");
  if (gallery && gallerySlides.length) {
    gallery.hidden = false;
    if (galleryNav) galleryNav.hidden = false;
    const previous = gallery.querySelector("[data-gallery-prev]");
    const next = gallery.querySelector("[data-gallery-next]");
    const status = gallery.querySelector("[data-gallery-status]");
    let activeIndex = 0;
    let timer = null;
    let paused = false;
    let manuallyPaused = false;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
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
    const stopTimer = () => { if (timer) window.clearInterval(timer); timer = null; };
    const startTimer = () => {
      stopTimer();
      if (gallerySlides.length < 2 || reducedMotion || paused || manuallyPaused || document.hidden) return;
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5500);
    };
    gallerySlides.forEach((slide, index) => {
      slide.hidden = false;
      slide.classList.toggle("is-active", index === 0);
    });
    if (gallerySlides.length > 1) {
      if (previous) previous.hidden = false;
      if (next) next.hidden = false;
      previous?.addEventListener("click", () => { manuallyPaused = true; showSlide(activeIndex - 1); stopTimer(); });
      next?.addEventListener("click", () => { manuallyPaused = true; showSlide(activeIndex + 1); stopTimer(); });
      gallery.addEventListener("mouseenter", () => { paused = true; stopTimer(); });
      gallery.addEventListener("mouseleave", () => { paused = false; startTimer(); });
      gallery.addEventListener("focusin", () => { paused = true; stopTimer(); });
      gallery.addEventListener("focusout", event => {
        if (!gallery.contains(event.relatedTarget)) { paused = false; startTimer(); }
      });
      document.addEventListener("visibilitychange", startTimer);
      let touchStartX = 0;
      galleryTrack.addEventListener("touchstart", event => { touchStartX = event.changedTouches[0]?.clientX ?? 0; }, { passive: true });
      galleryTrack.addEventListener("touchend", event => {
        const endX = event.changedTouches[0]?.clientX ?? touchStartX;
        const delta = endX - touchStartX;
        if (Math.abs(delta) < 45) return;
        manuallyPaused = true;
        showSlide(activeIndex + (delta < 0 ? 1 : -1));
        stopTimer();
      }, { passive: true });
      startTimer();
    }
    showSlide(0);
  }


  const sectorCarousel = document.querySelector("[data-sector-carousel]");
  const sectorTrack = sectorCarousel?.querySelector("[data-sector-track]");
  if (sectorCarousel && sectorTrack) {
    const cards = [...sectorTrack.querySelectorAll(".sector-card")];
    const previous = sectorCarousel.querySelector("[data-sector-prev]");
    const next = sectorCarousel.querySelector("[data-sector-next]");
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const canAutoScroll = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
    let autoTimer = null;
    let userInteracted = false;
    const updateSectorControls = () => {
      const maxScroll = Math.max(0, sectorTrack.scrollWidth - sectorTrack.clientWidth);
      if (previous) previous.disabled = sectorTrack.scrollLeft <= 4;
      if (next) next.disabled = sectorTrack.scrollLeft >= maxScroll - 4;
    };
    const moveSectorTrack = direction => {
      const firstCard = cards[0];
      const gap = parseFloat(getComputedStyle(sectorTrack).columnGap || getComputedStyle(sectorTrack).gap) || 18;
      const distance = firstCard ? firstCard.getBoundingClientRect().width + gap : sectorTrack.clientWidth * .8;
      sectorTrack.scrollBy({ left: direction * distance, behavior: reducedMotion ? "auto" : "smooth" });
    };
    previous?.addEventListener("click", () => { userInteracted = true; stopSectorAutoScroll(); moveSectorTrack(-1); });
    next?.addEventListener("click", () => { userInteracted = true; stopSectorAutoScroll(); moveSectorTrack(1); });
    sectorTrack.addEventListener("scroll", updateSectorControls, { passive: true });
    sectorTrack.addEventListener("pointerdown", () => { userInteracted = true; stopSectorAutoScroll(); }, { passive: true });
    sectorTrack.addEventListener("focusin", () => { userInteracted = true; stopSectorAutoScroll(); });
    function stopSectorAutoScroll() { if (autoTimer) window.clearInterval(autoTimer); autoTimer = null; }
    if (canAutoScroll && !reducedMotion && cards.length > 1) {
      sectorCarousel.addEventListener("mouseenter", stopSectorAutoScroll);
      sectorCarousel.addEventListener("mouseleave", () => { if (!userInteracted) startSectorAutoScroll(); });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopSectorAutoScroll();
        else if (!userInteracted) startSectorAutoScroll();
      });
      function startSectorAutoScroll() {
        stopSectorAutoScroll();
        if (document.hidden || userInteracted) return;
        autoTimer = window.setInterval(() => {
          const end = sectorTrack.scrollWidth - sectorTrack.clientWidth;
          if (sectorTrack.scrollLeft >= end - 8) sectorTrack.scrollTo({ left: 0, behavior: "smooth" });
          else moveSectorTrack(1);
        }, 4800);
      }
      startSectorAutoScroll();
    }
    updateSectorControls();
  }
  const revealTargets = [...document.querySelectorAll("[data-reveal]")];
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  if (revealTargets.length && !reduceMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealTargets.forEach(target => revealObserver.observe(target));
    document.body.classList.add("motion-ready");
  }

  document.querySelectorAll(".year").forEach(node => { node.textContent = new Date().getFullYear(); });
  const siteHeader = document.querySelector(".site-header");
  let lastScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    const currentScrollY = Math.max(0, window.scrollY);
    if (Math.abs(currentScrollY - lastScrollY) < 8) return;
    const scrollingDown = currentScrollY > lastScrollY;
    siteHeader?.classList.toggle("is-hidden", scrollingDown && currentScrollY > 90);
    lastScrollY = currentScrollY;
  }, { passive: true });
  translate();
}