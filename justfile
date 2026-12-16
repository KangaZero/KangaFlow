# [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
# KangaFlow task runner. One Biome (node_modules) drives hook, CI, and just.
# Run `just` with no args to list recipes.

_default:
    @just --list

# Start the Next.js dev server.
dev:
    pnpm dev

# Production static export into ./out.
build:
    pnpm build

# Auto-fix + format everything (Biome, writes in place).
fix:
    pnpm exec biome check --write .

# Lint + format check, no writes (what CI runs).
lint:
    pnpm exec biome ci .

# Type-check with the native TypeScript 7 compiler, via the package.json
# script so CI and just share one command. It runs `next typegen` first:
# PageProps/LayoutProps are globals generated into .next/types, absent on a
# clean checkout (CI), so a bare `tsc` reds there. `--incremental false`:
# tsconfig's `incremental: true` (for next's builds) makes a plain `--noEmit`
# trust tsconfig.tsbuildinfo, and TS7 then missed errors in files that depend
# on a changed type (a false green). CI starts clean, so this only bit locally.
typecheck:
    pnpm typecheck

# Run the test suite once (non-watch).
test:
    pnpm exec vitest run

# Regenerate the title screen's live-score data (lib/intro/melody.ts) from
# the arrangement (scripts/intro-music/paraphrase.mjs).
melody:
    node scripts/intro-music/melody.mjs

# Regenerate the vendored Tokyo ward geometry (lib/tokyo-map-data.ts).
map-data:
    node scripts/build-tokyo-map.mjs

# Regenerate the blur-up image placeholders (lib/image-placeholders.ts).
# Needs ffmpeg from the flake's dev shell; commit the generated file.
placeholders:
    node scripts/build-image-placeholders.mjs

# Refresh the live numbers on the project cards (commits, languages, PRs).
# Needs a token for code search: GITHUB_TOKEN=$(gh auth token) just stats
stats:
    node scripts/build-github-stats.mjs

# Full gate: everything CI runs, in the same order.
verify: lint typecheck test build

# List files still carrying a "Human review needed" marker (see AI_POLICY.md).
review:
    bash scripts/review-markers.sh

# Print just the count of files still pending human review.
review-count:
    @bash scripts/review-markers.sh --count

# Serve ./out exactly as GitHub Pages will (under the /KangaFlow basePath).
# Visit http://localhost:8000/KangaFlow/
preview: build
    rm -rf .preview
    mkdir -p .preview
    ln -sfn ../out .preview/KangaFlow
    @echo "Preview: http://localhost:8000/KangaFlow/"
    python3 -m http.server 8000 --directory .preview

# Capture a headless screenshot into assets/ for the README.
# Usage: just screenshot [page] [name] [base]
#   just screenshot en/achievements achievements
#   just screenshot en home http://localhost:3000   # capture the dev server
screenshot page="en" name="screenshot" base="https://kangazero.github.io/KangaFlow":
    @mkdir -p assets
    nix run nixpkgs#chromium -- --headless=new --no-sandbox --disable-gpu \
      --hide-scrollbars --force-device-scale-factor=2 --window-size=1280,820 \
      --virtual-time-budget=6000 --screenshot=assets/{{name}}.png "{{base}}/{{page}}/"
    @echo "saved assets/{{name}}.png <- {{base}}/{{page}}/"

# Remove build + preview artifacts.
clean:
    rm -rf out .next .preview

# Push; the GitHub Actions workflow deploys to Pages. No `verify` dependency:
# the pre-push hook already runs `just verify`, so depending on it here would
# run the whole gate twice.
push:
    git push

# Alias for push (deployment happens in CI).
deploy: push
