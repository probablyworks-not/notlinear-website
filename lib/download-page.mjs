const repository = 'https://github.com/probablyworks-not/not-linear';

// The standalone export is an immutable design input. Patch its extracted HTML
// at build time so animation/font assets stay byte-for-byte unchanged.
export function addDownloads(html, styles) {
  const ctas = html.match(/href="#waitlist" data-waitlist=""/g) || [];
  if (ctas.length !== 3) throw new Error('Expected the three original waitlist CTAs');
  html = html.replace(/<div class="wl" id="wl"[\s\S]*?<\/script>/, '');
  if (html.includes('id="wl-form"')) throw new Error('Waitlist modal was not removed');
  html = html.replaceAll('href="#waitlist" data-waitlist=""', 'href="#download" data-mac-download=""')
    .replaceAll('Join the waitlist', 'Download for Mac')
    .replaceAll('https://github.com/notlinear/notlinear', repository);
  const section = `<section class="section close" id="download">
<div class="wrap">
<p class="eyebrow">Notlinear for Mac · Apple Silicon</p>
<h2>Your curiosity. Your workspace. Your Mac.</h2>
<p>Download the app, bring your API key, and keep your research and notes on your Mac.</p>
<div class="hero-actions"><a class="btn btn-primary" href="${repository}/releases" data-mac-download="">Download for Mac</a><a class="btn btn-ghost" href="${repository}/releases">Release notes &amp; checksums</a></div>
<p class="download-status" data-release-status role="status">Checking the latest Mac release…</p>
<p class="download-meta">Free, unnotarized beta · Apple Silicon · Internet required</p>
<details class="download-help"><summary>Installing and updating on macOS</summary>
<ol><li>Open the DMG and drag Notlinear into Applications.</li><li>Try opening the app. If macOS blocks it and you trust this download, go to <strong>System Settings → Privacy &amp; Security → Open Anyway</strong>, where available. Managed Macs may restrict this. <a href="https://support.apple.com/102445" target="_blank" rel="noopener">Apple’s instructions ↗</a></li><li>Enter your provider’s API key in Settings. Model usage is billed by your provider.</li></ol>
<p>The app is not notarized by Apple. Do not disable Gatekeeper globally.</p>
<p>Update notices offer a new DMG download. Finish your work, quit Notlinear, and replace the app in Applications. Installation is manual.</p>
<p>Chats and Notes are stored locally. Configured AI/research services receive relevant requests. Keys currently use local browser storage; full workspace backup and Keychain storage are not yet available.</p>
</details>
</div></section>`;
  if (!/<section class="section close" id="waitlist">[\s\S]*?<\/section>/.test(html)) throw new Error('Missing closing waitlist section');
  html = html.replace(/<section class="section close" id="waitlist">[\s\S]*?<\/section>/, section);
  html = html.replace('</head>', `<style id="download-layout">${styles}</style>\n</head>`);
  html = html.replace('</body>', '<script src="/assets/download.js"></script>\n</body>');
  if (/data-waitlist|id="wl-form"|\/api\/waitlist|Join the waitlist/.test(html)) throw new Error('Waitlist flow remains in output');
  return html;
}
