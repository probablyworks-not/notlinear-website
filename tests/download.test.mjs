import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {addDownloads} from '../lib/download-page.mjs';
const source = await readFile('notlinear-v2-standalone.html', 'utf8');
const html = JSON.parse(source.match(/<script type="__bundler\/template">\s*([\s\S]*?)\s*<\/script>/)[1]);
const client = await readFile('scripts/download.js', 'utf8');
test('all CTAs become downloads and the email flow is removed', () => {
  const output = addDownloads(html, '');
  assert.equal((output.match(/data-mac-download=""/g) || []).length, 3);
  assert.doesNotMatch(output, /data-waitlist|id="wl-form"|\/api\/waitlist|Join the waitlist|github.com\/notlinear\/notlinear/);
  assert.match(output, /Open Anyway/);
  assert.match(output, /id="hero-demo"/);
  assert.match(output, /\/assets\/download.js/);
});
async function render(response) {
  const buttons = [{href: '#download'}, {href: 'https://github.com/probablyworks-not/not-linear/releases'}];
  const notices = [{textContent: ''}];
  const context = vm.createContext({document: {querySelectorAll: query => query === '[data-mac-download]' ? buttons : notices},
    fetch: async () => { if (response instanceof Error) throw response; return response; },
    AbortSignal: {timeout: () => undefined}});
  await vm.runInContext(client, context);
  return {buttons, notices};
}
test('published arm64 release updates every download link', async () => {
  const url = 'https://github.com/probablyworks-not/not-linear/releases/download/v0.2.0/Notlinear-0.2.0-arm64.dmg';
  const result = await render({status: 200, ok: true, json: async () => ({tag_name: 'v0.2.0', assets: [{name: 'Notlinear-0.2.0-arm64.dmg', browser_download_url: url, size: 23000000}]})});
  assert.ok(result.buttons.every(button => button.href === url));
  assert.match(result.notices[0].textContent, /v0.2.0/);
});
test('unpublished release keeps working fallbacks and honest status', async () => {
  const result = await render({status: 404});
  assert.equal(result.buttons[0].href, '#download');
  assert.match(result.notices[0].textContent, /being prepared/);
});
test('network failure and foreign download links keep fallbacks', async () => {
  for (const response of [new Error('offline'), {status:200, ok:true, json:async()=>({assets:[{name:'Notlinear-0.2.0-arm64.dmg',browser_download_url:'https://unrelated.example/app.dmg'}]})}]) {
    const result = await render(response);
    assert.equal(result.buttons[0].href, '#download');
    assert.match(result.notices[0].textContent, /GitHub Releases/);
  }
});
