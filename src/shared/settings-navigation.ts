/** Open Chrome's built-in shortcut manager. */
export async function openShortcutSettings(): Promise<void> {
  await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
}
