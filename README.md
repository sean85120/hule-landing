# 胡了 landing page

Marketing, privacy, terms and support pages for the 胡了 iOS app. Plain static HTML, built into `dist/`.

The app itself lives in `sean85120/Taimah-calculator`.

## Commands

- `npm run build` writes the site to `dist/`.
- `npm test` checks the built pages: links resolve, the font covers every character, no photo claims.
- `npm run lint`, `npm run typecheck`, `npm run format`.
- Preview: `npm run build && python3 -m http.server -d dist 8080`.

## Deploy

GitHub Pages serves the `gh-pages` branch from its root (Settings, Pages, Deploy from a branch). Run `scripts/deploy-pages.sh` from a clean checkout of `main`: it builds, runs the tests and pushes `dist/`, a `.nojekyll` file and `CNAME` (`hule.kairosaitech.com`) to `gh-pages`. At the registrar, a CNAME record `hule` points to `sean85120.github.io`. A private repo needs a paid plan for Pages. Pages must not gain analytics or script injection: the privacy page says the site has none.

## After changing copy

The heading font is a subset of Noto Serif TC (OFL, see `public/fonts/OFL.txt`). Download `NotoSerifTC[wght].ttf` from Google Fonts, then:

    npm run build
    uv run --no-project --with fonttools --with brotli python scripts/subset-font.py <path to the ttf>

## Screenshots

The home page shows eight captures: home, hand, round, result, rules, settings and two sample results (平胡, 大三元). The app repo's `ScreenshotUITests` takes all but the two sample results. Apply `scripts/ios-sample-shots.patch` there first (`git apply <this repo>/scripts/ios-sample-shots.patch`; it adds `testCaptureSamples` and does not get committed to the app). Then, in the app repo, run `scripts/ios-screenshots.sh <dir> light` and again with `dark`, and here:

    scripts/import-screenshots.sh <light dir> <dark dir>

The 清一色 sample reuses the result screen, so `og.png` should be rebuilt too (`scripts/make-og.py`).

## Rule table

The 40-rule table on the home page copies `TaiRule.all` in the app's `Scorer.swift`, grouped by tai. After a rule or its default tai changes in the app:

    python3 scripts/rules-from-app.py <Scorer.swift> --check src/pages/index.html

Without `--check` it prints the grouped markup to paste into `index.html`. The sample tai lines are the app's own results for the three sample hands, so retake them (see Screenshots) and update the lines when scoring changes.

## App Store link

Set `APP_STORE_URL` in `scripts/build.ts` once the app is live. While it is empty the page says it is coming soon. At the same time, change the platform line in `public/llms.txt`.

## SEO and GEO

`scripts/build.ts` writes the canonical, Open Graph and Twitter tags for every page, the JSON-LD for the app on the home page, and `sitemap.xml` from its `pages` table. `SITE` there is the one place for the host. `public/robots.txt` allows search and AI crawlers, and `public/llms.txt` is the plain summary for language models, and `llms-full.txt` is generated from the page text at build time. The FAQ section of the home page (`id="faq"`) is also written into the JSON-LD as a `FAQPage`, so the visible answers and the structured ones cannot drift. `404.html` is built as a `noindex` page and left out of the sitemap. A new page needs no extra step for them, but `llms.txt` should link it.

`public/apple-touch-icon.png` and `public/icon-512.png` come from the app icon: `scripts/make-icons.sh <AppIcon.png>` (macOS `sips`).

The English home page at `/en/` is a separate page (`src/pages/en.html`), not a translation layer: the zh home page and it link to each other with hreflang. Prices (NT$30 a month, NT$300 a year, NT$450 buyout, 3-day trial; US$0.99, US$9.99 and US$14.99 on the English page, confirmed by the owner as the US storefront prices) are copied from the app repo's `docs/app-store/metadata.zh-Hant.md`. A price change has to reach the plan cards and FAQ on both home pages, `public/llms.txt` and the terms wording; the tests check all but the terms wording.

`public/og.png` (1200x630) is made by `scripts/make-og.py` from the heading font and `public/screens/result-light.jpg`:

    uv run --no-project --with pillow --with fonttools --with brotli python scripts/make-og.py

## Legal text

The privacy and support text is a copy of `src/routes/privacy.tsx` and `support.tsx` in the app repo, and the app has its own copy in `PrivacyView.swift`. A policy change has to reach all three. `terms.html` copies `TermsView` in `SettingsView.swift` and the renewal disclosure in `PaywallView.swift`.
