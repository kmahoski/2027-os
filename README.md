# 2027 OS

[**Launch 2027 OS**](https://year-2027-os.kliment-mahoski.chatgpt.site) · No sign-in required. Your journal and saved items stay in this browser.

A personal AI observatory. Follow research, track how model capabilities change and explore what recursive self-improvement might look like. Keep a record of discoveries alongside your plans for 2027.

![The Singularity in Strata, a lone hiker watching a solar eclipse above the clouds](dist/strata.webp)

## Run locally

Use Node.js 24 and npm. The app has no external package dependencies.

```sh
npm run dev
```

Open [the dashboard](http://localhost:4173) in a modern browser. The development server serves the browser files in `dist/` and handles `/api/feed` and `/api/progress`. A static host can display the bundled snapshots. Live updates require both handlers.

## A first session

- The **Fusion** dashboard opens in **Strata**. Select the moon in the header for **Meridian** dark mode or the sun to switch back. Your browser remembers the choice across visits and tabs.
- Use the sidebar to choose widgets, set up topic alerts and manage your profile. On wide screens, the button beside the page title collapses the sidebar to icons. On phones, open the menu in the header. Press Ctrl or Cmd + K to search.
- Switch between **Top**, **Labs**, **Robotics** and **Science** in AI headlines. The three-dot menu shows feed status, source controls and the choice of list or cards.
- Select a record in **AI progress** to see its history. Choose **Full chart** to compare models, inspect uncertainty or export the filtered data as CSV.
- Browse 12 RSS and Atom sources in **News feed** and **Research**. Save an article and turn a discovery into a journal entry.
- Explore five 3D scenes in **Singularity** and change the assumptions in the simulation. The results illustrate possible scenarios. They do not predict a date. Use **Token lab** to try temperature and next-token sampling.
- Visit the **Media library** for lectures, podcasts and essays. Pin frequently used links from the **Directory** or add your own.
- Open **My 2027** for an orbital calendar, quarterly plans, routine simulations, 53 Friday chapters, a time capsule and a year-end retrospective.

## AI progress data

Each tile shows a record and its date. The full chart also shows the latest observation and when the source was checked or published.

- The [Epoch Capabilities Index](https://epoch.ai/eci) combines benchmarks into a single score in index points. [Epoch AI’s model data](https://epoch.ai/data/ai-models) covers training estimates for notable language models published since 2019. The service extracts these series from Epoch AI’s CSV files ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). It checks for updates on the first visit each UTC day and while the charts stay open. Both series have independent fallbacks.
- METR’s [November 20, 2026 study](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) provides the 50% and 80% task horizons for releases through September 22. We extracted the TH2 (Verifiable) estimates and 95% confidence intervals in minutes from figures [11](https://metr.org/assets/images/q4-2026-capability-update/8835b7b420aed38c.json) and [28](https://metr.org/assets/images/q4-2026-capability-update/1dfa453dcd603b2d.json) (Kinniment et al., METR, CC BY). New METR studies require review before inclusion because the tasks and timing methods can change.
- The [METR 1.1 archive](https://metr.org/time-horizons/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) preserves task scores and earlier horizons through April 7, 2026 in separate charts.

## Data and privacy

The app saves entries, photos, preferences and bookmarks in IndexedDB and uses local storage for news, AI progress data, appearance and sidebar preferences. The theme and sidebar layout stay on this device when you export a journal backup. Changing browser, hostname or port opens a separate journal. Clearing site data can erase your records.

Use **Settings → Export backup** before switching devices or clearing storage. Restore replaces the current journal. Backups include photos and the full text of any sealed letter. The time capsule uses your device clock and provides no encryption. Keep backup files private.

The feed service contacts a fixed list of publishers. Headlines and excerpts link back to the original sources. Cached headlines remain available if a refresh fails. Opening video embeds connects your browser to YouTube.

## Checks and build

- `npm test` runs the calendar, backup, theme, feed and benchmark tests.
- `npm run build` creates a self-contained Worker module in `dist/server/index.js` with the static assets, RSS and AI progress endpoints.
- `node scripts/update-progress.mjs` refreshes the bundled Epoch AI fallback. Review the results before rebuilding.
- `node scripts/update-snapshots.mjs` refreshes the bundled fallback from the publishers. Review the changes and rebuild after updating it.

## Credits

The Horizon collection pairs a daylight scene with a night scene for each of the three featured experiences. All six covers are AI-generated. Switching themes keeps your place in the carousel.

| Cover | Strata | Meridian |
| --- | --- | --- |
| The Singularity | [Light](dist/strata.webp) | [Dark](dist/meridian.webp) |
| Inside a language model | [Light](dist/strata-language.webp) | [Dark](dist/meridian-language.webp) |
| Your year in orbit | [Light](dist/strata-orbit.webp) | [Dark](dist/meridian-orbit.webp) |

The space, Lake Ohrid and editorial artwork is AI-generated. See bundled notices for [Inter](dist/inter-LICENSE.txt), [Newsreader](dist/newsreader-LICENSE.txt), [Lucide](dist/lucide-LICENSE.txt) and [Simple Icons](dist/simple-icons-LICENSE.txt). Publisher content and brand marks belong to their respective owners.
