# notlinear website

Animated landing page with Mac download buttons backed by GitHub Releases. The build extracts the standalone bundle into direct-render HTML and static assets, eliminating browser-side unpacking and the loading splash.

## Run locally

Use Node 22 or later and run `npm start`. Open http://localhost:3000. No waitlist credentials are needed for the landing page. Run `npm run check`, `npm test`, and `npm run build` before deploying.

## Deploy on Vercel

1. In Vercel, add a new project and import `probablyworks-not/notlinear-website`.
2. Use framework preset **Other**, root directory **.**, and the repository's build settings (`npm run build`, output `public`). The waitlist endpoint is a Node function at `/api/waitlist`.
3. Existing private variables can remain for the legacy waitlist endpoint; they are not required by the download page:
   - `WAITLIST_SECRET`: the same value as the Apps Script property. Do not prefix with NEXT_PUBLIC_.
   - `WAITLIST_URL`: the deployment URL in `.env.example` (also configured as the server default).
   - `SITE_ORIGIN`: `https://notlinear.lol`.
4. Deploy. Under project Settings → Domains, add `notlinear.lol` and `www.notlinear.lol`.
5. Apply the exact DNS records shown by Vercel in BigRock. Wait for Vercel to verify both domains and provision HTTPS. Use Vercel's displayed values rather than guessing DNS targets.
6. Verify the homepage has Download for Mac buttons and no signup form. Publish the reviewed Mac release separately to activate direct DMG downloads.

Both custom domain origins and this project's Vercel deployment/production URLs are allowed by the API. Localhost is allowed only outside production. The static build contains only the landing page; `.env` and server files are not copied into public output.

For other Node hosting, use `npm start` and set `NODE_ENV=production`. GitHub Pages cannot run the waitlist backend.

## Mac downloads

The build transforms the extracted design template with `lib/download-page.mjs` and `download.css`.
It removes all three waitlist CTAs, the signup modal and its submission script, adds installation/update
instructions, and fixes repository links. Existing bundled animation/font assets remain unchanged.
`scripts/download.js` checks the public latest release in `probablyworks-not/not-linear` and points every
Download for Mac button at its arm64 DMG. Before the first public release, the page explains that downloads
are being prepared and retains working section/Releases links; failures never introduce a dead asset URL.
The Mac beta is unnotarized and uses manual DMG updates. No email collection occurs in the built page.

## Legacy waitlist backend (inactive in the landing page)

See [Apps Script setup](waitlist/SETUP.md). The configured Google Sheet records Datetime (Asia/Kolkata) and Email, with duplicates prevented. Success replaces the signup form only after Google confirms the save.

Never upload `.env` or put the secret in browser JavaScript.
