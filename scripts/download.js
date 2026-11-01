// Only public GitHub metadata is fetched; no email collection or local storage.
(async () => {
  const repo = 'probablyworks-not/not-linear';
  const releasePrefix = `https://github.com/${repo}/releases/download/`;
  const notices = document.querySelectorAll('[data-release-status]');
  const status = text => notices.forEach(node => { node.textContent = text; });
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {Accept: 'application/vnd.github+json'}, signal: AbortSignal.timeout(10000)
    });
    if (response.status === 404) {
      status('The first public Mac release is being prepared. Downloads will appear here when it is published.');
      return;
    }
    if (!response.ok) throw new Error('Release unavailable');
    const release = await response.json();
    const asset = release.assets?.find(item => /^Notlinear-\d+\.\d+\.\d+-arm64\.dmg$/.test(item.name));
    if (!asset || !asset.browser_download_url?.startsWith(releasePrefix)) throw new Error('Mac asset missing');
    document.querySelectorAll('[data-mac-download]').forEach(button => {
      button.href = asset.browser_download_url;
    });
    status(`${release.tag_name} · ${Math.ceil(asset.size / 1024 / 1024)} MB · Apple Silicon`);
  } catch (_) {
    status('Check GitHub Releases for the latest Mac download.');
  }
})();
