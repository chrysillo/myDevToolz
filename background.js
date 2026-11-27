// The popup's reload button. Reloading picks up new code from disk; DevTools
// has to be closed and reopened to show the reloaded panel.
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'reload-extension') chrome.runtime.reload();
});
