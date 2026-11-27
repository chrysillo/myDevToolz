// Toolbar popup: shows the version and reloads the extension from disk.
const versionLabel = document.getElementById('version');
const reloadButton = document.getElementById('reload');
const hint = document.getElementById('option-hint');

versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;

reloadButton.addEventListener('click', () => {
  reloadButton.disabled = true;
  reloadButton.classList.add('spinning');
  hint.textContent = 'Reloading… reopen DevTools to apply';
  // The extension reloads before it can answer, so the rejected reply is expected.
  chrome.runtime.sendMessage({ type: 'reload-extension' }).catch(() => {});
});
