# EZCookieBanner

EZCookieBanner is a lightweight, static-hosted cookie preference interface. It provides a landing page, an EZ Embed generator, a responsive iframe banner, per-website consent storage, and a validated customization configuration.

**Hosted site:** https://0xopx.github.io/EZCookieBanner/  
**Banner route:** https://0xopx.github.io/EZCookieBanner/cookiebanner/

## Features

- No backend, database, build step, or runtime dependency.
- GitHub Pages hosting with direct `/cookiebanner/` navigation.
- Generated iframe URL and HTML snippet.
- Necessary, Functional, Analytics, and Marketing categories.
- Accept All, Reject All, and independently selected preferences.
- Local persistence isolated by website identifier.
- Consent timestamp and configuration version.
- Secure, origin-targeted `postMessage` notifications.
- Validated URL customization for text, colors, radius, theme, layout, and position.
- Keyboard-operable controls, semantic landmarks, focus indicators, and responsive layouts.

## EZ Embed

1. Open the landing page and find **EZ Embed**.
2. Enter a website identifier such as `store.example`.
3. Copy the generated URL or iframe snippet.
4. Paste the iframe where the banner should appear.

Example:

```html
<iframe
  src="https://0xopx.github.io/EZCookieBanner/cookiebanner/?websitename=your-website"
  title="Cookie preferences"
  width="100%"
  height="400"
  loading="lazy"
  style="border:0"
></iframe>
```

The `websitename` value is a storage namespace, not proof of domain ownership. Use a distinct identifier for each website. Names are URL-encoded by the generator. Empty or invalid identifiers are rejected by the interface.

## Cookie categories

| Category | Default | Description |
| --- | --- | --- |
| Necessary | Always on | Essential functionality and consent storage. Cannot be disabled. |
| Functional | Off | Preferences and additional website features. |
| Analytics | Off | Traffic measurement and usage statistics. |
| Marketing | Off | Advertising and marketing-related tracking. |

Accept All enables all categories. Reject All enables only Necessary. Save Preferences stores the selected optional categories. Reopening Cookie settings loads the saved choices. Missing consent is never interpreted as acceptance.

## Consent storage

The banner stores a JSON consent record in local storage on the banner origin. The key is namespaced as `ezcookiebanner:consent:<encoded-website-id>`. The record contains:

- `websiteId`
- `decision` (`accepted`, `rejected`, or `custom`)
- `categories`
- `timestamp` (ISO 8601)
- `version` (consent schema version)

An iframe has its own browser storage context. This storage does **not** automatically control cookies, scripts, or storage on the embedding website. The parent website must enforce the selected categories itself. Browser privacy settings, storage restrictions, and clearing site data can prevent persistence.

## postMessage communication

After a decision is saved, the iframe sends a message to the embedding page. The target origin is derived from the iframe document referrer and is never set to a wildcard. The message shape is:

```js
{
  type: "ezcookiebanner:consent",
  version: 1,
  websiteId: "your-website",
  decision: "custom",
  categories: {
    necessary: true,
    functional: false,
    analytics: true,
    marketing: false
  },
  timestamp: "2026-12-11T10:00:00.000Z",
  consentVersion: 1
}
```

Example parent-page listener:

```js
const bannerFrame = document.querySelector("#cookie-consent-frame");

window.addEventListener("message", event => {
  if (event.origin !== "https://0xopx.github.io") return;
  if (event.source !== bannerFrame.contentWindow) return;
  if (event.data?.type !== "ezcookiebanner:consent") return;
  if (event.data.version !== 1) return;

  const categories = event.data.categories;
  if (categories.analytics) {
    loadAnalytics();
  }
});
```

Always validate both `event.origin` and `event.source`, and validate the message schema before acting. The parent page is responsible for preventing optional scripts and third-party embeds from loading before consent. Do not use a message as authorization for privileged actions.

To request the current saved choice after attaching a listener, the parent can send:

```js
bannerFrame.contentWindow.postMessage(
  { type: "ezcookiebanner:request-consent" },
  "https://0xopx.github.io"
);
```

## Configuration

The banner accepts an optional `config` query parameter containing URL-encoded JSON. The landing page's **Customize** section validates settings, previews them in the real banner, and generates a configuration URL.

Supported fields:

| Field | Type | Allowed values |
| --- | --- | --- |
| `title` | string | Up to 90 characters |
| `description` | string | Up to 360 characters |
| `acceptText`, `rejectText`, `customizeText`, `saveText`, `backText` | string | Up to 32 characters each |
| `privacyUrl` | URL | HTTP or HTTPS |
| `primaryColor`, `backgroundColor`, `textColor` | color | Six-digit hexadecimal |
| `radius` | number | 0–28 |
| `position` | string | `top` or `bottom` |
| `layout` | string | `card` or `bar` |
| `theme` | string | `light` or `dark` |

Example URL:

```text
https://0xopx.github.io/EZCookieBanner/cookiebanner/?websitename=shop&config=%7B%22theme%22%3A%22dark%22%2C%22primaryColor%22%3A%22%237665f7%22%7D
```

Unknown fields are ignored. Invalid values fall back to defaults. Configuration parameters are public and must never contain secrets, credentials, or personal data. The website identifier is not an authentication mechanism.

## GitHub Pages deployment

1. Push the project to the `main` branch of `0XOPx/EZCookieBanner`.
2. In GitHub, open **Settings → Pages**.
3. Set the build and deployment source to **Deploy from a branch**.
4. Select `main` and the `/(root)` folder, then save.
5. Wait for the Pages deployment to finish.

The root `index.html` serves `/`. The `cookiebanner/index.html` directory index serves `/cookiebanner/` directly without a client-side router or rewrite rule. The trailing slash is canonical and is included in generated URLs.

## Project structure

```text
.
├── index.html
├── cookiebanner/
│   └── index.html
├── assets/
│   ├── banner.js
│   ├── config.js
│   ├── consent.js
│   ├── landing.js
│   └── styles.css
└── README.md
```

## Limitations and security considerations

- This project is a consent UI and storage mechanism, not a legal compliance guarantee or legal advice.
- The banner cannot independently block scripts on the parent page. Integrators must gate their own optional scripts and embeds.
- Iframe storage belongs to the banner origin and may be restricted by browser privacy settings.
- `postMessage` is sent only to the referrer origin. If the browser does not provide a usable referrer, parent notification is skipped.
- The website identifier only namespaces storage and can be chosen by anyone.
- Consent records are local to the browser and are not synchronized across devices.
- The consent schema version is currently `1`. A future incompatible storage format should increment it.
- A configured Privacy Policy URL must be a public HTTP or HTTPS URL.
- Avoid putting personal data or secrets in query parameters because URLs can be logged or shared.

## License

No license has been declared yet. Add a license file before granting reuse rights.
