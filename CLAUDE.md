# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Marketing, privacy, terms and support pages for the 胡了 iOS app, built as plain static HTML into `dist/`. The app lives in `sean85120/Taimah-calculator`. Site copy is Traditional Chinese (zh-Hant-TW) with English summaries on the privacy, terms and support pages.

## Commands

Node 22.6 or later (CI uses 24).

```sh
npm run build        # write dist/
npm test             # check the built pages
npm run lint         # eslint, prettier --check, html-validate on dist/
npm run typecheck
npm run format
python3 -m http.server -d dist 8080   # preview after a build

node --experimental-strip-types --test --test-name-pattern=font test/site.test.ts   # one test
```

Tests and `html-validate` read `dist/`, so build first. The pre-push hook and CI both run build, lint, typecheck and test.

## Architecture

`scripts/build.ts` is the whole generator. It holds the shared layout (head, header, footer), the `pages` table (title, description, heading, output path), `APP_STORE_URL` and the `{{STORE}}` placeholder. `src/pages/*.html` are only the contents of `<main>`. `public/` and `src/styles.css` are copied as they are. Scripts run through Node's type stripping, so TypeScript in them must be erasable (no enums or namespaces).

A new page needs an entry in `pages` in `scripts/build.ts` and in `files` in `test/site.test.ts`.

While `APP_STORE_URL` is empty the page says the app is coming soon.

`SITE` in `scripts/build.ts` is the host used for canonical URLs, Open Graph tags, the JSON-LD and `sitemap.xml`. The JSON-LD is written with `\uXXXX` escapes so its text does not need to be in the heading font. `public/robots.txt`, `public/llms.txt` and `public/og.png` are static; `scripts/make-og.py` regenerates the image.

The hero animation is CSS only and lives inside `@media (prefers-reduced-motion: no-preference)`, so without motion the first screenshot shows. Do not add animation outside that block.

## Changing copy

- The build removes line breaks between Chinese characters, so source lines can wrap freely. A space that must survive such a wrap is written `&#32;`, as in `胡了&#32;完整版`.
- The heading font is a subset of Noto Serif TC. A test fails when a built page uses a character missing from `public/fonts/chars.txt`. To regenerate, download `NotoSerifTC[wght].ttf` from Google Fonts, then:

  ```sh
  npm run build
  uv run --no-project --with fonttools --with brotli python scripts/subset-font.py <path to the ttf>
  npm run build
  ```

- The privacy and support text is a copy of `src/routes/privacy.tsx` and `support.tsx` in the app repo, which also has its own copy in `PrivacyView.swift`. A policy change has to reach all three. `terms.html` copies `TermsView` in `SettingsView.swift` and the renewal disclosure in `PaywallView.swift`.

## Rules the tests enforce

The privacy page makes claims about this site, so pages have no scripts (except the one JSON-LD data block on the home page), forms, iframes, embeds, inline styles or `on*` handlers, and load nothing from another origin (plain `<a>` links out are fine). Built pages also must not mention photo features (拍照, 相簿, 辨識) or contain em or en dashes.

## Screenshots

Take them in the app repo with `scripts/ios-screenshots.sh <dir> light` and again with `dark`, then run `scripts/import-screenshots.sh <light dir> <dark dir>` here (uses macOS `sips`). Each screen has a light and a dark JPEG, chosen by `prefers-color-scheme`. The two sample result screens come from `scripts/ios-sample-shots.patch` (see README), and `og.png` must be rebuilt when `result-light.jpg` changes.

## Rules and samples on the home page

The rule table copies `TaiRule.all` in the app's `Scorer.swift`; keep it in step with `python3 scripts/rules-from-app.py <Scorer.swift> --check src/pages/index.html`. The sample hands and their tai lines come from the app's `Session.load` and its results.
