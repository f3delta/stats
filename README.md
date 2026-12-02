# F3 SacTown Attendance Heatmap

A one-page site that shows every F3 SacTown workout for a chosen month as a heatmap: one row per AO, one column per week, each cell shaded by how many PAX posted. **8–15 PAX is the ideal range** and is ringed in gold; fewer PAX is lighter, more PAX is darker.

**Live site:** https://stats.f3sactown.com/ — pages, left to right: [Gloom Report](https://stats.f3sactown.com/gloom-report.html), [PAX Vault](https://stats.f3sactown.com/pax-vault.html), [Site Query](https://stats.f3sactown.com/site-query.html), [Heatmap](https://stats.f3sactown.com/heatmap.html), [Q-Source](https://stats.f3sactown.com/q-source.html), [Settings](https://stats.f3sactown.com/settings.html).

Current version: see [`VERSION`](VERSION) and [`BUILD`](BUILD), or the footer of the page.

## Using it

- Pick any date range with the date picker (or step through months with ◀ ▶); one column per Monday–Sunday week.
- Tap any cell to see the Q and who posted.
- Switch between Light, Dark and System (follows your device) at the bottom of the page. Your choice is remembered on that device.
- Link straight to a range, e.g. `https://stats.f3sactown.com/#2026-10-01_2026-10-31` for October 2026 (older `#m202610` links still work).
- The line under the date picker shows **Last Updated · <latest post date>** once the live sheet has loaded. Until then, it says it's showing the copy saved in this browser. If the sheet can't be reached, a red warning says the page is showing the saved copy and when it was saved.

## Install as an app

The app is called **Stats** on the home screen and in the app drawer.

The site is an installable web app (`manifest.webmanifest`, set up like the Rocket app: root-based paths, `id` `/`, no service worker):

- **Android / desktop Chrome or Edge:** tap the **Install app** button in the footer. If the browser's install prompt is ready it opens straight away; otherwise the button shows the steps for that device (Android Chrome: **⋮ menu → Install and create shortcut → Install**; choosing *Create shortcut* instead makes a plain Chrome shortcut with a small icon). The button is hidden inside the installed app.
- **iPhone / iPad:** Share → **Add to Home Screen**.

It opens with a short logo animation (the logo springs in, a ring in the theme's accent colour draws around it, then it zooms into the app). It adapts to any region's logo: round badges fill the ring; square, wide or tall logos are sized so their corners stay inside the ring (with slightly rounded corners); dark artwork on a see-through background gets a white disc behind it so it shows on black; and if the logo link is broken, the org's initials (F3 / FiA) in a ring stand in, here and in the page header, so another region's logo never appears. Looking inside the logo needs it to be on this site, a `data:` link or a host that allows cross-site image reads; otherwise only its shape is used. It plays whenever the app is opened from its home-screen icon (installed app or shortcut) and when coming back after 10+ minutes away, not when moving between pages; calmer with reduced motion; preview it on any page by adding `?splash`, then the Gloom Report. The app icon is the region logo as solid, full-bleed icons with no transparency (the logo on black running to the edges): `icons/app-192.png`, `icons/app-512.png`, maskable `icons/app-maskable-*.png` (logo inside the central 80%) and `icons/apple-touch-icon.png`, listed in `manifest.webmanifest`. The manifest is always the real file, never generated in the browser (Android Chrome ignores generated ones and installs a shortcut-style app with a white-plated icon). For a different region, set `LOGO_URL` (see Run it for your region) and the build makes them from the logo. 

## Date picker (every page)

Every page uses the same date picker (`picker.js`): **◀ ▶** step back or forward (by month or year when a whole month or year is shown, otherwise by the length of the range), and the button opens presets (This month, Last month, Last 30 days, Last 90 days, This year, Last year, All time) and an exact start/end range.

Once the range differs from the page's default, a **↺ Reset** button next to the picker goes back to it.

Pages that show ▲/▼ changes (Gloom Report, Q-Source Matrix, Site Query) also have **Compare to**: the previous period (the default: same days last month, the month before, the prior N days…), the same dates last year, custom dates, or no comparison.

The choice is kept in the link and remembered in the browser, e.g. `gloom-report.html#last-month~ly` (last month vs the same dates last year), `#2026-09-01_2026-09-30~2026-08-01_2026-08-31` (September vs August), or `pax-vault.html#pax=Carter&range=this-year`. Older links (`#m202610`, `#p2026`, `&y=2025`) still work.

## Download a picture of any section

Every card panel, the summary cards and the heatmap grid have a small download button (⤓) at the top right. It saves a PNG of the section as it's shown, in the current light or dark theme, at double resolution, with scrolling tables shown in full and a caption naming the page, PAX or AO, and date range. The picture-making library ([html-to-image](https://github.com/bubkoo/html-to-image)) loads from jsDelivr only the first time someone downloads.

## Gloom Report

`gloom-report.html` (the **Gloom Report** tab, formerly Insights) summarises any date range. Click the date button to pick a preset (This month, Last month, Last 30 days, Last 90 days, This year, Last year, All time) or enter an exact start and end date. It shows:

- Summary cards with % change against the comparison period and a mini trend line: 1st F Days, Total Workouts, Total Posts, Average Posts per Day, Unique Q's, Unique PAX, FNG, AO Count, Average Posts per PAX, Avg PAX per Workout, Ideal Attendance (share of workouts with 8–15 PAX).
- An ⓘ on every card and chart: hover or tap it to see which tab and columns it uses and how it's calculated.
- Posts per week (per month for all time), and a histogram of workout sizes with the 8–15 ideal and the 18 DRTF line marked.
- Average PAX by day of week, posts by AO city (from the Sites tab), and posts by each PAX's home region (from the Roster).
- Sortable AO table.
- Leaderboards: most posts, most Qs and longest streaks in the range (a Days / Weeks toggle, remembered in the browser; daily streaks count consecutive region workout days); tap a name to open that PAX in the PAX Vault.
- **Tower Challenge** standings for the challenge year, most complete first: Tower % with a bar, and a chip per goal (posts, sites, Qs, Q Source, Q Source Qs, 1st F events) that fills with progress and ticks when met. Goals wrap under the name, so nothing scrolls sideways on a phone. Top 15, then "Show all". Same maths as the PAX Vault (`tower.js`); downrange PAX and 2.0s are left out.
- FNG's (PAX marked as an FNG on a post in the period) and "Missing in action": regulars with 10+ posts whose last post was 3–26 weeks ago.

Link straight to a range with `#this-month`, `#last-month`, `#last-30`, `#last-90`, `#this-year`, `#last-year`, `#all`, or an exact range like `#2026-01-01_2026-03-31`. Totals compare against the matching earlier period: the same days last month or last year for the calendar presets, otherwise the same number of days just before.

## Site (Q)uery

`site-query.html` (the **Site Query** tab) is everything about one AO. Pick the AO (grouped by day; retired AOs at the end) and a date range (the shared picker, default All time). Link to an AO with `site-query.html?ao=The%20Rock`.

- Cards with % change and a mini trend line: Total Workouts, Unique Q's, Total Posts, Unique PAX, FNG, Average Posts per Day (posts ÷ workouts), Ideal Attendance, Share of Region (share of all posts), First Visits (first post at this AO on record).
- Attendance for the last 12 months, and one bar per workout in the range (heatmap colours, 8–15 band).
- Top posts, top Q's and FNG's.
- **Site regulars:** at least 1 post a month here in 3+ months over the last 90 days; **Site regulars' Q's:** the same PAX, fewest Qs here in the last 90 days first, with their last Q here (who's due to Q).
- **Its PAX also post at:** other AOs this AO's PAX attend; **Site Kotter:** 5+ posts here in 180 days but none for 21+ days.
- **All AOs compared** (sortable; tap one to open it; special events left out) and a searchable workout log.

## PAX Vault

`pax-vault.html` (the **PAX Vault** tab) is each PAX's full record. Find a PAX by name (or tap one in the region tables, or on the Gloom Report leaderboards) and pick All time, a year or a month:

- Profile: home AO · region · join date (Roster) · FNG AO and date (FNG column) · first post.
- Cards: posts (with rank), Q's (and Q rate), AOs visited, posts per week, Post % (posts ÷ region workout days since their first post), longest and current streak in days (consecutive region workout days with a post) or weeks, switched with a Days / Weeks toggle shared with the Gloom Report, last post, average workout size, and Q Source (sessions attended and led, from the QSource and Q QSource columns; separate from workouts).
- Attendance calendar (one square per day; darker with a number when they posted at 2+ workouts that day, Q days ringed in gold, a green dot on Q-Source days), posts per month, favorite AOs, posts by weekday, workout buddies.
- Milestones (1st, 25, 50, 100… posts; 1st, 10, 25… Qs) with the AO and date reached, and the next one to go.
- **Tower Challenge** progress for the challenge year: posts, every challenge site 3 times (Sites › Challenge = Y), Qs, Q Source posts and Qs, and qualifying 1st F events (Tower Data tab), with a bar per goal and a chip per challenge site showing visits.
- **Where they've Q'd:** every active AO (Sites tab, not retired or Q-Source only), filled in where the PAX has Q'd with the count and last Q date, outlined where they haven't yet; all time.
- Q Source sessions, special events (AO names with a year or CSAUP), Q history and a full workout log (its count matches the Posts card).
- Region tables, matching the F3 South Fork tools: **All PAX** (posts, Q, 1st post, Post %, Daily Streak, Q ratio), **Kotter** (last post 14–364 days ago), **Q Kotter** (last Q 30–364 days ago), **Q Source** (from the QSource and Q QSource columns), **AOs** (different AOs each PAX posted at; pick a month for "this month's AOs") and **Tower Challenge** (everyone's progress, ranked). Checkboxes above the region tables choose whether to include downrange PAX (a region in parentheses, e.g. Raid (Delta)) and 2.0s; both unchecked by default and remembered in the browser. Kotter and Q Kotter list the longest-gone first. Their **Export list** button copies or downloads the list, either formatted as `| @Name | Days Since |` rows or as plain `@Name @Name …`.

Tower Challenge goals live in `site-config.js` (`tower`) and can be changed on the Settings page. Tower % = everything done, with each goal capped at its target, ÷ everything required, which ranks PAX the same way as the F3 South Fork tools.

Link straight to a PAX with `pax-vault.html#pax=Name` (add `&range=this-year`, `&range=2026-01-01_2026-12-31`, …).

## Q-Source Matrix

`q-source.html` (the **Q-Source** tab) covers Q-Source studies, from the workout data's **QSource** (attended) and **Q QSource** (led) columns. A study is one AO on one date. Pick a date range with the same picker as the other pages; it starts on this month compared with the same dates last year.

- Cards with % change and a mini trend line: Total Studies, AO Count, Total Posts, Avg Post Per PAX (Q-Source posts ÷ everyone who posted anywhere in the range), Unique Qs, Unique PAX, Avg PAX per Study, Reach (share of active PAX who came to a study), First-timers.
- Study attendance (one bar per study), attendance by day of week, by AO, and milestones (1, 10, 25, 50… Q-Source posts).
- Top Q-Source posts and Q's.
- **Q-Source and workouts:** workout posts, Qs and Q rate for PAX who came to Q-Source vs those who didn't.
- **Regulars:** at least 1 post a month in 6+ months over the last 180 days.
- **Ready to lead:** 10+ Q-Source posts and no Q-Source Qs yet.
- **Q-Source Kotter:** 5+ Q-Source posts, last one 30–364 days ago, with the same Export list as the PAX Vault.
- Study log with search.

Q-Source data needs the live sheet (the built-in copy has no Q-Source columns).

## Settings page

`settings.html` (the **Settings** tab):

- **Theme colors** (saved on the device, like Light/Dark): everyday palettes Blue, Green, Teal, Purple, Crimson, Orange and Slate, and holiday palettes New Year 🎉🥂🎆🕛✨, Valentine's 💘❤️🌹💌💝, St. Patrick's ☘️🍀🌈💰🎩, Easter 🐣🐰🥚🌷🧺, Fourth of July 🎆🇺🇸🎇🦅🌭, Halloween 🎃👻🦇🕷️🍬, Thanksgiving 🦃🥧🍂🌽🏈 and Christmas 🎄🎅🎁⛄❄️ (while that palette is on, the first one sits on each side of the region name and every card title gets one, cycling through the rest). Each swatch previews the heatmap shades, the ideal ring and the 8 chart bar colors. **Automatic holiday colors** switches to the holiday palette around each holiday (Easter's date is worked out each year) and back afterwards. Each palette recolors the heatmap shades, charts, buttons and the "ideal" ring, and gives chart bars a set of 8 colours that each bar cycles through (shades and neighbouring hues for everyday palettes, a festive mix for holidays), in light and dark mode, with every cell's text kept readable. Palettes are generated by `scripts/palettes.py` into `palettes.css`; `palette.js` applies the choice before the page draws.
- **Region:** F3 or FiA, region name, website link and logo (Save on this device, or **Copy GitHub variables** to change it for everyone; see Run it for your region).

The Google Sheet link, tab and column names and the Tower Challenge goals come from the repository variables (see Run it for your region), or `site-config.js` for anything not set there.

## Where the data comes from

The page reads the **Master Data** tab of the F3 SacTown Data Google Sheet every time it loads, so new workouts appear on their own. The sheet must stay shared as "Anyone with the link can view."

Only these sheet columns are used; everything else in the sheet is ignored:

| Tab | Columns |
| --- | --- |
| Master Data | Post Date, AO Name, PAX Name, FNG, Post, Q, QSource, Q QSource |
| Sites | AO Name, Day, City, Q Source, Q Source Only, Retired, Challenge |
| Tower Data | PAX Name, 1st F Events, and one column per qualifying 1st F event (Y = attended) |
| Roster | F3 Name, Date Joined, Region |

Counting rules:

- "Site Closed (Archived)" in the PAX column marks a closed workout: it is never counted as a PAX, a workout or a Q-Source attendee.
- Retired PAX (names marked "(Retired)") are hidden everywhere: they never appear in a list, table, search or export and aren't counted per person (unique PAX, leaderboards, Qs…). Each workout's headcount still includes them.

- Only rows with a `1` in the **Post** column count. Q-Source rows (McKinley's QSource column, and the Q-Source AO) are excluded, as are AOs marked **Q Source Only** on the Sites tab.
- A PAX listed twice at the same workout counts once.
- "Site Closed (Archived)" placeholder rows are ignored.
- AOs with a year or CSAUP in the name (e.g. `2026 QvQ Inter-Regional Championship`) are grouped as events.

No workout data ships with the site. Each browser keeps its own copy of the last live data (in `localStorage`), shows it straight away on the next visit while the sheet loads, then swaps in the live data and saves it again. Only the parsed fields the site uses are saved, never the raw sheet. The copy is kept per sheet and tab, so switching sheets never shows another region's data. On a first visit with no saved copy, the page waits for the sheet.

If the page stops loading live data, publish the tab as CSV (**File → Share → Publish to web → Master Data → CSV**) and paste that link into `SHEET_CSV_URL` at the top of `data.js`. The Insights page also reads the **Sites** and **Roster** tabs. If Sites can't be read it uses the copy saved in the browser, if there is one; if the Roster can't be read, New PAX falls back to each PAX's first post and the home-region chart is hidden.

## Hosting

GitHub Pages serves the site at the custom domain `stats.f3sactown.com` (set in **Settings → Pages → Custom domain**).

The site can be published two ways:

- **From the `main` branch** (how it has run so far): **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**. The files are served exactly as they are in the repo, using `site-config.js` and the icons in `icons/`.
- **With the deploy workflow** (`.github/workflows/pages.yml`), which applies the repository variables below: **Settings → Pages → Source: GitHub Actions**. On every push to `main`, and whenever it's run by hand, it runs `scripts/build.py` and publishes the result. The build step runs on every push either way, so a broken variable shows up as a failed check. The publish step only runs once the `REGION` variable is set.

## Run it for your region

No code changes needed. Everything region-specific comes from **repository variables**.

1. **Fork** this repository. Your copy can pick up later improvements with GitHub's **Sync fork** button.
2. Share your Google Sheet as **Anyone with the link → Viewer**. It needs the tabs and columns listed in `CLAUDE.md`; the names can differ, see `TABS` and `COLUMNS` below.
3. In your fork: **Settings → Secrets and variables → Actions → Variables tab → New repository variable**, once for each:

   | Variable | What | Example |
   | --- | --- | --- |
   | `SHEET` | Google Sheet link or ID | `https://docs.google.com/spreadsheets/d/…/edit` |
   | `ORG` | `F3` or `FiA` | `F3` |
   | `REGION` | Region name, without F3 / FiA | `SacTown` |
   | `LOGO_URL` | Logo image: a full `https://` link, or a file you added to the repo (e.g. `icons/my-logo.png`). The build downloads it and makes the page logo, favicon and home-screen app icons from it. Leave empty to keep the icons already in `icons/`. | `https://…/logo.png` |
   | `WEBSITE` | Where the logo links to (optional) | `https://f3sactown.com/` |
   | `APP_NAME` | Name under the home-screen icon (optional, default `Stats`) | `Stats` |
   | `TABS` | Only if your tab names differ: JSON with any of `master`, `sites`, `roster`, `tower` | `{"master": "Workouts"}` |
   | `COLUMNS` | Only if your column headers differ: JSON by tab, then field (fields are in `site-config.js`) | `{"master": {"pax": "PAX"}, "roster": {"name": "Name"}}` |
   | `CHALLENGE` | Only to change the yearly challenge: `name` (what it's called on the pages), then any of `year`, `posts`, `siteVisits`, `qs`, `qsourceQs`, `qsource`, `events`. Defaults: `{"name": "Tower Challenge", "year": 2026, "posts": 150, "siteVisits": 3, "qs": 15, "qsourceQs": 1, "qsource": 20, "events": 1}` | `{"name": "Iron PAX Challenge", "year": 2027}` |

   Anything left empty keeps the value in `site-config.js`. `TABS` and `COLUMNS` can only rename the fields the site already reads; anything else stops the build with a message saying what's wrong.
4. **Settings → Pages → Source: GitHub Actions.** Add a custom domain there too if you have one; the `CNAME` file isn't used with the workflow.
5. **Actions tab → Deploy to GitHub Pages → Run workflow.** Run it again whenever you change a variable.

Variables, not secrets: the sheet has to be readable by anyone with the link for the site to load it, so none of this is private, and variables can be read back and edited in GitHub.

The Settings page's **Copy GitHub variables** button copies the region details typed there (org, region, website, logo link) in the right form.

Try a build locally: `REGION="Rose City" ORG=FiA LOGO_URL=https://…/logo.png python3 scripts/build.py`, then serve `_site/` (needs Python 3 with Pillow, and Node).

## Versioning

The project uses a version number (`MAJOR.MINOR.PATCH` in `VERSION`) plus a build number (`BUILD`) that goes up by one with every release.

| Change | Command |
| --- | --- |
| Any update (build +1 only) | `scripts/bump.sh` |
| Fix | `scripts/bump.sh patch` |
| New feature | `scripts/bump.sh minor` |
| Breaking or major redesign | `scripts/bump.sh major` |

The script updates `VERSION`, `BUILD`, the version shown on the page, and adds a heading to [`CHANGELOG.md`](CHANGELOG.md) for you to fill in. Then commit and push.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Site root: opens the Gloom Report (links with a date after `#` open the Heatmap) |
| `heatmap.html` | Heatmap page |
| `gloom-report.html`, `insights.js` | Gloom Report page (formerly Insights): KPIs, trends, workout-size histogram, AO table, leaderboards, FNG's, regulars gone quiet |
| `site-query.html`, `aoquery.js` | Site (Q)uery page: one AO's numbers |
| `tower.js` | Tower Challenge progress, shared by the Gloom Report and PAX Vault |
| `pax-vault.html`, `vault.js` | PAX Vault page: one PAX's record and the region tables |
| `charts.css` | Shared card, chart and table styles |
| `q-source.html`, `qsource.js` | Q-Source Matrix page |
| `manifest.webmanifest` | Installable app: name, icons and start page |
| `sw.js` | Retired service worker: removes the one earlier versions installed, then itself |
| `picker.js` | Shared date picker (every page) |
| `insights.html`, `vault.html`, `aoquery.html`, `qsource.html` | Old addresses: forward to the new pages, keeping the link details |
| `settings.html`, `settings.js` | Settings page: theme colors and region |
| `palette.js`, `palettes.css`, `scripts/palettes.py` | Theme colors: palette list and holiday dates, generated colours, generator |
| `site-config.js` | Site-wide settings everyone sees (replace it with the file the Settings page downloads) |
| `config.js` | Merges `site-config.js` with settings saved on one device; column descriptions |
| `scripts/build.py`, `.github/workflows/pages.yml` | Builds the site from the repository variables and publishes it to GitHub Pages (see Run it for your region) |
| `data.js` | Shared data layer: sheet links, parsing, counting rules and the browser's saved copy of the last live data |
| `site.css`, `site.js` | Shared colours (light and dark), layout, page tabs, branding, footer, theme switch, ⓘ tooltips and version number |
| `VERSION`, `BUILD` | Current version and build number |
| `CHANGELOG.md` | What changed in each build |
| `scripts/bump.sh` | Bumps the version and build number |
| `favicon.ico`, `icons/` | Site icon (F3 SacTown logo) for browser tabs and phone home screens |
| `CNAME` | Custom domain for GitHub Pages (`stats.f3sactown.com`) |
