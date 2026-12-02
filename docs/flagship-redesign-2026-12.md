# NUXY flagship redesign (2026-12) — implementation tracker

Owner brief: pasted "NUXY AUTOMATION — DEFINITIVE FLAGSHIP WEBSITE REDESIGN" (2026-12-01). Autonomous; GetLayers is the
only MCP; Studio ceiling 2,000 credits (200 reserved); no production deploy without the owner's yes.
Resume from this file after a context compaction. Report, screenshots and signed-URL material live outside git in
`D:\Work\Business\Nuxy-Flagship-2026-12\`.

## Where things are
- Worktree `C:\Users\power\Freelance-flagship`, branch `flagship-redesign-2026-12` from origin/master `c2d3d8f`.
- Rollback point: local tag `rollback/pre-flagship-2026-12-01` (= c2d3d8f). Live site = Pages repo tree of eeaa7c3.
- Untouched on purpose: `C:\Users\power\Freelance-premium` (uncommitted 11-28 premium mock-up, not ours to overwrite).
- Studio ledger: `docs/flagship/studio-credit-ledger.json`. GetLayers state: `getlayers.json` (this site's root).

## Phase status
| Phase | State | Notes |
|---|---|---|
| 0 audit | done | Astro 7.4.7 static, GitHub Pages, CSP meta (hashed scripts only, `img-src 'self' data:`, no workers from blob), prices only in `src/data/services.ts`, tests pin prices/order/wording. |
| 1 GetLayers discovery | done | see "GetLayers" below. Materialize/source/Scene Lab quota EXHAUSTED (50 per 5 days, spent by earlier sessions). Free paths used: plan, search, explore, palettes, fonts, compositions, tools, tool_look, generation_models. |
| 2 direction | done | Relay style committed (see below). |
| 3 Studio | done | 2 paid outputs, 100 credits charged of the 2,000 cap (reserve 200 untouched): S1 still 5, V1 clip 95. Ledger reconciled. |
| 4-6 build | done | relay tokens in Base.astro; home rebuilt around the intelligence core; 12 workbench placements (table below); inner pages inherit the tokens. |
| 7-9 perf / review / verify | done 2026-12-01; deploy waits on the owner | Final build: Lighthouse (lab) P97-100 mobile, P100 desktop, A/BP/SEO 100; axe 0 violations (24 page-widths) and every undecided contrast check measured from pixels, none under AA; 193 tests + billing 18 + visual 25 pass (one at a time); 84 review shots clean; critique done (items 32-37). Full results: `D:\Work\Business\Nuxy-Flagship-2026-12\REPORT.md` |

## GetLayers decisions
- Directions compared (library, free previews): A `relay` template + style (workflow-automation "precise instrument",
  one light stream threading the page); B `vexon` (dot sphere bursting into a blue particle halo); C `neural-monitor`
  (particle brain scanned region by region); also read: `cortex`, `vesper`, `negantropy`, `helion`.
  Chosen: **A, relay-style**, re-themed: its "move the lime and the two frosts" rule applied so the action colour is
  platinum (the logo's chrome) and the signal light is NUXY ice blue. Why: it is the only style written for automation
  businesses; black + white alphas + one light stream matches the owner's 11-13 palette roles (Obsidian, Platinum text,
  Electric Blue / Ice Cyan as light) and the metallic logo, and it refuses glass-card SaaS clichés.
- Rejected: vexon (reads as generic AI blue glow), neural-monitor (brain cliché), artefakt (already the Halvane demo's
  identity), negantropy (warm amber/violet clashes with the blue-chrome logo).
- Type (relay's system): Inter (voice, already self-hosted), Fragment Mono (prices, readouts), Instrument Serif italic
  (one word per title). Self-hosted woff2 only (CSP `font-src 'self'`).
- Workbenches (all 12, free tool_look prompts, specs saved in D:/Work/Business/Nuxy-Flagship-2026-12/getlayers/):

| Workbench (preset) | Where | How it was built | Deviation from the prompt, and why |
|---|---|---|---|
| Particle Forms (nebula → synapse → ribbon) | home hero | engine + worker verbatim, 3 archetypes merged in generators.js | host only: state buttons, pause, cursor tilt, tiered count (160k/70k/22k) |
| Refract (fluted) | home, website levels | GLSL verbatim, uniforms as listed | none (clip re-encoded to 1024×576: 540 px rows came out green on D3D decode) |
| Liquid Colour (aurora:au6 Ice dome) | home, closing CTA | mountGradient verbatim, recipe exact | Motion "Reduced" choice sets speed 0; top/bottom faded into black by a CSS mask |
| Custom Cursors (dot-ring) | every page | vanilla, values exact | none |
| Text Animations (blur-in) | h1/h2 below the first screen | vanilla port of the React spring (tension 200, friction 24, 25 ms) | no React on the site; first-screen headings (LCP) are not animated; per-letter ink slices keep the gradient |
| Shader Backgrounds (gradient-graphite) | inner pages, top (not on /websites/, /automation/, /website-security/, whose hero clip is the background, nor on the quote and plan forms) | shader verbatim, 90 uniforms generated from the prompt | int switches compiled as constants of the same value (specialise.ts): the verbatim compile crashed pages on Windows/D3D and SwiftShader; ASCII atlas is a 1×1 placeholder (ASCII off); shown at 20 % opacity, skipped on software GPUs |
| ASCII Studio (blueprint) | /automation/ #how-it-fits | written to the spec (state pass + render pass) | tuned in the tool (`getlayers_tool_look` settings exposure 1.8, gamma 0.75; cellSize 40 for the fill size); redraws the page's own hero loop file (`follow`), so the page loads one clip |
| Orb Studio (deep-field-cyan-01) | /automation/ #voice | orbloom 0.1.0, theme exact | canvas is decorative with a visible caption instead of aria-label "Voice activity" (no live audio here) |
| Image Motion (card-tunnel) | /portfolio/ #concepts | template verbatim, host exact | slots hold the 5 concept-demo screenshots |
| Dither Art (Toxic Grid / Warp Grid) | /handover/ #delivery | engine verbatim | colours via its own keys; mount takes overrides + still flag |
| SVG to 3D (ring) | /about/ values | written to the spec | three 0.181 not 0.158 (one three per site); zoom off, one finger scrolls |
| Holographic Cloth (iceChrome) | /creative-studio/ "How a Video Gets Made" | written to the spec (cloth sim, baked drape, every shader injection); r185 lighting chunks + DFG table generated from three@0.185.0 by script | three 0.181 with the r185 pieces ported as the spec's port notes say; output shader's 3 uniform lines moved above the curve that uses them (it did not compile as given); artwork = Studio still S1 centred on the 2:3 sheet; bump map shipped at the 512 px the engine reads (18 KB, original 2.2 MB kept with the report); DOF (off in the preset) and "poke" (a workbench button) left out |

## Fix list (open → fixed)
1. Hero title broke into five lines with "Time." alone (1440) → each statement its own balanced block. FIXED
2. Refract pane: green stripe on its top edge → GPU video decode of 540 px rows; loop re-encoded at 1024×576 (also smaller: 373/336 KB). FIXED
3. Aurora band had hard navy edges → CSS mask fades it in and out of black. FIXED
4. Inner pages crashed the tab after 30-60 s (graphite shader compile blocked on D3D/SwiftShader) → specialised ints + non-blocking compile (KHR_parallel_shader_compile, 8 s give-up). FIXED (measured: 302 ms compile, off the main thread)
5. White text on the new platinum button colour in 13 components → button ink is black. FIXED
6. Old navy surfaces hard-coded (AutomationCore, CinematicLoop toggle, case-study border) → new black surfaces. FIXED
7. Blur-in would have hidden the LCP title → first-screen headings are never animated. FIXED
8. Clipped gradient ink painted letters before they faded in → .blur-run turns the heading ink off while letters carry slices. FIXED
9. ASCII field reads dim (dark source clip) → tuned in the tool itself (item 25). FIXED

From the web-interface review (pinned Vercel guidelines, 2026-12-01), all checked in GPU Chrome afterwards:
10. Hero stage line was a live region rewritten by the 8 s auto-cycle (a screen reader heard it every 8 s) → only a stage the visitor picks is announced (sr-only status). FIXED
11. Hero field kept drifting under reduced motion (the look only slows to 0.12) → it holds still; a picked stage lands in one frame. FIXED (two frames 1.5 s apart identical)
12. Looping visuals had no pause, stop or hide (WCAG 2.2.2) → shared "Pause motion" button (44 px) on Refract, ASCII, Orb, Corridor, Dither, Ring (stage.ts re-mounts the still version). FIXED (6 of 6 toggle and resume)
13. An effect whose context was lost on teardown never came back (scroll away and back, Pause, Motion change) → each mount gets a fresh canvas (freshCanvas). FIXED (Refract, hero, Ring, ASCII, graphite redraw after scrolling back)
14. Headings split into letters could be read letter by letter (VoiceOver) → while split: aria-label with the heading's own text, letters aria-hidden; both removed when they land. FIXED
15. Ring showed an empty square on the low tier → a poster rendered by the same code on the real GPU (8 KB). FIXED
16. Corridor box empty without JavaScript or on an image error → the first screenshot stands in. FIXED
17. Orb's CSS float ignored the "light" motion level → follows the still state. FIXED
18. Loops off screen and the cursor at rest still woke every frame → no frame is requested then. FIXED
19. Pause toggles said both "pressed" and a changed label → label only ("Pause motion" / "Play motion"). FIXED

From the full test run and the phase 8 review shots (84 page-widths, GPU Chrome):
20. The media test failed on the new `/media/flagship` folder → the test now lists that folder's six files exactly; the unused `mobius-poster.webp` was deleted. FIXED
21. The quote form loaded 5 script files instead of 1 (the cinematic test guards it: each extra file cost about 150 ms of LCP): stage.ts imported motion.ts, Base's merged script outgrew the inline limit, and the graphite field ran on the form → stage.ts reads `<html data-motion>` like every other component; Base keeps three small inlined blocks; no graphite field on /contact/ or the plan sign-up. FIXED (cinematic 11 pass)
22. The Holocloth caption said "not client work", which the Creative Studio honesty test forbids as a phrase → "An illustration made for this page." FIXED
23. "Time." still stood alone under reduced motion: an old `.hero h1 span { display: block }` rule from before the redesign also matched the serif word → removed (item 1's rule already does its job). FIXED
24. Page error "reading 'isReady'" (/creative-studio/, 375) when the cloth was scrolled past while its shader compiled: three's compileAsync kept polling a program that dispose had freed → dispose waits for a pending compile. FIXED (8 scroll-throughs mid-compile at 375 and 1440, motion on and off: no error, the cloth draws after)
25. ASCII marks too dim and too small → `getlayers_tool_look` (ascii_studio, blueprint) with settings exposure 1.8, gamma 0.75 (applied, nothing ignored); cellSize 40, because as a fill the spec scales cells by min(backing)/1080 and the preset's 18 gave 6 px marks in a 480 px box. FIXED
26. The About page's tagline logo sat on a navy rectangle: the file's own panel (#080d17) matched the old navy page, not the new black → shown as a plate in its own colour (padding, hairline, rounded corners); the logo file is unchanged. FIXED
27. The platinum button painted only a gradient: with no solid colour under it the black ink had no guaranteed background (and the cinematic contrast test read it as words over the backdrop video) → solid platinum #E4E7EA under the gradient. FIXED
28. /automation/ fetched two clips on a desktop's first screen (its hero loop and the ASCII field's own clip, +336 KB; the cinematic test holds each page to one) → the ASCII field redraws the file the hero loop chose (its picture, glass nodes wired into one network, fits "Five Parts, One System"); on a data saver it holds the poster. Verified: one video file at 1440 and 390, field drawn at 1440 (the section is desktop-only by an earlier decision). FIXED
29. The graphite field ran under the opaque hero clips of /websites/, /automation/ and /website-security/ (hidden, still costing the GPU, and a black frame of the clip no longer left the page as it was) → no field on those three pages. FIXED (cinematic with the test-pattern build: 21 pass, 0 fail, 0 skipped)
From the performance and security pass (Lighthouse lab runs, simulated phone throttle; 2026-12-01):
30. Home on a throttled phone scored P73 with 1,420 ms of blocked main thread (TBT): three separate WebGL probes each
    made a context (about 0.8 s at the throttle), three.js checked every shader synchronously in production, the
    particle engine compiled its shaders on its first frame, and the effects started before the first screen was
    shown → one shared probe (`stage.ts`), shader checks in development only, the engine's `warm()` compiles off the
    main thread (`compileAsync`), and no effect observes or starts before `settled()` (load + the browser's
    largest-paint report, capped at 1.5 s); Refract's probe moved inside its mount. A first try (load + one frame)
    pushed LCP to 3.1-3.7 s and was replaced. FIXED (home P97, TBT 170 ms, LCP 2.2 s unchanged; /automation/ P92 →
    P98; /creative-studio/ P85 → P100; /pricing/ P90 → P100; every page A100 BP100 SEO100; folders `qa/lighthouse`
    and `qa/lighthouse-final`)
31. `tools/security-check.mjs` audit fails on `portfolio/stream-community-bot` (`ws`, high): a package outside this
    redesign (unchanged since 2026-10-28; no diff against the rollback tag) → reported to the owner, not changed here.
    The site's own audit: 0 findings. OWNER'S CALL
From the advisory Impeccable critique (one round, 2026-12-01: design review + detector, two agents; report in
`D:\Work\Business\Nuxy-Flagship-2026-12\REPORT.md`). No P0 or P1; the one correction pass fixed the faults of function
and WCAG among its findings, and the rest is listed there as deferred:
32. Phone hero: the stage line (13 px mono) sat on moving particle trails (no dependable contrast, WCAG 1.4.3) → under
    1100px the line and the buttons sit on their own black band under the canvas (`--core-band`, 184px on phones, 128px
    from 600px); the canvas is sized from its own box. FIXED (390, 430, 768, 1024: the line's top is below the canvas's
    bottom; buffer = box size; 1440 unchanged)
33. Headings sat blank before their blur-in ran: they were split into hidden letters 40% below the screen and only played
    12% above the bottom edge, so a busy main thread (an effect starting next door) held them blank up to 2.4 s → split
    on the frame the letters start; a heading the visitor already sees in full is left alone; letters follow wall-clock
    time, so after a held-up frame the heading lands at once; nothing plays while the page loads (any heading on the
    first screen is painted as it is; a first try that played a heading just below the fold during load raised /pricing/
    phone TBT to 157-308 ms; A/B with Lighthouse, 3 runs each: 36-71 ms before, 44-88 ms after). The preset's values
    are unchanged. FIXED (Assessment A's probe,
    390, fling scroll: home closing title at normal CPU 0.5 s → 0 s blank and landed 2.7 s → 1.0 s; the others 0-0.65 s
    at normal and 4x-slowed CPU, which is the preset's own 25 ms letter stagger). Left: /automation/ "AI Voice Receptionist" can still sit up to 1.9 s on a fling
    straight to it, because orbloom 0.1.0 compiles its shaders synchronously as the orb starts beside it (a library
    change, deferred P2)
34. The Refract caption told phone visitors to "Move the pointer over it" → the instruction is a separate hint, shown
    only where a pointer can hover. FIXED (hidden at 390/430/768 touch, shown at 1024/1440 mouse)
From the final verification round (2026-12-01):
35. The film titles over the /creative-studio/ reel stills (older than the redesign, decorative and hidden from screen
    readers) measured 3.15:1 and 4.21:1 at 390 against the bright parts of the stills: their scrim was the old navy and
    faded out inside the label band → a black scrim, dark through the whole band. FIXED (worst 14.06:1 after)
36. The visual test never finished /automation/ at 390: its wait read the zero-size box of a lazy image inside the
    desktop-only ASCII section as "on screen", and that image never loads on a phone (as intended) → the wait skips
    images that have no box. FIXED (25 baselines recorded from the final build and looked at)
37. The visual test was flaky at the fold: effects start only after the first paint, and the shot was taken without
    waiting, so /automation/ and /about/ at 1440 caught the ASCII field and the ring drawn on one run and as their still
    pictures on the next (2,274 and 3,033 pixels) → `whenNear` marks the effects it starts (`data-near`) and the test
    waits until each one on screen is live or has fallen back. FIXED (baselines recorded again; results in REPORT.md)
Owner's answers, 2026-12-01 ("Yes for number 2 the Intelligence core should be on the first screen, you can decide on
question 3. Keep the stuff in question 4, and Yes do number 5"); deploy is still waiting on the owner:
38. The core on a phone's first screen (question 2) → below 600px the core leads, above the copy (the page's order
    is unchanged: readers and keyboards meet the headline first). Its picture is clamp(170px, 100svh − 470px,
    300px) tall over a 132px control band, so the headline stays whole on screen. Measured: core 64-366px and h1 to
    636px on 320×640; core 64-393px and h1 to 646px on 375×667; core 64-496px and h1 to 749px on 390×844. A landscape tablet (900-1099px) now takes the
    side-by-side hero: stacked, its core began at 695px on 1024×768. DONE
39. The stage buttons (question 3, left to me) → kept as buttons: on a phone they are the only way to play with the
    core, and they tell the service's story. They are now one segmented control: one track, the shown stage lit, so
    they read as a switch for the picture, not as links to three pages. Where the core is 600px or narrower
    (measured on the core itself, a container query), the line and an icon-only pause share one row, the track
    fills the next, and the picture stops above both, so no word sits on a particle (item 32). DONE
40. One serif word on the inner pages' titles (question 5) → 157 more display titles (h1/h2 at 24px and up; 183 on 27
    brand pages in the build, counting home's and those that had one). The titles written in the pages were changed
    in place (102 in the source); the ones built from data go through `components/Ser.astro`. Left plain on
    purpose:
    - the client's name "Chrysfadezzz" (their brand);
    - the one-word titles "Features" and "Technology" (all-serif would lose the contrast);
    - small labels and card headings under 24px;
    - the `/docs/` and legal pages (reading pages);
    - the made-up demo businesses (their own type).
    DONE
41. Found on the way: on a 320px phone the eyebrow's dot sat alone on its line → the words wrap beside it.
    A hyphenated serif word ("Made-Up", "Follow-Up") could break at its hyphen → `.ser.nowrap` is global. FIXED
Question 4: the ring, dither and cloth figures stay, and the ring keeps its tint (owner).
42. Found while checking: a narrow core's still picture stopped above the control band like the live picture did, so
    the first screen showed an empty black band until the core started (and for good without WebGL) → only the live
    canvas stops above the band; the still fills the core until the controls cover it. FIXED
43. Found while checking: the visual test failed about one run in six on /website-security/ at 390px. The two
    frosted buttons' labels came out a shade heavier, on loads that were otherwise identical (same layout, no
    animation, fonts loaded). 14 loads in one browser: the first load drew them differently; the 13 after it matched.
    Chrome's first drawing, not the page → the test takes one fresh load before it fails, and logs every retake with
    both counts. A real change still fails both loads (checked: a red block painted on a saved picture failed
    42,471 then 42,471 pixels). Run alone, 6 of 8 runs were retaken and passed; two full runs had 0 retakes. FIXED
44. Measured, not a fault: /automation/ phone Lighthouse TBT ranged 40-410 ms over 10 runs, against 70 ms in the
    single r4 run. The same page with every serif span taken out ranged 40-410 ms too (A/B, 3 runs each, alternating).
    So this is run-to-run noise on this PC, not this round's change. LCP stays 2.2 s.
Deploy (owner 2026-12-02: "yes please go ahead push commit and deploy"):
45. The live Pages repo was at 42fcf05, not eeaa7c3. On 2026-11-27 a Codex session had published the consultation
    booking page `/book/` straight to the Pages repo, so it was never in nuxy-business. Apart from that page the
    Pages repo equalled this branch's starting point. → `src/pages/book/index.astro` is carried over byte for byte,
    so the deploy keeps the live booking page and the source repo now matches the live site. The page had never run
    this repo's checks; three tests are adjusted narrowly:
    - the page count (69 + case studies);
    - the pages test answers the page's availability request with no open times (test data, nothing sent);
    - the calendar-link test leaves out NUXY's own booking.
    The sitemap now leaves out `/book/`, which is noindex, like the thank-you page. OPEN for the owner: the
    privacy section names only the contact form and email, not the booking page's name and email. The wording is
    the owner's to approve; until then `tests/site.test.mjs` reports it as a todo.
46. LIVE 2026-12-02 ~01:10 CST.
    - Source: nuxy-business master c2d3d8f..7e21e8b (fast-forward), branch `flagship-redesign-2026-12` pushed.
      Before the push: the full suite on the final tree (193 pass + 18 billing, 1 todo), and the secret scan clean.
    - Clean build: a git archive of 7e21e8b (`npm ci`, 70 pages). Every HTML, JS and CSS file was identical to the
      tested build; 10 `public/` text files differed only by CR line ends.
    - Live: Pages main 42fcf05..ac3ff79, run 46829054534 success. All 1,009 files in the Pages tree have the same
      blob hashes as 7e21e8b:portfolio/site (no CRLF rewrite).
    - Live checks:
      - 857 of 857 built files byte-identical on https://nuxyautomation.com;
      - 69 pages × 390 and 1440 (138), with the visit counter answered locally: 0 console, CSP or 4xx errors, no
        overflow, one h1 each;
      - `tools/check-site-headers.mjs`: all checks passed;
      - the home core live on a real GPU at 390 and 1440 (`is-live`, canvas drawn);
      - `/book/` on the real domain: 334 open times, form shown, no errors.
    - Not done: a live quote-form send. It would reach the real inbox. The form's code is byte-identical to the
      tested build, where contact-form passes 30 of 30 against a stand-in service.
    - Rollback: in the Pages repo, commit the tree of 42fcf05 on top of main; in nuxy-business, revert 7e21e8b.
Verified, not a fault: axe-core leaves about 1,390 colour-contrast checks undecided across the 12 pages at 390 and
1440 (text on gradients, over images and canvases, under other layers). Each was measured from pixels: the page shot
with and without the node's text, the background taken under the letters only, the ink's least favourable colour
against the least favourable 2% of that background. After item 35, none is below WCAG AA (script and crops in
`D:\Work\Business\Nuxy-Flagship-2026-12\qa\contrast-px*`).
Not a fault: the editor can show type errors in `holocloth.ts`. It uses its own downloaded `@types/three` (TypeScript
cache) over this project's `src/lib/getlayers/three.d.ts`; the project has no `@types/three` and the build (esbuild)
does not type-check.
Not a fault: full-page captures of /automation/ show blank sections (its `content-visibility: auto`, older than the redesign); the page's own `data-full-layout` switch draws them, and viewport shots show them drawn.
