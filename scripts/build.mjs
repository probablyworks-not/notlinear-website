import {mkdir, readFile, writeFile, rm} from 'node:fs/promises';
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
if (/<iframe\b/i.test(html)) throw new Error('Nested pages require explicit extraction');
await rm('public', {recursive: true, force: true});
await mkdir('public/assets', {recursive: true});
await writeFile('public/assets/download.js', await readFile('scripts/download.js'));
await writeFile('public/favicon.svg', await readFile('favicon.svg'));
html = html.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
const extensions = {'application/javascript':'js', 'font/woff2':'woff2', 'font/woff':'woff', 'font/ttf':'ttf'};
for (const [id, entry] of Object.entries(manifest)) {
  if (!/^[a-f0-9-]+$/.test(id) || !extensions[entry.mime]) throw new Error('Unsupported bundle asset');
  const filename = `${id}.${extensions[entry.mime]}`;
  let bytes = Buffer.from(entry.data, 'base64');
  if (entry.compressed) bytes = gunzipSync(bytes);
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
