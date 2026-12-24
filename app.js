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
  const savedLanguage = (() => { try { return localStorage.getItem("ravuno-language") === "en" ? "en" : "fr"; } catch { return "fr"; } })();
  let language = savedLanguage;
  const translate = () => {
    document.documentElement.lang = language;
    document.querySelectorAll("[data-fr][data-en]").forEach(node => { node.textContent = node.dataset[language]; });
    document.querySelectorAll(".language-switch").forEach(button => {
      button.textContent = language === "fr" ? "EN" : "FR";
      button.setAttribute("aria-label", language === "fr" ? "Passer en anglais" : "Switch to French");
      button.setAttribute("title", language === "fr" ? "English" : "Français");
    });
    const menuButton = document.querySelector(".menu-toggle");
    if (menuButton) menuButton.setAttribute("aria-label", language === "fr" ? "Ouvrir le menu" : "Open menu");
    updateOrderSummary();
  };
  function updateOrderSummary() {
    const inputs = [...document.querySelectorAll("[data-product]")];
    const items = inputs.map(input => ({
      name: language === "en" ? (input.dataset.productEn || input.dataset.product) : (input.dataset.productFr || input.dataset.product),
      quantity: Number(input.value)
    }));
    const total = items.reduce((sum, item) => sum + (Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0), 0);
    const summary = document.querySelector("#order-summary");
    const send = document.querySelector("#send-order");
    if (!summary || !send) return;
    summary.textContent = total ? (language === "en" ? `${total} item(s) selected` : `${total} unité(s) sélectionnée(s)`) : (language === "en" ? "Choose a quantity to get started." : "Sélectionnez une quantité pour commencer.");
    send.disabled = total === 0;
  }
  document.querySelectorAll(".language-switch").forEach(button => button.addEventListener("click", () => {
    language = language === "fr" ? "en" : "fr";
    try { localStorage.setItem("ravuno-language", language); } catch {}
    translate();
  }));
  const menuButton = document.querySelector(".menu-toggle");
  menuButton?.addEventListener("click", () => {
    const nav = document.querySelector(".main-nav");
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.textContent = open ? "×" : "☰";
  });
  document.querySelectorAll(".main-nav a").forEach(link => link.addEventListener("click", () => {
    document.querySelector(".main-nav")?.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
    if (menuButton) menuButton.textContent = "☰";
  }));
  document.querySelectorAll(".year").forEach(node => { node.textContent = new Date().getFullYear(); });
  document.querySelectorAll("[data-product]").forEach(input => input.addEventListener("input", () => {
    const value = Math.max(0, Math.min(999, Math.floor(Number(input.value) || 0)));
    input.value = String(value);
    updateOrderSummary();
  }));
  document.querySelector("#send-order")?.addEventListener("click", () => {
    const items = [...document.querySelectorAll("[data-product]")].map(input => ({
      name: language === "en" ? (input.dataset.productEn || input.dataset.product) : (input.dataset.productFr || input.dataset.product),
      quantity: Number(input.value)
    }));
    const message = buildOrderMessage(items, language);
    if (message) window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  });
  document.querySelector("#distributor-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(form).entries());
    const message = buildDistributorMessage(fields, language);
    window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  });
  translate();
}
