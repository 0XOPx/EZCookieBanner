import { DEFAULT_CONFIG, validateConfig, buildBannerUrl } from "./config.js";

const $ = selector => document.querySelector(selector);
const websiteInput = $("#website-name");
const embedUrl = $("#embed-url");
const embedCode = $("#embed-code");
const embedPreview = $("#embed-preview");
const validation = $("#embed-validation");
const toast = $("#toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
}

function validWebsiteName(value) {
  return value.trim().length > 0 && value.trim().length <= 120 && !/[\u0000-\u001f\u007f]/.test(value.trim());
}

function currentConfig() {
  const data = Object.fromEntries(new FormData($("#customize-form")).entries());
  return validateConfig({
    ...data,
    radius: Number(data.radius)
  });
}

function updateEmbed() {
  const name = websiteInput.value.trim();
  if (!name || !validWebsiteName(name)) {
    validation.textContent = name ? "Use 1–120 characters and avoid control characters." : "Enter a website name to generate an embed.";
    validation.classList.add("error");
    embedUrl.value = "";
    embedCode.textContent = "Enter a valid website name to generate the iframe HTML.";
    embedPreview.removeAttribute("src");
    return;
  }
  validation.textContent = "Website identifier is valid.";
  validation.classList.remove("error");
  const url = buildBannerUrl(name, null);
  embedUrl.value = url;
  embedCode.textContent = `<iframe
  src="${url}"
  title="Cookie preferences"
  width="100%"
  height="400"
  loading="lazy"
  style="border:0"
></iframe>`;
  embedPreview.src = url;
}

function updateCustomPreview() {
  const name = validWebsiteName(websiteInput.value) ? websiteInput.value.trim() : "ezcookiebanner-custom-preview";
  const url = buildBannerUrl(name, currentConfig());
  $("#custom-preview").src = url;
  return url;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard.");
  } catch {
    showToast("Clipboard access was blocked by the browser.");
  }
}

document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.copy);
    if (target) copyText(target.value || target.textContent);
  });
});

websiteInput.addEventListener("input", () => {
  updateEmbed();
  updateCustomPreview();
});

$("#customize-form").addEventListener("input", event => {
  const output = document.querySelector('[data-output="radius"]');
  if (event.target.name === "radius") output.value = event.target.value + "px";
  updateCustomPreview();
});

$("#customize-form").addEventListener("submit", event => {
  event.preventDefault();
  const url = updateCustomPreview();
  $("#customize-status").textContent = "Preview updated. Copy the configuration URL to use these settings in your integration.";
  $("#copy-config-url").dataset.url = url;
});

$("#reset-customize").addEventListener("click", () => {
  const form = $("#customize-form");
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    const field = form.elements.namedItem(key);
    if (field) field.value = value;
  }
  form.elements.radius.value = DEFAULT_CONFIG.radius;
  document.querySelector('[data-output="radius"]').value = DEFAULT_CONFIG.radius + "px";
  updateCustomPreview();
  $("#customize-status").textContent = "Default settings restored.";
});

$("#copy-config-url").addEventListener("click", () => {
  const url = updateCustomPreview();
  copyText(url);
});

$("#year").textContent = new Date().getFullYear();

const menuToggle = $(".menu-toggle");
menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!open));
  $("#site-nav").classList.toggle("nav-open", !open);
});

$("#site-nav").querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  menuToggle.setAttribute("aria-expanded", "false");
  $("#site-nav").classList.remove("nav-open");
}));

updateEmbed();
updateCustomPreview();