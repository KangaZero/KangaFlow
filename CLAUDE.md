# KangaFlow — Working Rules

> [!IMPORTANT]
> **Human review needed.** This file is AI-generated prose and has not yet been
> confirmed by a human. Once reviewed, remove this notice (see AI_POLICY.md).

Next.js 16 (App Router) · React 19 · Tailwind v4 · shadcn ("radix-mira") ·
static export to GitHub Pages under `/KangaFlow`.

## Non-negotiables

1. **One source of truth.** Each concept lives in exactly one place and is
   derived elsewhere: themes → `lib/themes.ts` (tuple → `Theme` union), locales →
   `lib/i18n` (`Locale`, dictionaries), WMO/weather → `lib/weather.ts`
   (incl. `TEMPERATURE_BANDS`; CSS maps band → colour via `data-temp`),
   desktop skins → `ENV_SKINS` in `components/niri/settings.ts` (`kangaflow`
   is the default, `simple` the plain glass look). Add a value once; let
   types/lists/validation/i18n keys (`` `…skins.${skin}` ``) derive from it.

2. **Web-verify everything external.** Never trust memory for versions, API
   shapes, or syntax. Check the upstream schema / release page / official docs
   before using an API or pinning a version. No hallucinated, deprecated, or
   legacy code — latest **stable** and modern practice only.

2a. **Modern platform first (Baseline).** Before writing HTML/CSS/client JS,
run the `modern-web-guidance` skill (search → retrieve) and follow it.

- Baseline **Widely available** features need no fallback; **Newly
     available** ones need the guide's fallback (or a feature-detected
  graceful degradation).
- **CSS before JS.** Use what the platform does natively: `:has()`,
  container/style queries, `@starting-style` + `transition-behavior:
     allow-discrete`, view transitions, scroll-driven animations
  (`animation-timeline`), anchor positioning, `sibling-index()`. No JS
  scroll/resize listeners to drive animation. Motion (or awaited Web
  Animations) only for what CSS cannot express — staged, interruptible,
  gesture-driven sequences.
- Animate compositor-friendly properties (`opacity`, individual
  `translate`/`scale`/`rotate`); respect reduced motion per element (the
  site's `animationPref` + OS setting), never a global 0.01ms override.
- `color-mix()` with a neutral (white/black/transparent/greys) uses
  `in oklab`, never `in oklch` (Chromium powerless-hue bug tints it red).
  It bites even with `oklch()` tokens: the build rewrites them as `lab()`,
  and Chromium gives any converted colour with chroma < 0.02 hue `none`,
  painted as 0° (crbug 565837690). The slabs went pink/red this way.
- Modern React 19 / TS too: `useEffectEvent` for effect callbacks that must
  read fresh props without re-running the effect, `use()` for context,
  `<ViewTransition>`, `as const satisfies`.
- **Suggest libraries when they earn it.** If a well-known, actively
  maintained (released within the last year) library beats hand-rolling,
  propose it with the trade-off; do not add it unasked.

3. **Strict TypeScript, no escape hatches.** `any` is banned (Biome errors on
   it); use `unknown` + narrowing as a last resort. Prefer literal-string
   unions, generics, and custom type helpers. `tsconfig` runs
   `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
   `noFallthroughCasesInSwitch` — write code that satisfies them.

   **Type as narrowly as the value actually is.** The rule above kept being
   satisfied by code that was still loose, so, concretely:
   - **Never `string` where a literal union exists.** `route: string` let a page
     name a route that does not exist; `PageRoute` does not. Same for `locale:
     string` vs `Locale`.
   - **Derive, never re-list.** A second spelling of a set is a second thing to
     forget: `AppPath` is `` `/${Locale}/${PageSegment}` `` built from `PAGE`,
     not a hand-written union that has to be widened whenever a page is added.
   - **`as const satisfies` over a trailing `as` cast.** `satisfies` enforces
     the shape AND keeps every value literal; a cast throws the literals away
     and asserts a shape nobody checked.
   - **Parameterise over keys.** A descriptor whose `execute` takes
     `Record<string, unknown>` will accept a misspelled destructure forever.
     Give it `<K extends string>` so the declared keys, the `required` list and
     the destructure are one thing.
   - **But do not type a value you have not validated.** Arguments arriving
     from a model, the network or `localStorage` are `unknown`, and the runtime
     guard is the real check. Typing them as `string` is a claim the compiler
     cannot back, and it makes the guard look redundant enough to delete.

   A type is only strict if breaking it fails the build — when you tighten one,
   mutate a call site and confirm `just typecheck` actually reds.

4. **No hardcoded UI labels.** Every user-visible string goes through i18n
   (`t` / `useLocale().translate`) with keys in BOTH `en` and `ja` (JA authored,
   not machine-guessed). Adding a key to `en` and omitting it in `ja` fails the
   `Widen` `satisfies` check.

5. **Always test.** Pure logic gets a Vitest unit test (i18n `t`, weather
   helpers, achievements reducer, locale/theme helpers). `just test`.

6. **Three-agent cell per task.** Implementer writes; checker runs
   `just lint && just typecheck && just test && just build` + browser checks via
   chrome-devtools MCP; supervisor web-verifies external facts and signs off.

## Toolchain (verified facts — do not regress)

- **Biome 2.6.11 only** (exact-pinned in `package.json`; the flake ships no
  Biome, so npm is the single source). No ESLint/Prettier. One binary for the
  git hook, CI, and `just` — run from `node_modules/.bin/biome`. On a bump, run
  `biome migrate --write` so `biome.json`'s `$schema` matches, then
  `just fix` (patch releases change formatter output). Strictness = `rules.preset: "recommended"` +
  `nursery.preset: "recommended"` + `linter.domains` all +
  `useTailwindSortedClasses` (error; class fns in top-level `tailwind`).
  `noUnresolvedImports` / `useImportExtensions` are OFF (they live in
  `correctness`), and Tailwind v4 needs `css.parser.tailwindDirectives: true`.
  2.6 also formats/lints Markdown, HTML, YAML and SVG — `pnpm-lock.yaml` and
  `.playwright-mcp` are excluded in `files.includes`.
- **TypeScript 7** (Go-native `tsc`) from `node_modules`. **Next 16.5** stable
  runs the project-local `tsc` CLI by default (`experimental.useTypeScriptCli`
  defaults on — do not set it to `false`). Next 16.2 crashes on TS7.
- **Node 26**, **pnpm 12** (version from `packageManager`, matches nixpkgs),
  **just**. `nodejs_26` in the flake; matches CI. pnpm 12 is a native binary:
  a pnpm 11 install cannot self-switch to it (runs the ELF through node and
  crashes) — use the flake's pnpm (`nix develop`).
- **pnpm `minimumReleaseAge`** holds back releases younger than a day. Never
  add a `minimumReleaseAgeExclude` entry (pnpm writes one on an explicit
  `pnpm add pkg@<too-new>`) — wait for the release to age in.
- **Pending bump:** `@types/three` → `^0.188.0` to match `three` 0.188
  (published 2026-12-21T18:35Z; installable after 2026-12-22T18:35Z). Remove
  this line once done.
- Imports use the `@/` alias, **extensionless**, no relative `./`.

## Static-export constraints

- `output: "export"` → no server, **no middleware/`proxy`**. i18n routing is
  client-side: `app/[lang]` with `generateStaticParams` (en/ja) +
  `dynamicParams = false`; root `/` client-redirects. Anything needing a request
  is fetched client-side (e.g. weather via Open-Meteo).
- `basePath`/`assetPrefix` `/KangaFlow` in prod; `public/.nojekyll`;
  `images.unoptimized`; `trailingSlash`.

## UI

- Prefer **animate-ui** (`@animate-ui` shadcn registry) for animated components;
  **Motion** (not GSAP) for bespoke animation. shadcn primitives otherwise.
- Loading: shadcn `Skeleton` for content-shaped placeholders (weather box);
  animate-ui spinner only for generic Suspense fallbacks.
- **Cursor:** never a bare keyword. Write `cursor: var(--cursor-<kw>)` /
  `cursor-(--cursor-<kw>)`; `globals.css` defines each token as its keyword
  (the System setting) and the orb cursor (`components/orb-cursor.tsx`,
  images from `lib/cursor.ts`) redefines them. `lib/cursor-usage.test.ts`
  fails on a bare keyword, an unknown token or a missing definition.
- Rarity/theme/status colours → CSS custom-property tokens in `globals.css`,
  never inline hex (and no inline `style` colour when a `data-*` attribute +
  CSS can carry the state).
- **Contrast is checked per theme, on the real background.** Text drawn
  straight on the theme scene (light = blue sky) uses
  `--scene-muted-foreground`, not `--muted-foreground` (2.2:1 on the sky).
  axe skips text over gradients/images ("incomplete"), so pixel-sample those
  too; AA = 4.5:1 text, 3:1 large text/UI.
- **Sound:** app effects go through `playSfx` / `gatedSharedAudio` (Sound
  effects setting + first gesture). Instruments the user plays (the piano)
  use `getSharedAudio` directly and always sound; their own volume is the
  off switch. The title-screen waltz (`useIntroMusic`) also plays through
  `getSharedAudio` directly (no gesture gate or rate limit), but its mute IS
  the Sound effects setting: the ♪ keycap and Settings → Sound effects are one
  switch, and the title screen's buttons use `playSfx` like the pause menu.
  That is why Sound effects defaults to ON (`DEFAULT_SOUND_EFFECTS`): off
  would silence the waltz for every new visitor.

## AI policy (see AI_POLICY.md)

AI-generated prose (comments/docs) carries a `Human review needed` marker until
a human confirms it (then delete the marker). `just review` / `just review-count`
track the backlog. Commits disclose assistance with an
`Assisted-by: Claude Code (<model>)` trailer. Code substance must be human work.

## Deploy

`just verify` (lint + typecheck + test + build) must be green. `just push`
verifies then pushes; GitHub Actions builds + deploys to Pages. Repo runs under
the personal `KangaZero` identity (set repo-local, not global).
