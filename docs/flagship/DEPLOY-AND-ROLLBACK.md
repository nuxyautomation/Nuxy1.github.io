# Flagship redesign: deploying and rolling back

LIVE since 2026-12-02 (owner: "yes please go ahead push commit and deploy"):
- nuxy-business master 7e21e8b;
- Pages main ac3ff79, run 46829054534.
What was done and the live checks are in the tracker (`docs/flagship-redesign-2026-12.md`, items 45-46).

## What is where
- Source: branch `flagship-redesign-2026-12` in the worktree `C:\Users\power\Freelance-flagship`, cut from
  `origin/master` at `c2d3d8f`. Uncommitted until the owner asks.
- Live site: GitHub Pages repo `nuxyautomation/Nuxy1.github.io`, branch `main`. It serves https://nuxyautomation.com.
  Before this deploy it was at `42fcf05`: `eeaa7c3` plus the `/book/` page, which a Codex session published straight
  to the Pages repo on 2026-11-27. The branch carries that page over, so nothing live is lost.
- Rollback points:
  - source: local tag `rollback/pre-flagship-2026-12-01` (= `c2d3d8f`);
  - live: the Pages tree of `42fcf05` (it has `/book/`; `eeaa7c3` does not).

## Deploy (after the owner's yes)
1. Commit the branch and merge it into `master` of `nuxyautomation/nuxy-business`. A fast-forward or merge commit,
   whichever the owner prefers. Push.
2. Build from a clean checkout of that commit:
   `cd portfolio/site && npm ci && npm run build`. It must print "70 page(s) built" (69 before `/book/`).
3. Gates, one at a time:
   - `node --test --test-concurrency=1 tests/<file>.test.mjs` for every file, run sequentially;
   - the test-pattern build first (`node scripts/cinematic-fixture.mjs`, then
     `CINEMATIC_FIXTURE=tests/fixtures/cinematic/manifest.json npx astro build` into `dist-fixture/`), or ten
     cinematic tests (the loops and the player) are skipped;
   - the billing test against a `PUBLIC_BILLING_CHECKOUT=true` build (`BILLING_DIST`, built outside the repo);
   - `node tools/secret-scan.mjs` before anything goes to GitHub (standing rule), and
     `node tools/security-check.mjs --only=secrets,audit,semgrep,guards,shell,tool-tests`. On 2026-12-01 its audit
     failed only on `portfolio/stream-community-bot` (`ws`, high), a package this redesign does not touch: the
     owner's call, not a blocker for the site.
4. Publish `dist/` to the Pages repo:
   - Clone it with `git -c core.autocrlf=false clone`. Otherwise about 200 files are rewritten as CRLF.
   - Replace everything except `.git`, and keep the Pages repo's own `CNAME` and `.nojekyll` if present.
   - A fresh clone has no git identity: set `user.name` and `user.email` locally from the last commit's noreply
     author.
   - Commit and push `main`, then watch the Pages Actions run to green.
5. Live checks:
   - every page at 1440 and 390 for console errors, overflow and the single h1;
   - the home core, Refract and Aurora;
   - each inner page's effect on a real GPU;
   - the reduced-motion version;
   - the quote form posts to the inquiry service (test data only, no real charges);
   - byte-compare a sample of `dist/` against the live files;
   - `node tools/check-site-headers.mjs` (six read-only GETs to the live site: the headers come from Cloudflare, so
     they can only be checked there; the build's own policy, the CSP tag, is unchanged in `astro.config.mjs`).

## Roll back
- Live site: in the Pages repo, commit the tree of `42fcf05` on top of `main`. Use `git read-tree` or a checkout of
  that tree, not a force-push. Push, then watch the run.
- Source: `master` back to `rollback/pre-flagship-2026-12-01` with a revert commit; history is never rewritten.
- Nothing outside the site changes in this redesign, so nothing else needs rolling back: no server, inquiry
  service, DNS, Stripe or analytics settings were touched.

## What the redesign adds to the published files
- `/_astro/*`: the effects' code, all lazy-loaded chunks. three.js was already in the build. orbloom 0.1.0 (MIT, no
  dependencies) is new.
- `/fonts/`: `fragment-mono-latin.woff2` and `instrument-serif-italic-latin.woff2`, both OFL and self-hosted.
- `/media/flagship/`:
  - the Studio clip `mobius-loop.mp4/.webm` (373/336 KB), used by the home page's Refract pane, and its still
    `mobius-still.webp` (15 KB: the hero's first frame, the Refract fallback and the Holocloth artwork);
  - `ring-poster.webp` (8 KB);
  - `holocloth/bump-scratches.jpg` (18 KB) and `holocloth/poster.webp` (8 KB).
- No new origin, script host, font host, analytics or network call. The CSP and security headers are unchanged.
