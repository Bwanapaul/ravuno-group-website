export const WHATSAPP_NUMBER = "25764220115";
export function buildWhatsAppUrl(message, number = WHATSAPP_NUMBER) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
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
  const translate = () => {
    document.documentElement.lang = language;
    document.querySelectorAll("[data-fr][data-en]").forEach(node => {
      node.innerHTML = node.dataset[language];
    });
    document.querySelectorAll(".language-switch").forEach(button => {
      button.textContent = language === "fr" ? "EN" : "FR";
      button.setAttribute("aria-label", language === "fr" ? "Passer en anglais" : "Switch to French");
    });
    updateOrderSummary();
  };
  function getOrderItems() {
    return [...document.querySelectorAll("[data-product]")].map(input => ({
      name: language === "en" ? (input.dataset.productEn || input.dataset.product) : (input.dataset.productFr || input.dataset.product),
      quantity: Number(input.value)
    }));
  }
  function updateOrderSummary() {
    const summary = document.querySelector("#order-summary");
    const send = document.querySelector("#send-order");
    if (!summary || !send) return;
    const total = getOrderItems().reduce((sum, item) => sum + (Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0), 0);
    summary.textContent = total ? (language === "en" ? `${total} unit(s) selected.` : `${total} unité(s) sélectionnée(s).`) : (language === "en" ? "Select the quantities you need." : "Sélectionnez les quantités souhaitées.");
    send.disabled = total === 0;
  }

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
  document.querySelectorAll("[data-product]").forEach(input => input.addEventListener("input", () => {
    input.value = String(Math.max(0, Math.min(999, Math.floor(Number(input.value) || 0))));
    updateOrderSummary();
  }));
  document.querySelector("#send-order")?.addEventListener("click", () => {
    const message = buildOrderMessage(getOrderItems(), language);
    if (message) window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  });
  document.querySelector("#distributor-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(form).entries());
    window.open(buildWhatsAppUrl(buildDistributorMessage(fields, language)), "_blank", "noopener,noreferrer");
  });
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