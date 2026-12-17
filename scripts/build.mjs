import {mkdir, readFile, writeFile, rm, cp} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {addDownloads} from '../lib/download-page.mjs';

const source = await readFile('notlinear-v2-standalone.html', 'utf8');
const readBundle = name => {
  const match = source.match(new RegExp(`<script type="__bundler/${name}">\\s*([\\s\\S]*?)\\s*</script>`));
  if (!match) throw new Error(`Missing ${name} bundle`);
  return JSON.parse(match[1]);
};
const manifest = readBundle('manifest');
let html = addDownloads(readBundle('template'), await readFile('download.css', 'utf8'));
const responsiveStyles = await readFile('responsive.css', 'utf8');
html = html.replace('</head>', `<style id="responsive-layout">${responsiveStyles}</style>\n</head>`);
const featureHTML = await readFile('canvas-features.html', 'utf8');
const featureCSS = await readFile('canvas-features.css', 'utf8');
const featureJS = await readFile('canvas-features.js', 'utf8');
// The template shipped its own hero (headline + a second, unanimated chat
// mockup). canvas-features.html is now the one first fold — headline on top,
// the Canvas demo centered below it — so it replaces the template's hero
// outright rather than sitting above it.
const originalHero = html.match(/<header class="hero" id="top">[\s\S]*?<\/header>/);
if (!originalHero) throw new Error('Missing original hero section');
html = html.replace(originalHero[0], featureHTML);
html = html.replace('</head>', `<style>${featureCSS}</style>\n</head>`);
html = html.replace('</body>', '<script src="/assets/canvas-gsap.js"></script><script src="/assets/canvas-features.js"></script>\n</body>');

// Polish layer: loaded last so it wins over the bundled template and the
// responsive overrides. See polish.css for the direction it implements.
const polishCSS = await readFile('polish.css', 'utf8');
const polishJS = await readFile('polish.js', 'utf8');
html = html.replace('</head>', `<style id="polish-layer">${polishCSS}</style>\n</head>`);
html = html.replace('</body>', '<script src="/assets/polish.js"></script>\n</body>');

if (!html.includes('<h1>Exploration isn’t linear.</h1>')) throw new Error('Missing hero heading');
if (!html.includes('<section class="section paths" id="paths">')) throw new Error('Missing paths section');

// The template shipped the footer hidden, so the page ended with no close.
const hiddenFooter = html.match(/<footer>[\s\S]*?<\/footer>/);
if (!hiddenFooter) throw new Error('Missing footer');
html = html.replace(hiddenFooter[0], await readFile('footer.html', 'utf8'));

if (/<iframe\b/i.test(html)) throw new Error('Nested pages require explicit extraction');
await rm('public', {recursive: true, force: true});
await mkdir('public/assets', {recursive: true});
await writeFile('public/assets/canvas-gsap.js', await readFile('vendor/gsap.min.js'));
await writeFile('public/assets/canvas-features.js', featureJS);
await writeFile('public/assets/download.js', await readFile('scripts/download.js'));
await writeFile('public/assets/polish.js', polishJS);
await writeFile('public/favicon.svg', await readFile('favicon.svg'));
html = html.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
const extensions = {'application/javascript':'js', 'font/woff2':'woff2', 'font/woff':'woff', 'font/ttf':'ttf'};
for (const [id, entry] of Object.entries(manifest)) {
  if (!/^[a-f0-9-]+$/.test(id) || !extensions[entry.mime]) throw new Error('Unsupported bundle asset');
  const filename = `${id}.${extensions[entry.mime]}`;
  let bytes = Buffer.from(entry.data, 'base64');
  if (entry.compressed) bytes = gunzipSync(bytes);
  // This bundled script drives the template's old hero mockup (removed), the
  // "Chat is linear" lane-comparison demo (restored, lives in the paths
  // section), and the context-tree demo further down. It is one top-level
  // script, so letting a dead part run against missing elements throws and
  // aborts everything after it. Scope each part to the elements it animates
  // so a missing root just skips that part instead of crashing the rest.
  if (extensions[entry.mime] === 'js' && bytes.includes("hero clip")) {
    let text = bytes.toString('utf8');
    // placeTb() is declared inside the hero-clip section but also called from
    // the lane section below (N.select). A function declared inside an `if`
    // block only binds once that block actually runs (Annex B semantics), so
    // guarding hero-clip alone left placeTb undefined whenever #hero-demo is
    // absent, throwing partway through the lane player and freezing its steps.
    // Hoist it above both guards so it exists regardless of which runs.
    const placeTbMatch = text.match(/function placeTb\([^)]*\)\{[^}]*\}/);
    if (!placeTbMatch) throw new Error('Could not find placeTb to hoist');
    text = placeTbMatch[0] + '\n' + text.replace(placeTbMatch[0], '');
    const guard = (startMarker, endMarker, text0) => {
      const start = text0.indexOf(startMarker);
      const end = text0.indexOf(endMarker, start);
      if (start === -1 || end === -1) throw new Error(`Could not scope dead script section at ${startMarker}`);
      return text0.slice(0, start) + '\nif ($(\'#hero-demo\')) {\n' + text0.slice(start, end) + '\n}\n' + text0.slice(end);
    };
    text = guard('/* ---------- hero clip ---------- */', '/* ---------- shared content ---------- */', text);
    const laneStart = '/* ---------- linear lane ---------- */';
    const laneEnd = '/* ---------- context tree (benefit) ---------- */';
    const ls = text.indexOf(laneStart), le = text.indexOf(laneEnd, ls);
    if (ls === -1 || le === -1) throw new Error('Could not scope dead lane/player script section');
    text = text.slice(0, ls) + '\nif ($(\'#lx-view\') && $(\'#nx-body\')) {\n' + text.slice(ls, le) + '\n}\n' + text.slice(le);
    bytes = Buffer.from(text, 'utf8');
  }
  await writeFile(`public/assets/${filename}`, bytes);
  html = html.split(id).join(`/assets/${filename}`);
}
html = html.replace(/\s+integrity="[^"]*"/gi, '').replace(/\s+crossorigin="[^"]*"/gi, '');
html = html.replace(/<script src="(\/assets\/[^\"]+)"/g, '<script defer src="$1"');
if (html.includes('__bundler') || html.includes('Unpacking...')) throw new Error('Loader remains in output');
html = html.replace('</head>', `<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>\n</head>`);
await writeFile('public/index.html', html);
console.log(`Built direct-render HTML (${Buffer.byteLength(html)} bytes) and ${Object.keys(manifest).length} static assets.`);
