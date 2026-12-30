# Chrome Web Store listing — paste-ready copy

Paste these into the Chrome Web Store Developer Dashboard. The dashboard does
not always take the manifest `extName` as the visible title, so the title is
repeated here. Title max 45 characters; short description max 132.

## Title (45 chars max)

Full Page Screenshot & Recorder - One Frame

## Short description (132 chars max)

Full page screenshot in one click. Open source, 100% private, no account, no uploads.

## Detailed description

```
The full page screenshot you can actually audit.

Click the icon. Get the entire scrolling page. Annotate, export PNG or PDF, done.

One Frame is MIT-licensed, 100 percent private, and asks for no standing access to the sites you visit. No account, no watermark, no uploads, no telemetry. It works with Wi-Fi off. Read the source: https://github.com/sqhome-jin/one-frame

HOW IT WORKS
- Click the One Frame icon. The page scrolls and stitches itself into one image.
- Annotate with arrows, boxes, text, numbered steps, blur, and crop. All free.
- Export PNG, JPEG, WebP, or PDF, or copy to the clipboard.
- Right-click the page for visible-area or region capture, or to record the tab.

WHY THIS ONE
- One click. No mode menu in the way of a full page screenshot.
- Open source (MIT). You can read every line.
- No standing site access at install. Access is only the tab you just captured.
- No account, no cloud, no watermark. Captures never leave your machine.
- Sticky headers appear once. Nested scrollers and long pages are handled.
- Annotate, blur, crop, and PDF are free.

MORE (when you need it)
- Visible area and selected-region capture from the right-click menu or shortcuts.
- Framed backgrounds with a light or dark browser border, so a capture is ready to share.
- Tab recording with auto-zoom, trim, and MP4 or WebM export. Optional, local, no account.
- Keyboard: Ctrl or Cmd Shift S full page. Other shortcuts stay as they are today.

One Frame is free and open source.
Website: https://openscreenshot.app
Source: https://github.com/sqhome-jin/one-frame
Privacy: https://openscreenshot.app/privacy/
```

## Gallery slides

Upload the five billboards from `store/screenshots/`, in this order:

1. `slide-1.png` — THE WHOLE PAGE. ONE CLICK.
2. `slide-2.png` — SCROLLS. STITCHES. DONE.
3. `slide-3.png` — ANNOTATE. NO PAYWALL.
4. `slide-4.png` — WI-FI OFF. STILL WORKS.
5. `slide-5.png` — MIT. READ THE SOURCE.

## Category

Productivity → Screenshots (or Utilities → Screenshots, depending on the current dashboard taxonomy).

## Support and privacy links

- Support: https://openscreenshot.app/support/
- Privacy: https://openscreenshot.app/privacy/
- Source: https://github.com/sqhome-jin/one-frame
- Website: https://openscreenshot.app

## Permission justifications (paste into the dashboard)

| Permission                    | Why it is needed                                                                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeTab`                   | Read and capture only the tab you explicitly activate the extension on. No background reading of other tabs.                                             |
| `scripting`                   | Run the scroll-and-stitch and element-selection scripts in the active tab.                                                                               |
| `storage`, `unlimitedStorage` | Keep settings, capture history, and crash-safe editor drafts on your device.                                                                             |
| `downloads`                   | Save exported PNG, JPEG, WebP, PDF, or video files.                                                                                                      |
| `contextMenus`                | Add full-page, visible-area, region, element, and recording actions to the page right-click menu.                                                        |
| `clipboardWrite`              | Copy a screenshot straight to the clipboard when you choose Copy.                                                                                        |
| `offscreen`                   | Compose large exports and encode recordings without keeping an extension page open.                                                                      |
| `tabCapture` (optional)       | Requested only when you start a tab recording; not granted at install.                                                                                   |
| `<all_urls>` (optional host)  | Requested only if you opt into keeping a tab recording's cursor overlay active when you switch sites. The extension ships with empty `host_permissions`. |

## Assets to upload

- Icon: `public/icons/icon128.png` (128 × 128 PNG)
- 5 gallery billboards: `store/screenshots/slide-1.png` .. `slide-5.png` (1280 × 800, 24-bit PNG, no alpha)
- Small promo tile: `media/store/promo-tile.jpg` (440 × 280)
- Large promo tile: `media/store/marquee.jpg` (1400 × 560)
- Localized store screenshots: `media/store/cws-1.jpg` .. `cws-4.jpg` and `media/store/<locale>/cws-1.jpg` .. `cws-4.jpg` (1280 × 800 JPEG)
- Package: `one-frame-v1.0.0.zip` from `npm run package`

## Dashboard walkthrough

1. Create a new item in the Chrome Web Store Developer Dashboard using the extension ID `jdobfadlejgpnkmmfhldkkkdmmnakaic` (the ID is fixed by the manifest `key`; uploading a new package updates the existing listing).
2. Paste the title, short description, and detailed description above, plus the support and privacy URLs.
3. Upload the icon and the five gallery billboards in order; add the promo tiles under "Promotional images".
4. Fill in each permission justification from the table above. Choose "No" when asked whether the extension uses remote code or collects user data.
5. Upload `one-frame-v1.0.0.zip` and submit for review. Release automation in `.github/workflows/release.yml` publishes on `v*` tags; do not commit any store credentials to the repository.
