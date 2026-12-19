<img src="icons/128.png" width="96" alt="">

# Stash - Private Bookmarks for Skool

Save Skool posts. Only on your computer.

A small Chrome extension that bookmarks posts, lessons, courses and communities on [skool.com](https://www.skool.com). No account, no tracking, no server.

## Features

- A **Stash** button on every post in the feed, and one for the post, lesson, course or community you have open
- Add a note or `#tags` as you save, or undo
- Filter by one or more tags, and rename or delete a tag everywhere at once
- Pin favorites, search, filter by type, and rename
- Bookmarks grouped by community
- Export to a file and import it again
- Seven color themes, each in light and dark, with an icon to match

## Install

1. Download this repository (**Code > Download ZIP**) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Refresh any open Skool tabs.

Open your Stash from the toolbar icon or with `Alt+Shift+B` (`Option+Shift+B` on Mac).

## Privacy

- Bookmarks are kept in `chrome.storage.local`, which Chrome does not sync.
- The extension makes no network requests.
- The note box shown on skool.com is a separate extension frame, so the page can't read what you type.
- Skool's page can tell which posts on screen are stashed, because the buttons are part of the page. It can't read your list or notes.
- It asks for the `storage` permission and runs only on skool.com.
- Bookmarks and exports are not encrypted. Anyone with access to your computer account can read them.
- Removing the extension deletes your bookmarks, so export them first.

## How the code is organized

Plain JavaScript with no dependencies and no build step, so the code you read is the code that runs. Each file does one job and adds itself to a shared `Stash` object.

| Folder | What it does | Knows about Skool? |
|---|---|---|
| `src/core` | Saving, tags, themes, backup files and text helpers | No |
| `src/sites` | `skool.js` reads Skool's addresses and pages. `sites.js` is the list of supported sites | Only `skool.js` |
| `src/page` | The buttons and save card shown on a site | No |
| `src/note` | The note box, in its own frame so the page can't read it | No |
| `src/window` | The Stash window | No |
| `src/background.js` | Colors the toolbar icon to match the theme | No |

If Skool changes its pages and something stops working, `src/sites/skool.js` is the file to fix.

### Adding another site

1. Copy `src/sites/skool.js` and change what it looks for. The comment at the top of `src/sites/sites.js` lists what a site needs. Give it its own `keyPrefix`.
2. Add the new file after `skool.js` in `manifest.json` and in `src/window/popup.html`.
3. In `manifest.json`, add the site's address to `content_scripts`, `web_accessible_resources` and `frame-ancestors`. Chrome will ask users to approve the new site.
4. Update the test in `tests/unit/promises.test.js` that checks Stash only runs on skool.com.

### Adding a theme

Add its name to `src/core/themes.js`, its light and dark colors to `src/core/themes.css`, and its icons to `icons/`. The tests check that the text is easy to read.

## Tests

You need [Node.js](https://nodejs.org) 22 or newer. This is only for development.

```bash
npm install
npx playwright install chromium
npm test
```

The unit tests check the logic and the privacy promises above. The browser tests run the real extension in Chromium, against stand-ins for Skool's pages. GitHub runs both on every push.

## Disclaimer

Unofficial. Not affiliated with or endorsed by Skool.

## License

[MIT](LICENSE)
