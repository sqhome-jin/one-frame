import { toDownloadPath } from './utils';

/** Fallback revoke delay when `chrome.downloads.onChanged` never reports a terminal state. */
export const BLOB_URL_REVOKE_FALLBACK_MS = 10000;

/** Download a generated data URL through the Chrome downloads API. */
export async function downloadDataUrl(dataUrl: string, name: string): Promise<void> {
  await chrome.downloads.download({
    url: dataUrl,
    filename: toDownloadPath(name),
    saveAs: false,
  });
}

/**
 * Download a generated Blob through a blob: URL. Chrome serialises extension
 * download URLs over IPC with a ~2 MiB cap, so large data: URLs (a 100% PNG of a
 * tall capture, for example) fail to download; a blob: URL carries the bytes out
 * of band. PDF and recorder exports already use this shape.
 *
 * The URL is revoked once Chrome reports a terminal download state, or after
 * BLOB_URL_REVOKE_FALLBACK_MS if onChanged never fires. If download() itself
 * rejects, the URL is released immediately.
 */
export async function downloadBlob(blob: Blob, name: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  let id: number;
  try {
    id = await chrome.downloads.download({
      url,
      filename: toDownloadPath(name),
      saveAs: false,
    });
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
  let settled = false;
  let onChanged: (delta: chrome.downloads.DownloadDelta) => void = () => {};
  const timer = setTimeout(() => revoke(), BLOB_URL_REVOKE_FALLBACK_MS);
  function revoke() {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    chrome.downloads.onChanged?.removeListener(onChanged);
    URL.revokeObjectURL(url);
  }
  onChanged = (delta) => {
    if (delta.id !== id) return;
    const state = delta.state?.current;
    if (state === 'complete' || state === 'interrupted') revoke();
  };
  chrome.downloads.onChanged?.addListener(onChanged);
}
