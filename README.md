# Margin: a journal that reads back

A private journaling web app. Users write entries with a mood and energy rating, and Margin shows mood trends, improvement over time, recurring themes, thinking patterns and decision-making accuracy.

- **Device-first:** entries live in the user's browser (localStorage). No account, no server database.
- **Installable and offline:** it's a PWA, so users can add it to their home screen.
- **No build step:** plain HTML, CSS and ES modules. Deploys anywhere that serves static files.
- **Optional AI reflection:** a serverless endpoint (`api/insights.js`), off by default.

```
public/          the app (index.html, styles.css, js/, sw.js, manifest)
  js/analysis.js   pure analysis logic (tested)
  js/store.js      storage, backup export/import  <- extend this for cloud sync
  js/config.js     feature flags (aiEnabled)
api/insights.js  optional AI endpoint (Vercel)
supabase/        schema for future cloud sync (not used yet)
test/            node --test
```

## Run locally
```bash
npm test          # 6 tests, no dependencies needed
npm run dev       # serves /public at http://localhost:3000
```
Service workers need HTTPS or `localhost`, so test the install and offline behaviour on localhost or after deploying.

## Deploy

### Option A: Vercel (recommended; supports the optional AI add-on)
1. Push this folder to a GitHub repo.
2. On vercel.com choose **Add New → Project**, import the repo, and click **Deploy**. `vercel.json` already sets the output directory to `public`, and Vercel picks up `api/` automatically.
3. Add a custom domain under **Settings → Domains** if you want one.

### Option B: Netlify, GitHub Pages or Cloudflare Pages (static only)
Publish the `public/` folder. On Netlify, `netlify.toml` handles this. The AI add-on will not work here; leave `aiEnabled: false`.

## Enable AI insights (optional, costs money per use)
1. In Vercel: **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY`: your key from console.anthropic.com
   - `ACCESS_CODE`: a secret code. **Set this.** Without it, anyone who finds your site can spend your API credit.
   - `ANTHROPIC_MODEL` (optional): defaults to `claude-sonnet-5-5`.
2. In `public/js/config.js` set `aiEnabled: true`, commit, and redeploy.
3. Users see a "Reflect with AI" card on Insights. It asks consent, then sends only their 15 most recent entries. Nothing is stored server-side. Users enter the access code once per session.

Before opening AI to the public, add per-user rate limiting (for example Upstash Redis) and update your privacy policy, since entry text leaves the device.

## Privacy and safety checklist before launch
- Add a short privacy page: data stays on-device; AI sends entries only on explicit click.
- Tell users to export backups regularly. Clearing browser data deletes the journal.
- The app is a reflection tool, not therapy or medical advice (a notice is in the footer). The AI prompt tells the model never to diagnose and to respond with care to signs of crisis.
- Keep Google Fonts, or self-host the two fonts if you need zero third-party requests.

## Roadmap
1. **Cloud sync (optional):** use Supabase Auth plus `supabase/schema.sql`. Encrypt `body` in the browser (Web Crypto, key derived from a passphrase) so the server only stores ciphertext. Add `sync.js` beside `store.js` and keep local-first behaviour.
2. **Reminders:** daily nudge via the Notifications API.
3. **Richer analysis:** weekly summaries, goal tracking, correlation between themes and mood.
4. **Accessibility pass:** screen-reader labels on the chart, larger tap targets.
