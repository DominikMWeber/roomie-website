# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Roomie's marketing/docs site — a static Astro site for a broker-less, ESP32-S3-based room-to-room intercom project. Bilingual (German default, English opt-in), no backend. Work happens on the `development` branch.

`_draft/` (gitignored) holds reference material, not part of the build: `requirements.txt` (the spec), and three static HTML design mockups — `roomie-draft-v1.html` (original neo-brutalist brand), `roomie-draft-v2-accessible.html` (full gehirngerecht.digital-style direction), `roomie-draft-v3-mixed.html` (the blend that was actually built — see "Visual design" below).

## Commands

```
npm run dev       # dev server
npm run build     # production build to dist/
npm run preview   # serve the production build locally
npx astro check   # type-check .astro files (needs @astrojs/check + typescript, already installed)
```

No test suite or linter is configured. `astro check` is the only correctness gate — run it after every change.

## i18n architecture

Uses Astro's built-in `i18n` config (`astro.config.mjs`): `defaultLocale: 'de'`, `locales: ['de', 'en']`, `prefixDefaultLocale: false`. So `/` is German and `/en/...` is English.

**There is no middleware generating locale routes** — every localized page is a separate physical file: `src/pages/index.astro` + `src/pages/en/index.astro`, `src/pages/blog/[slug].astro` + `src/pages/en/blog/[slug].astro`, etc. When adding a new translated page, create both files (DE at the unprefixed path, EN under `en/`).

Translation strings live in `src/i18n/ui.ts` — a flat, typed dictionary keyed by locale (`ui.de['key']` / `ui.en['key']`), not a full i18n library. Helpers in `src/i18n/utils.ts`:
- `useTranslations(locale)` → returns `t(key)`, falls back to German if a key is missing in English.
- `getLocale(pathname)` → derives the active locale from a URL path.
- `getLocalizedPath(pathname, targetLocale)` → swaps the locale prefix of an arbitrary path while preserving the rest; used by `LanguageSwitch.astro` so the toggle round-trips to the *equivalent* page in the other locale, not just that locale's homepage.

For known static routes (nav links, blog index/post links), prefer `getRelativeLocaleUrl(locale, path)` from `astro:i18n` over manual string concatenation — it returns a **trailing-slash path**, so build the full path (including any slug) in one call rather than concatenating a cached "base" with more segments (this caused a double-slash bug once).

Impressum and Datenschutz are a deliberate exception: German-only, unprefixed (`/impressum`, `/datenschutz`), one instance linked identically from both locale footers — not translated, matching common German-site convention. `/ai-usage` (AI usage disclaimer) is bilingual like the rest of the site. Legal-page content is real (eRecht24-sourced Datenschutzerklärung, real Impressum details) — no longer placeholder text.

**Untranslated-page handling**: `BaseLayout` takes a `translated?: boolean` prop (default `true`), threaded through to `Header` → `LanguageSwitch`. Pages that only exist in one language (Impressum, Datenschutz) pass `translated={false}`. When set, `LanguageSwitch` renders the *other* language as a disabled, non-navigating `<span>` instead of a link — without this, the toggle would build a link via `getLocalizedPath` to a page that doesn't exist (e.g. `/en/impressum`) and 404. Any new German-only (or otherwise partially-translated) page must set this prop.

## Blog content collection

Declared in **`src/content.config.ts`** (Astro 7's content-layer convention — note this is under `src/`, not project root, despite some older docs/examples suggesting otherwise). Uses the `glob()` loader from `astro/loaders` over `src/content/blog/**/*.md`.

Schema requires `locale: 'de' | 'en'` and `translationId` (a shared string key pairing a German post with its English counterpart, e.g. `roomie-intro.de.md` and `roomie-intro.en.md` both use `translationId: roomie-intro`). Import `z` from `astro/zod`, not `astro:content` (the latter re-export is deprecated in this Astro version). To render a post body, import `render` from `astro:content` and call `render(entry)` — the legacy `entry.render()` method doesn't exist in the content-layer API.

**Fallback logic lives in `src/lib/blog.ts` (`getPostsForLocale`)**: German is always the baseline — the result map is seeded from every German entry first, then for `locale: 'en'` any post that also has an English version overlays it. A post without an English translation still appears under `/en/blog` as its German entry, so nothing 404s or vanishes. Templates check `post.data.locale !== locale` to show a "not yet translated" note (`t('blog.notTranslated')`). Any new page that lists or links posts should go through this helper rather than calling `getCollection('blog', ...)` directly, to keep the fallback behavior consistent.

Each post has an `image` field (defaults to `/images/blog/placeholder-1.svg` if omitted in frontmatter) — dummy pastel-illustration SVGs live in `public/images/blog/`. Blog cards (the Start-page teaser grid and the `/blog` listing grid) both render through the shared `src/components/PostCard.astro` — image on top, hover/focus lift (`translate: 0 -8px`), title turns pink + underlines on hover. Reuse `PostCard` for any new post-listing UI rather than re-implementing the card markup.

## Docs section (Starlight)

`/docs` (DE) and `/en/docs` (EN) are a Starlight (`@astrojs/starlight`) section with its own layout, sidebar, dark mode and Pagefind search (search only works in `npm run build` output, not in dev). Starlight takes its locales from the Astro `i18n` config — never add a Starlight `locales` option (it throws when both exist). Content lives in the `docs` collection (`src/content.config.ts`): German pages under `src/content/docs/docs/`, English under `src/content/docs/en/docs/`, with identical file paths per language so Starlight pairs them. The sidebar is defined by slug in `astro.config.mjs`; add new pages there. `disable404Route: true` keeps Starlight from injecting a site-wide 404 page. Theming is in `src/styles/starlight.css`, mapping Starlight's `--sl-*` variables onto the site tokens (Lexend, JetBrains Mono, brand pink; Fredoka for the site title). The page design rules below don't apply to the docs. It's linked from the header's Dev menu (`Nav.astro`), next to the GitHub link to the project's organization, https://github.com/roomie-edu. The current pages are sample content (overview, setup, LED placeholder table). Build warnings about a missing `i18n` collection and a missing `site` option for the sitemap are expected and harmless.

## Components & styling

`BaseLayout.astro` wraps every page (`<html lang={locale}>`, imports `fonts.css`/`tokens.css`/`global.css`, renders `Header` + `<slot />` + `Footer`). `StartPageBody.astro` composes the Start page's locale-driven sections so `src/pages/index.astro` / `en/index.astro` stay thin `locale` prop wrappers instead of two hand-synced copies.

All colors and fonts are CSS custom properties defined once in `src/styles/tokens.css` — component styles must reference tokens (`var(--ink)`, etc.), never hardcode hex values. This is the hook point for a future dark-mode toggle (`[data-theme="dark"]` / `prefers-color-scheme` override on the same tokens); no toggle exists yet.

**Visual design** is a deliberate blend: white page background with pastel-tinted content cards (`--cream`, `--mint`, `--sky`, `--pink-soft`, `--lavender`) inside 2px black borders (`--border` / `--border-thin`) and large corner radii (`--radius-lg: 24px`, `--radius-md: 18px`) — this card language was borrowed from gehirngerecht.digital's accessible-design style (borders were 3px originally; thinned to 2px and pastels softened in 2026-10). Asymmetric "wobbly" hand-drawn radii were tried and rejected as too messy. Interactive cards (Start-page audience cards, `PostCard` images, the About-page closing card) instead use the shared `.card-link` class from `global.css` — a single 2px outline plus a soft grey resting shadow (`--shadow-card`) that signals clickability; on hover/focus they lift (`translate: 0 -8px`) and switch to the stronger `--shadow-card-hover`. (A pencil-style double "sketch" outline and a hard black offset hover shadow were used before and rejected in 2026-12.) Use `.card-link` for any new clickable card; static content cards keep the plain 2px border without shadow. A second decorative family in `global.css` is washi tape: `.tape` draws one semi-transparent pink strip across the top center of a box (About-page profile box), `.tape-corners` draws two diagonal strips over the top corners (Start-page quote, via `Quote`'s `tape` prop). Both use the pseudo-elements, so don't combine them with other pseudo-element decorations.

**Page design rules** (Start, About, KI-Nutzung, Bauen, the `/blog` overview and blog post pages follow these; the Kurse placeholder only has the `.page-head` so far, followed by a shared dashed `.wip-notice` box from `global.css`; apply them to any new or reworked content page — legal pages stay deliberately plain):
1. Page header: subpages open with `.page-head` (centered `h1` + one-line `.page-sub`), both in `global.css`. Blog posts use the post's `description` as the subline, followed by a centered byline (avatar · author · date).
2. Section headings sit *outside* the cards, centered, as `h2.section-title` (72px above, 36px below); cards hold content, not their own headline.
3. Layout follows content: parallel items go side by side in a grid, prose goes in one wide card.
4. One pastel per section; never the same pastel twice in a row.
5. Accents sparingly: `.tape`/`.tape-corners` for personal "pinned" items, `.card-link` only for clickable cards; at most one accent per section.

The About, KI-Nutzung and Bauen pages (DE + EN each) share their styles via `src/styles/about.css` / `src/styles/ai-usage.css` / `src/styles/build.css` (imported in both page files) instead of duplicated `<style>` blocks.

The Bauen page is a skeleton built from `_draft/content_build_page.txt`: parts (BOM) and tools live once in `src/lib/build.ts` (localized names, shared manufacturer/shop/price; `null` renders as a dash, and the BOM total only appears once every price is set) and render through `src/components/PartsTable.astro` (`kind="parts" | "tools"`). `small: true` parts get the `--orange-soft` row highlight. Not-yet-existing downloads/links are `<span class="btn" aria-disabled="true">`, and missing images/text are dashed `.placeholder` boxes. Swap these for real content as it arrives.

Fonts are self-hosted via `@fontsource/space-grotesk` (`--font-display`, reserved for Dominik's quotes: the Start-page `Quote` and the About-page `.intro-quote` plus the name heading above it, both quotes with the big pink “ mark; weights 500/700 only), `@fontsource/lexend` (`--font-body`, everything else incl. headings, buttons and labels), `@fontsource/jetbrains-mono` (`--font-mono`) and `@fontsource/fredoka` (`--font-brand`, the header logo), imported in `src/styles/fonts.css`, not loaded from Google's CDN — deliberate GDPR choice for a German site (avoids leaking visitor IPs to Google). Don't reintroduce a `fonts.googleapis.com`/`fonts.gstatic.com` `<link>`. All four are SIL Open Font License 1.1 and credited in the Impressum's "Schriftarten" section — any new font must be OFL (or similarly free) and added to that credit list.

## Astro syntax gotchas hit during this build

- **`<iframe>` children are not parsed as markup** by Astro's compiler (and modern browsers ignore iframe fallback content anyway) — putting JSX-like children inside `<iframe>...</iframe>` breaks the surrounding fragment's parsing. Self-close it (`<iframe src={...} />`) instead.
- SVG child elements (`<path>`, etc.) must be self-closing (`<path ... />`); a non-self-closed `<path ...></path>` broke the astro-to-tsx transform for everything after it in the same file.

## Open TODOs

- **Licenses for the roomie repository** (needed before the Bauen page links to the build files): pick an open-hardware license for the PCB/enclosure files (CERN-OHL-P, -W or -S) and a software license for firmware and the roomie assistant (e.g. MIT, Apache-2.0 or GPL-3.0), add the `LICENSE` files to the GitHub repo, and name/link the licenses on the Bauen page. Both license families include the warranty disclaimer the build files need.
- **Optional: split the Kurzanleitung comic** (Canva, done by the site owner; the single comic is liked and stays for now — since v5 it labels its own parts "Für Bauer"/"Für Alle"): it mixes setup (steps 1–6: build, roomie assistant, `roomie.setup` hotspot, `192.168.4.1`, WiFi form), which needs technical basics, with operation (button row and LED meanings), which is for everyone. Split it into an "Einrichten" part, shown on the Bauen page at the "roomie einrichten" step, and a "Bedienen" part that stays on the Start page. Then point the "Quatschen" card in `AudienceCards.astro` (currently the whole guide via `/#guide-heading`) at the Bedienen part.
- **Captive portal for setup** (firmware, roomie repo, not this site): have the `roomie.setup` hotspot open the WiFi form automatically instead of making users type `192.168.4.1`. This is the biggest barrier in setup; once it's in, update the setup wording on the Bauen page and in the comic.

## Deployment

Hosted on deploybase.eu (EU infrastructure, connected to this GitHub repo) — minimal visitor data collection (IP in server logs only, 30-day retention, no third-party analytics/cookies), relevant when writing the real Datenschutzerklärung.
