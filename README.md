# Cardano Node Diversity

A community preview to help stake pool operators and app developers compare Cardano node clients and find practical ways to try an alternative. More diversity makes the network less reliant on any one implementation.

[Explore the site](https://musik-c.github.io/cardano-node-diversity/) · [Leave feedback](https://github.com/musik-c/cardano-node-diversity/issues)

What information would help you try a different relay or choose a backend for your app? If a comparison looks wrong or a client is missing, open an issue with the page you were looking at and a public source if you have one. You can also comment on an existing issue.

Issues and comments are public. Please leave out credentials, private endpoints and other sensitive details.

Inspired by Jshy’s idea. Started November 24, 2026, with input from SPOs and alt node client teams from day one.

## How the site stays current

The site remains a static GitHub Pages site. It does not depend on Cardano.org or on browser proxy routes.

- `data/producer-signals.json` contains validated block producer signals for each supported network.
- `data.js` contains a validated snapshot of the PRAGMA conformance catalog, which aggregates self-reported results published by participating node teams rather than independent test runs.
- `data/release-freshness.json` records reviewed and latest source revisions. Newer releases trigger a notice but never rewrite a technical claim automatically.
- `.github/workflows/refresh-data.yml` validates the site, refreshes and saves changed evidence on a schedule, and deploys the site directly to GitHub Pages. Published previews are not updated by bot commits alone.
- `tools/refresh-data.mjs` validates totals, dates, implementation IDs and upstream response shapes before replacing published data. Example links also require a matching scheme-zero header and a block within the completed epoch; missing examples do not alter counts. `tools/producer-evidence.mjs` keeps this attribution logic independently testable.

To enable this workflow after it is pushed, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** and run **Check and publish Node Diversity** once from the Actions tab. Verify the live data after the first scheduled run.

If an automatic source is unavailable, the last checked files for that source are retained. The Mainnet table in `index.html` is also a no-JavaScript fallback.

## Local preview

Serve the directory from its parent so the GitHub Pages path is preserved:

```sh
cd ..
python3 -m http.server 8000
```

Then open `http://localhost:8000/cardano-node-diversity/`.

To preview the layout at a custom domain's root, serve the checkout itself instead:

```sh
python3 -m http.server 8001
```

Open `http://localhost:8001/`. Both previews use the same site files and relative asset and navigation paths.

Before committing changes, run:

```sh
node --check producer-networks.js
node --check site.js
node --check tools/refresh-data.mjs
git diff --check
```

Run the desktop and phone smoke tests from a checkout named `cardano-node-diversity`:

```sh
npm ci
npx playwright install chromium
npm test
```

If Chrome is already installed, `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm test` uses it without downloading Chromium. The tests start and stop their own loopback servers and cover both the repository path and domain root.
