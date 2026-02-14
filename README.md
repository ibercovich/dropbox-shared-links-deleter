# 🗑️ Dropbox Link Bulk Deleter

A Chrome extension that automatically deletes all shared "view links" on your Dropbox [Shared Links](https://www.dropbox.com/share/links) page — so you don't have to click through thousands of confirmation dialogs manually.

## The Problem

Dropbox has no "delete all shared links" option. The only way to remove them is to click **⋯ → Delete view link → Delete link** for every single row. If you have hundreds or thousands of shared links, this is painful.

This extension automates the entire process.

## Installation

1. **Download** this repo (Code → Download ZIP) or `git clone` it
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle in the top-right)
4. Click **Load unpacked** and select the `dropbox-link-deleter` folder
5. Pin the extension icon (red ✕) to your toolbar for easy access

## Usage

1. Go to **https://www.dropbox.com/share/links**
2. Wait for the page to fully load
3. Click the extension icon in your toolbar
4. A floating panel appears showing live progress
5. Sit back — the extension works through every link automatically
6. Click **Stop** anytime to pause

## How It Works

For each shared link, the extension:

1. Clicks the **⋯** (more actions) button
2. Clicks **Delete view link** in the dropdown
3. Clicks **Delete link** in the confirmation modal
4. Waits for the row to be removed
5. Scrolls down to lazy-load more rows as needed

## Customization

If the extension runs too fast or too slow for your connection, edit the delay values at the top of `content.js`:

```js
const DELAY_CLICK_MENU = 600;       // wait for dropdown menu (ms)
const DELAY_CLICK_DELETE = 600;     // wait for confirmation modal (ms)
const DELAY_AFTER_CONFIRM = 1200;   // wait for row removal (ms)
const DELAY_BETWEEN_ROWS = 400;     // pause between rows (ms)
```

## Privacy

This extension:
- Runs **only** on `dropbox.com`
- Does **not** collect, store, or transmit any data
- Contains **no** analytics, tracking, or external requests
- All code is in this repo — read it yourself

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Nothing happens when I click the icon | Make sure you're on a `dropbox.com` page |
| Rows are being skipped | Increase the delay values in `content.js` |
| Extension stopped mid-way | Click the toolbar icon again to restart |
| Selectors broken after Dropbox UI update | Open an issue — the CSS selectors may need updating |

## License

MIT — do whatever you want with it.
