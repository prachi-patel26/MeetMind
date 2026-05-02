# Screenshot Guide

Use screenshots to help people understand MeetMind before they run it.

## Recommended Screenshots

Keep these files in `docs/screenshots/`:

- `landing.png`: first impression of the product.
- `local-app-record.png`: the local recording workbench.
- `history.png`: the History tab with meeting documents once you have sample recordings.

## Capture Manually

1. Start the app:

   ```powershell
   powershell.exe -ExecutionPolicy Bypass -File .\start-meetmind.ps1
   ```

2. Open `http://127.0.0.1:5173`.
3. Capture the landing page as `docs/screenshots/landing.png`.
4. Open `http://127.0.0.1:5173/#app`.
5. Capture the Record tab as `docs/screenshots/local-app-record.png`.
6. Record and upload one sample meeting.
7. Open the History tab and capture `docs/screenshots/history.png`.

## Capture With Browser DevTools

For the cleanest screenshots:

- Use a desktop viewport around `1440 x 1000`.
- Hide bookmarks/toolbars if possible.
- Capture only the page, not the whole browser chrome.
- Avoid personal email addresses or private meeting titles in public screenshots.

## Screenshot Checklist

Before pushing:

- The landing hero is visible.
- The navbar is not visually broken.
- The local app shows `Backend online`.
- Any visible meeting titles are safe to publish.
- No local file paths, tokens, private recordings, or personal data are visible.
