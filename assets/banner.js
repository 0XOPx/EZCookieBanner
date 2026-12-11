import { readConfig } from "./config.js";
import { CATEGORIES, createConsent, normalizeWebsiteId, readConsent, saveConsent, postConsentToParent, getParentOrigin } from "./consent.js";

const root = document.querySelector("#banner-root");
const params = new URLSearchParams(window.location.search);
const websiteId = normalizeWebsiteId(params.get("websitename"));
const config = readConfig();
let saved = websiteId ? readConsent(websiteId) : null;
let draft = saved ? { ...saved.categories } : { necessary: true, functional: false, analytics: false, marketing: false };
let view = "banner";

function applyAppearance() {
  document.documentElement.dataset.theme = config.theme;
  document.documentElement.style.setProperty("--banner-primary", config.primaryColor);
  document.documentElement.style.setProperty("--banner-background", config.backgroundColor);
  document.documentElement.style.setProperty("--banner-text", config.textColor);
  document.documentElement.style.setProperty("--banner-radius", config.radius + "px");
  document.body.dataset.position = config.position;
  document.body.dataset.theme = config.theme;
  document.body.dataset.layout = config.layout;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className, action) {
  const node = element("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function persist(decision, categories) {
  const consent = createConsent(websiteId, decision, categories);
  saved = consent;
  draft = { ...consent.categories };
  const stored = saveConsent(consent);
  postConsentToParent(consent);
  renderStatus(stored ? "Your preferences have been saved." : "Storage is unavailable. Your choice was sent to the parent page for this session.");
}

function renderStatus(message) {
  const status = element("p", "banner-status", message);
  root.replaceChildren(status);
  window.setTimeout(() => {
    if (root.contains(status)) renderBanner();
  }, 1800);
}

function privacyLink() {
  const link = element("a", "privacy-link", "Privacy Policy");
  if (config.privacyUrl) {
    link.href = config.privacyUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else {
    link.href = "#privacy-policy";
    link.addEventListener("click", event => event.preventDefault());
    link.setAttribute("aria-label", "Privacy Policy URL has not been configured");
  }
  return link;
}

function renderBanner() {
  view = "banner";
  const card = element("section", "consent-card");
  card.setAttribute("aria-labelledby", "consent-title");
  const content = element("div", "consent-copy");
  content.append(element("h1", "consent-title", config.title));
  const description = element("p", "consent-description", config.description);
  content.append(description, privacyLink());
  const actions = element("div", "consent-actions");
  actions.append(
    button(config.acceptText, "consent-button primary-button", () => {
      persist("accepted", { necessary: true, functional: true, analytics: true, marketing: true });
      renderBanner();
    }),
    button(config.rejectText, "consent-button secondary-button", () => {
      persist("rejected", { necessary: true, functional: false, analytics: false, marketing: false });
      renderBanner();
    }),
    button(config.customizeText, "consent-button text-button", renderCustomize)
  );
  card.append(content, actions);
  root.replaceChildren(card);
  if (saved) {
    const reopen = button("Cookie settings", "reopen-button", renderCustomize);
    reopen.setAttribute("aria-label", "Reopen cookie preferences");
    root.append(reopen);
  }
}

function renderCustomize() {
  view = "customize";
  draft = saved ? { ...saved.categories } : { necessary: true, functional: false, analytics: false, marketing: false };
  const card = element("section", "consent-card customize-card");
  card.setAttribute("aria-labelledby", "customize-title");
  card.append(element("h1", "consent-title", "Customize your preferences"));
  card.append(element("p", "consent-description", "Choose which optional cookie categories you want to allow. Necessary cookies are always enabled."));
  const list = element("div", "category-list");
  for (const [key, category] of Object.entries(CATEGORIES)) {
    const row = element("div", "category-row");
    const copy = element("div", "category-copy");
    copy.append(element("strong", "", category.label), element("p", "", category.description));
    const control = element("div", "category-control");
    const state = element("span", "category-state", category.required ? "Required" : draft[key] ? "On" : "Off");
    const toggle = element("input", "category-toggle");
    toggle.type = "checkbox";
    toggle.checked = Boolean(draft[key]);
    toggle.disabled = category.required;
    toggle.id = "category-" + key;
    toggle.setAttribute("aria-label", category.label + (category.required ? ", always enabled" : ""));
    toggle.addEventListener("change", () => {
      draft[key] = category.required ? true : toggle.checked;
      state.textContent = category.required ? "Required" : draft[key] ? "On" : "Off";
    });
    control.append(state, toggle);
    row.append(copy, control);
    list.append(row);
  }
  const actions = element("div", "consent-actions customize-actions");
  actions.append(
    button("Back", "consent-button secondary-button", renderBanner),
    button("Save Preferences", "consent-button primary-button", () => {
      persist("custom", draft);
      renderBanner();
    })
  );
  card.append(list, actions);
  root.replaceChildren(card);
  const firstToggle = card.querySelector("input:not(:disabled)");
  if (firstToggle) firstToggle.focus();
}

if (!websiteId) {
  root.replaceChildren(element("section", "consent-card invalid-card",
    "A website name is required. Add a non-empty websitename query parameter to the banner URL."));
} else {
  applyAppearance();
  renderBanner();
}

window.addEventListener("message", event => {
  if (event.source !== window.parent || !getParentOrigin() || event.origin !== getParentOrigin()) return;
  if (event.data?.type !== "ezcookiebanner:request-consent") return;
  if (saved) postConsentToParent(saved);
});