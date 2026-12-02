// The flagship redesign (2026-12): the GetLayers effects stay decoration, never block the page, never reach another
// origin, and give way to the visitor's motion settings. Runs against dist/ (npm run build first), like the others.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serveDist } from "./serve-dist.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");

let web, site, browser;
before(async () => {
  assert.ok(existsSync(join(dist, "index.html")), "run npm run build first");
  web = await serveDist(dist);
  site = web.url;
  browser = await chromium.launch({ executablePath: process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
});
after(async () => {
  await browser?.close();
  web?.close();
});

async function open(path, { width = 1440, height = 900, reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  const errors = [], outside = [], media = [];
  await context.route((url) => url.origin !== site, (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await context.addInitScript(() => document.addEventListener("securitypolicyviolation", (e) => console.error(`security policy blocked ${e.effectiveDirective}: ${e.blockedURI || "inline"}`)));
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => /\.(mp4|webm)$/.test(new URL(r.url()).pathname) && media.push(r.url()));
  await page.goto(site + path, { waitUntil: "load" });
  return { context, page, errors, outside, media };
}

// every file the build ships, as text where it is text
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
const shipped = files(dist);

test("nothing the site ships points at GetLayers or another host for its effects: every texture, clip and font is local", () => {
  const text = shipped.filter((f) => /\.(html|js|css)$/.test(f));
  const hits = text.filter((f) => /getlayers\.ai|storage\.getlayers|fonts\.(googleapis|gstatic)\.com/.test(readFileSync(f, "utf8")));
  assert.deepEqual(hits.map((f) => f.slice(dist.length)), []);
  for (const f of ["fonts/fragment-mono-latin.woff2", "fonts/instrument-serif-italic-latin.woff2", "media/flagship/mobius-loop.mp4", "media/flagship/mobius-loop.webm", "media/flagship/mobius-still.webp"]) {
    assert.ok(existsSync(join(dist, f)) && statSync(join(dist, f)).size > 1000, `${f} is shipped`);
  }
});

test("the home hero paints its words and a still at once; the core's canvas and controls are decoration until it is drawn", async () => {
  const { context, page, errors, outside } = await open("/");
  try {
    const hero = await page.$eval("[data-hero]", (h) => ({
      h1: h.querySelector("h1").textContent.replace(/\s+/g, " ").trim(),
      still: !!h.querySelector("[data-icore] img.core-still"),
      canvasHidden: h.querySelector("[data-icore] canvas").getAttribute("aria-hidden"),
      canvasTab: h.querySelector("[data-icore] canvas").tabIndex,
      words: getComputedStyle(h.querySelector("h1")).opacity,
    }));
    assert.equal(hero.h1, "Websites That Stand Out. Systems That Save You Time.");
    assert.deepEqual({ still: hero.still, canvasHidden: hero.canvasHidden, canvasTab: hero.canvasTab, words: hero.words }, { still: true, canvasHidden: "true", canvasTab: -1, words: "1" });
    // the stage buttons only appear once the core is really drawn (on a software GPU it may never be)
    const ui = await page.$eval("[data-core-ui]", (u) => ({ hidden: u.hidden, drawn: u.closest("[data-icore]").classList.contains("is-drawn") }));
    assert.equal(ui.hidden, !ui.drawn);
    assert.deepEqual(errors, []);
    assert.deepEqual(outside, []);
  } finally {
    await context.close();
  }
});

test("headings keep their exact text while they blur in, and nothing in the first screen waits to appear", async () => {
  const { context, page, errors } = await open("/");
  try {
    const before = await page.$$eval("main h2", (hs) => hs.map((h) => h.textContent));
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(300);
    const during = await page.$$eval("main h2", (hs) => hs.map((h) => h.textContent));
    assert.deepEqual(during, before, "splitting a heading into letters never changes its text");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2500);
    const after = await page.$$eval("main h2", (hs) => hs.map((h) => h.textContent));
    assert.deepEqual(after, before);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test("with reduced motion no heading is split, no clip is fetched and the cursor overlay never mounts", async () => {
  for (const path of ["/", "/automation/", "/portfolio/", "/handover/", "/about/"]) {
    const { context, page, errors, media } = await open(path, { reducedMotion: "reduce" });
    try {
      for (const y of [0.25, 0.5, 0.75, 1]) {
        await page.evaluate((y) => scrollTo(0, document.body.scrollHeight * y), y);
        await page.waitForTimeout(250);
      }
      const state = await page.evaluate(() => ({ split: document.querySelectorAll(".bl, .blur-run").length, overlay: [...document.body.children].filter((e) => e.getAttribute("aria-hidden") === "true" && getComputedStyle(e).position === "fixed" && e.style.borderRadius === "50%").length }));
      assert.deepEqual(state, { split: 0, overlay: 0 }, path);
      assert.deepEqual(media, [], `${path}: no video under reduced motion`);
      assert.deepEqual(errors, [], path);
    } finally {
      await context.close();
    }
  }
});

test("every GetLayers visual is decoration with a caption in words, and never hides the system cursor", async () => {
  for (const path of ["/", "/automation/", "/portfolio/", "/handover/", "/about/", "/creative-studio/"]) {
    const { context, page } = await open(path);
    try {
      const bad = await page.evaluate(() => {
        const out = [];
        for (const fig of document.querySelectorAll("[data-refract], [data-ascii], [data-orb-stage], [data-corridor], [data-dither], [data-ring], [data-holocloth]")) {
          const cap = fig.querySelector("figcaption")?.textContent.trim() ?? "";
          if (cap.length < 20) out.push(`${fig.className}: no caption`);
          for (const c of fig.querySelectorAll("canvas")) if (c.getAttribute("aria-hidden") !== "true") out.push(`${fig.className}: canvas is not aria-hidden`);
        }
        for (const el of document.querySelectorAll("*")) if (getComputedStyle(el).cursor === "none") out.push(`cursor:none on ${el.tagName}`);
        return out;
      });
      assert.deepEqual(bad, [], path);
    } finally {
      await context.close();
    }
  }
});

test("a page never keeps more than two live WebGL effects, and an effect scrolled far away hands its GPU memory back", async () => {
  const { context, page, errors } = await open("/");
  try {
    let most = 0;
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= height; y += 450) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(200);
      most = Math.max(most, await page.$$eval(".is-live", (els) => els.length));
    }
    assert.ok(most <= 2, `at most two live effects at once (saw ${most})`);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    assert.equal(await page.$eval("[data-icore]", (c) => c.classList.contains("is-live")), false, "the hero core is torn down far below it");
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
