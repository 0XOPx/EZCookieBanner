export const CATEGORIES = Object.freeze({
  necessary: { label: "Necessary", description: "Required for essential website functions such as security and remembering your consent choice.", required: true },
  functional: { label: "Functional", description: "Remember preferences and enable additional website features.", required: false },
  analytics: { label: "Analytics", description: "Help measure traffic and understand how visitors use the website.", required: false },
  marketing: { label: "Marketing", description: "Support advertising, campaign measurement, and marketing-related tracking.", required: false }
});

export const CONSENT_VERSION = 1;
const STORAGE_PREFIX = "ezcookiebanner:consent:";

export function normalizeWebsiteId(value) {
  if (typeof value !== "string") return "";
  const normalized = value.trim().normalize("NFKC");
  if (!normalized || normalized.length > 120 || /[\u0000-\u001f\u007f]/.test(normalized)) return "";
  return normalized;
}

export function createConsent(websiteId, decision, categories) {
  const enabled = {
    necessary: true,
    functional: Boolean(categories?.functional),
    analytics: Boolean(categories?.analytics),
    marketing: Boolean(categories?.marketing)
  };
  return {
    websiteId,
    decision,
    categories: enabled,
    timestamp: new Date().toISOString(),
    version: CONSENT_VERSION
  };
}

export function storageKey(websiteId) {
  return STORAGE_PREFIX + encodeURIComponent(websiteId);
}

export function readConsent(websiteId) {
  try {
    const raw = localStorage.getItem(storageKey(websiteId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || value.websiteId !== websiteId || value.version !== CONSENT_VERSION || !value.categories) return null;
    return createConsent(websiteId, value.decision, value.categories);
  } catch {
    return null;
  }
}

export function saveConsent(consent) {
  try {
    localStorage.setItem(storageKey(consent.websiteId), JSON.stringify(consent));
    return true;
  } catch {
    return false;
  }
}

export function getParentOrigin() {
  if (window.parent === window) return "";
  try {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (referrer && (referrer.protocol === "https:" || referrer.protocol === "http:")) return referrer.origin;
  } catch {
    return "";
  }
  return "";
}

export function postConsentToParent(consent) {
  const targetOrigin = getParentOrigin();
  if (!targetOrigin) return;
  window.parent.postMessage({
    type: "ezcookiebanner:consent",
    version: 1,
    websiteId: consent.websiteId,
    decision: consent.decision,
    categories: consent.categories,
    timestamp: consent.timestamp,
    consentVersion: consent.version
  }, targetOrigin);
}