export const DEFAULT_CONFIG = Object.freeze({
  title: "We value your privacy",
  description: "We use cookies to keep this website working, understand how it is used, and improve your experience. You can choose which optional cookies to allow.",
  acceptText: "Accept All",
  rejectText: "Reject All",
  customizeText: "Customize",
  saveText: "Save Preferences",
  backText: "Back",
  privacyUrl: "",
  primaryColor: "#7665f7",
  backgroundColor: "#ffffff",
  textColor: "#202437",
  radius: 16,
  position: "bottom",
  layout: "card",
  theme: "light"
});

const HEX = /^#[0-9a-fA-F]{6}$/;
const TEXT_LIMITS = { title: 90, description: 360, acceptText: 32, rejectText: 32, customizeText: 32, saveText: 32, backText: 32 };

function safeText(value, fallback, limit) {
  if (typeof value !== "string") return fallback;
  const clean = value.trim().slice(0, limit);
  return clean || fallback;
}

function safeColor(value, fallback) {
  return typeof value === "string" && HEX.test(value) ? value : fallback;
}

function safePrivacyUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function validateConfig(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const result = {};
  for (const [key, limit] of Object.entries(TEXT_LIMITS)) result[key] = safeText(source[key], DEFAULT_CONFIG[key], limit);
  result.privacyUrl = safePrivacyUrl(source.privacyUrl);
  result.primaryColor = safeColor(source.primaryColor, DEFAULT_CONFIG.primaryColor);
  result.backgroundColor = safeColor(source.backgroundColor, DEFAULT_CONFIG.backgroundColor);
  result.textColor = safeColor(source.textColor, DEFAULT_CONFIG.textColor);
  result.radius = Number.isFinite(Number(source.radius)) ? Math.min(28, Math.max(0, Number(source.radius))) : DEFAULT_CONFIG.radius;
  result.position = ["top", "bottom"].includes(source.position) ? source.position : DEFAULT_CONFIG.position;
  result.layout = ["card", "bar"].includes(source.layout) ? source.layout : DEFAULT_CONFIG.layout;
  result.theme = ["light", "dark"].includes(source.theme) ? source.theme : DEFAULT_CONFIG.theme;
  return result;
}

export function readConfig(search = window.location.search) {
  const params = new URLSearchParams(search);
  const raw = params.get("config");
  if (!raw) return validateConfig({});
  try {
    const parsed = JSON.parse(raw);
    return validateConfig(parsed);
  } catch {
    return validateConfig({});
  }
}

export function buildBannerUrl(websiteName, config, base = "https://0xopx.github.io/EZCookieBanner/cookiebanner/") {
  const url = new URL(base);
  url.searchParams.set("websitename", websiteName);
  if (config) url.searchParams.set("config", JSON.stringify(validateConfig(config)));
  return url.href;
}