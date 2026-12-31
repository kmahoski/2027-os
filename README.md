# 2027 OS

Explore 365 days around the sun. The first and last days of 2027 both fall on a Friday, giving you 53 chances to capture a week in a few lines or a photograph.

![A starry sky above Lake Ohrid](dist/ohrid.png)

## Run locally

The app is plain HTML, CSS and JavaScript. With Python 3 installed, start a local web server from the repository root.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open [2027 OS](http://127.0.0.1:3000/) in a modern browser. For hosting, serve the contents of `dist/` over HTTPS. The source files run directly without a build step or API keys.

## First session

1. **Orbit** — Drag the ring, use the left and right arrow keys or switch to Calendar to choose a day. Click the sun to return to today or the nearest day in 2027.
2. **Plan** — Write a vision, set quarterly objectives and add a mission. Its target date appears on the calendar.
3. **Explore** — Set a routine and select the days you’ll follow it. Save a scenario, change the schedule and compare the yearly totals.
4. **Remember** — Choose a Friday star to add a chapter. A Friday entry can also become a chapter from the daily editor.
5. **Reflect** — Browse the museum, seal a letter for December 31 and preview your 2027 Wrapped retrospective.

Use the profile button to change your display name. Lake ambience starts only when you turn it on.

## Keeping your journal safe

The app saves entries, photos and settings in IndexedDB for the current browser profile and origin. Changing the browser, hostname or port opens a separate journal. Clearing site data can erase your records.

Use **Settings → Export backup** before switching devices or clearing storage. Restore replaces the existing journal. Backups contain photos and the full text of any sealed letter. The time capsule uses your device clock and provides no encryption. Keep backup files private.

## Checks and credits

With Node.js 22.12 or later, run `node --test` to check the calendar, Friday schedule, backup validation and local assets.

The Lake Ohrid landscape and sun are AI-generated illustrations. The optional lake sound is generated ambience. The bundled [Inter](dist/inter-LICENSE.txt) and [Newsreader](dist/newsreader-LICENSE.txt) fonts and [Lucide icons](dist/lucide-LICENSE.txt) include their license notices.
