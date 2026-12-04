# ALRA Global AI Super-App — starter project

A static, GitHub Pages-compatible frontend starter with:
- Multi-agent prompt selection and custom prompt agents
- Optional Groq chat completion API
- Optional WebLLM/WebGPU local model loading
- AES-GCM encryption for locally saved custom-agent data (when enabled)
- Browser speech recognition and speech synthesis
- A scripted boardroom demo
- A page-open-only session heartbeat monitor
- Basic service-worker app-shell caching

## Important limitations

This is a frontend starter, not a production autonomous enterprise platform.

- The boardroom is a scripted UI demonstration; it does not connect real agents.
- The session monitor runs only while the page is open. It is not a 24/7 server worker.
- No GitHub repository connector, deployment pipeline, payment integration, ad network, or admin backend is included.
- The app does not execute financial, destructive, infrastructure, or account actions.
- Browser-side API keys can be extracted by the user or malicious scripts. For production, route AI requests through a backend and keep provider keys server-side.
- AES-GCM protects the saved custom-agent data at rest in this browser profile. It is not end-to-end encryption and does not protect against XSS, malware, browser extensions, or an unlocked device.
- Offline model loading requires WebGPU support and a substantial first model download. The model/runtime are not bundled in this repository; the browser needs internet access for the initial runtime/model fetch and caching.
- Service-worker offline caching is best-effort and requires HTTPS (GitHub Pages provides HTTPS) or localhost.

## Deploy to GitHub Pages

1. Create a GitHub repository, for example `alra-global-ai`.
2. Upload all files and folders while preserving this structure:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `manifest.json`
   - `sw.js`
   - `core/webllm-engine.js`
3. Open repository **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then save.
6. Wait for the deployment URL to appear in the Pages section.

## Run locally

Because ES modules and service workers require a local web server, do not open `index.html` directly as a `file://` URL.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Groq setup

Obtain an API key from the provider yourself. Enter it in the app and press **Use key**. The key is held in JavaScript memory for the current tab only and is not saved in localStorage. A public GitHub Pages app cannot keep a browser-entered key secret from the person using that browser.

## Before production

Add a backend with authentication, server-side secret management, rate limits, audit logs, abuse prevention, privacy policy, terms, backup/restore, monitoring, tests, and a security review. Do not describe simulated features as autonomous or 24/7 services.
