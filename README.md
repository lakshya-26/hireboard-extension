# HireBoard Autofill (Chrome Extension)

One-click prefill for job application forms, plus a hand-off path to HireBoard's
auto-capture system in the backend.

## Install (development)

1. Run the HireBoard backend (default `http://localhost:3000/api/v1`).
2. In Chrome, open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and pick the folder `hireboard-extension/`.

## Connect the extension to your account

1. Open HireBoard → **Automation → Settings**.
2. Click **Generate extension token**, copy it (it is shown only once).
3. Open the extension popup (toolbar button) and paste the token.
4. Save.

## How prefill works

- The content script scans every visible form on the page and tries to detect
  each input's normalized key (`fullName`, `email`, `linkedinUrl`, ...).
- Press **Fill with HireBoard** (floating bubble) or open the popup → **Fill this form**.
- Unknown fields can be mapped from the popup → **Map unknown fields**;
  mappings are saved per-domain so the next visit just works.
- All values come from `automation/prefill/profile` on the backend.

## Privacy

- The extension only stores: API base, your token, and a cache of your saved
  prefill values (encrypted at rest by the backend; the cache is plain).
- It never reads form values you typed manually unless you press Save.
- It never sends page content to anyone other than the configured HireBoard API.

## Files

- `manifest.json` — MV3 manifest.
- `src/content.js` — single self-contained content script (scan + fill + bubble).
- `src/background.js` — token storage, profile cache, message bridge.
- `src/api.js`, `src/config.js`, `src/fieldKeys.js` — shared modules used by popup/options.
- `popup/` — sign-in, fill, map UI.
- `options/` — full profile editor.
