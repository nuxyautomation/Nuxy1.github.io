// Site checks on the production build in dist/, no browser needed: page basics, search tags, the sitemap, demo
// labels, structured data, internal links and anchors, old one-page links, outside requests, the security policy, and
// that every Nuxy price on the pages comes from src/data/services.ts.
//
//   npm run build
//   node --test tests/site.test.mjs        (needs Node 23.6 or newer: it imports services.ts directly)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { services, plans, primary, groups, health, wants, variants, bundles, bundleMath, money as usd } from "../src/data/services.ts";
import { rules as creativeRules, usd as creativeUsd } from "../src/data/creative.ts";
import { demoSites } from "../src/data/demo-sites.ts";
import { examples } from "../src/data/examples.ts";
import { caseStudies, liveLink, publishable } from "../src/data/case-studies.ts";
import { arrangementsNote, delivery, dependsNote, leaving, nuxyHandles, youDo } from "../src/data/handover.ts";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
const origin = "https://nuxyautomation.com";
if (!existsSync(join(dist, "index.html"))) throw new Error("dist/ is missing: run npm run build first.");

const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".html") ? [join(d, e.name)] : []);
// dist/about/index.html -> "/about/", dist/404.html -> "/404.html"
const urlOf = (f) => "/" + relative(dist, f).split(sep).join("/").replace(/(^|\/)index\.html$/, "$1");
const pages = new Map(walk(dist).map((f) => [urlOf(f), readFileSync(f, "utf8")]));
const named = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };
const decode = (text) => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] !== "#" ? named[e.toLowerCase()] ?? m : String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))));
const visible = (html) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " "))
    .replace(/’/g, "'").replace(/\s+/g, " ");
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const first = (html, re) => (html.match(re) || [])[1];
const isNoindex = (html) => /<meta name="robots" content="noindex/.test(html);
const ldJson = (html) => all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((s) => JSON.parse(s));

// Every page of the made-up businesses' websites (a demo can have sub-pages, like /example-sites/fernway-lawn/quote/)
const demoUrls = [...pages.keys()].filter((u) => u.startsWith("/example-sites/"));
// Pages kept out of search on purpose: the 404, the after-sending page, the pages Stripe returns a client to,
// and the made-up businesses' full websites.
// /book/: the consultation booking page (published 2026-11-27 straight to the Pages repo, carried into the source
// 2026-12-02), reached from booking emails, not from search
const expectedNoindex = new Set(["/404.html", "/contact/thanks/", "/payment/thanks/", "/payment/cancelled/", "/book/", ...demoUrls]);
const indexable = [...pages.keys()].filter((u) => !expectedNoindex.has(u));
// Old one-page anchors (/#booking...) and where the home page sends them (Base.astro)
const legacy = JSON.parse(first(pages.get("/"), /const legacy = (\{[^;]*\});/));

test("the build has every page, and the made-up data matches the pages", () => {
  // (69: /book/, the consultation booking page, joined 2026-12-02)
  assert.equal(pages.size, 69 + caseStudies.length, `pages: ${[...pages.keys()].join(" ")}`);
  assert.ok(pages.has("/handover/"), "the handover page");
  for (const p of ["/payment/thanks/", "/payment/cancelled/"]) assert.ok(pages.has(p), `the Stripe return page ${p}`);
  for (const sub of ["quote", "services", "projects", "about", "contact"]) assert.ok(pages.has(`/example-sites/fernway-lawn/${sub}/`), `fernway ${sub}`);
  for (const sub of ["services", "barbers", "booking", "gallery", "contact"]) assert.ok(pages.has(`/example-sites/lantern-row-barbers/${sub}/`), `lantern ${sub}`);
  for (const sub of ["estimate", "checklist", "book", "about"]) assert.ok(pages.has(`/example-sites/mossgate-cleaning/${sub}/`), `mossgate ${sub}`);
  for (const sub of ["shop", "cart", "checkout", "candles/cedar-evening", "candles/forest-cabin"]) assert.ok(pages.has(`/example-sites/quillfern-candles/${sub}/`), `quillfern ${sub}`);
  for (const u of ["/", "/websites/", "/get-a-website/", "/automation/", "/solutions/", "/pricing/", "/about/",
    "/contact/", "/contact/thanks/", "/demos/", "/demo/", "/policies/", "/sms-terms/", "/docs/", "/404.html", "/ecommerce/", "/portfolio/", "/website-security/",
    "/web-design/", "/business-websites/", "/signature-websites/", "/immersive-websites/"]) {
    assert.ok(pages.has(u), `missing ${u}`);
  }
  for (const d of demoSites) assert.ok(pages.has(`/examples/${d.slug}/`) && pages.has(`/example-sites/${d.slug}/`), d.slug);
  for (const e of examples) assert.ok(pages.has(`/work/${e.slug}/`), e.slug);
});

// (critique 11-17) "View Project" is the real client case study's button only; demo cards say what each link opens
// (critique round 14) a store demo's link says Store, as on /portfolio/
test("every demo card offers two links, Open the Demo Site (Store for a shop) and Computer & Phone View, each named for its demo and pointing at a real page", () => {
  for (const u of ["/demos/"]) { // the one page that shows all four default demos (Halvane, the Immersive concept, is left out of default lists)
    const html = pages.get(u);
    for (const d of demoSites.filter((x) => x.tier !== "immersive")) {
      const word = d.project === "E-commerce store" ? "Store" : "Site";
      const live = html.match(new RegExp(`<a class="demo-act demo-live"[^>]*href="/example-sites/${d.slug}/"[^>]*>Open the Demo ${word}<span class="sr-only"[^>]*>: ([^<]+)<`));
      assert.ok(live, `${u} Open the Demo ${word} for ${d.slug}`);
      assert.match(html, new RegExp(`href="/examples/${d.slug}/"[^>]*>Computer &amp; Phone View<span class="sr-only"`), `${u} Computer & Phone View for ${d.slug}`);
      assert.doesNotMatch(html, new RegExp(`href="/examples/${d.slug}/"[^>]*>View Project<`), `${u}: View Project is kept for client case studies`);
      assert.doesNotMatch(html, new RegExp(`<a class="demo-act[^>]*href="/examples/${d.slug}/#features"`), `${u} has no third card link for ${d.slug} (approvals 91)`);
    }
  }
  for (const d of demoSites) assert.match(pages.get(`/examples/${d.slug}/`), /<section id="features"/, `/examples/${d.slug}/ has #features`);
});

test("demo previews and drawers carry the advertised package, including a Signature shop", () => {
  for (const d of demoSites) {
    const store = d.project === "E-commerce store";
    const href = store && d.tier === "business" ? "/contact/?service=online-shop"
      : `/contact/?${store ? "want=shopify&" : ""}level=${d.tier}`;
    const preview = pages.get(`/examples/${d.slug}/`);
    for (const tag of ["cta_header", "cta_menu", "cta_example_quote"]) {
      assert.ok(decode(preview).includes(`href="${href}" data-track="${tag}"`), `${d.slug} ${tag}`);
    }
    for (const [url, html] of pages) {
      if (!url.startsWith(`/example-sites/${d.slug}/`)) continue;
      assert.ok(decode(html).includes(`class="nx-cta" href="${href}" target="_top"`), url);
    }
  }
});

test("expanded Business examples disclose the real page count and the standard page limit", () => {
  const price = services.find((s) => s.id === "new-website").price;
  for (const d of demoSites.filter((d) => d.tier === "business" && d.project !== "E-commerce store")) {
    const routes = [...pages.keys()].filter((url) => url.startsWith(`/example-sites/${d.slug}/`));
    if (routes.length <= 4 && !d.examplePages) continue;
    assert.equal(d.examplePages, routes.length, d.slug);
    for (const url of ["/business-websites/", "/portfolio/", `/examples/${d.slug}/`, ...routes]) {
      assert.ok(visible(pages.get(url)).includes(`${routes.length}-page example. ${price} covers up to 4 pages.`), url);
    }
  }
});

test("the Halvane offer describes the walnut turn and the five-part lighting sequence", () => {
  const offer = visible(pages.get("/immersive-websites/"));
  assert.match(offer, /drag the walnut speaker/i);
  assert.match(offer, /five parts/i);
  assert.doesNotMatch(offer, /real-time 3D speaker|take (?:it|the speaker) apart/i);
});

test("every page has a language, a viewport, one title, one h1 and a description of a useful length", () => {
  for (const [u, html] of pages) {
    assert.match(html, /<html lang="en"/, `${u}: lang`);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1/, `${u}: viewport`);
    assert.equal(all(html, /<title>([^<]*)<\/title>/g).length, 1, `${u}: one title`);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${u}: one h1`);
    const d = decode(first(html, /<meta name="description" content="([^"]*)"/) ?? "");
    assert.ok(d, `${u}: description`);
    // (search results show about 150-160 characters; pages kept out of search only need one)
    if (!expectedNoindex.has(u)) assert.ok(d.length >= 50 && d.length <= 160, `${u}: description is ${d.length} characters: ${d}`);
  }
});

test("titles and descriptions are unique, and indexable pages carry social preview tags", () => {
  const seen = { title: new Map(), desc: new Map() };
  for (const u of indexable) {
    const html = pages.get(u);
    const t = first(html, /<title>([^<]*)<\/title>/);
    const d = decode(first(html, /<meta name="description" content="([^"]*)"/) ?? "");
    assert.ok(!seen.title.has(t), `${u} has the same title as ${seen.title.get(t)}: ${t}`);
    assert.ok(!seen.desc.has(d), `${u} has the same description as ${seen.desc.get(d)}`);
    seen.title.set(t, u);
    seen.desc.set(d, u);
    for (const p of ["og:title", "og:description", "og:image", "og:url"]) {
      assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+"`), `${u}: ${p}`);
    }
  }
});

test("each page either points search engines at itself or is kept out of search", () => {
  const noindex = new Set([...pages].filter(([, h]) => isNoindex(h)).map(([u]) => u));
  assert.deepEqual([...noindex].sort(), [...expectedNoindex].sort());
  for (const u of indexable) {
    assert.equal(first(pages.get(u), /<link rel="canonical" href="([^"]*)"/), origin + u, `${u}: canonical`);
  }
});

// Website security & repairs (brief 5). The page may promise only what Nuxy can stand behind: it names the work that
// needs the owner's written authorization, claims no certificate, guarantee or "completely secure", shows no price
// that isn't published, and sends every request through the existing quote form.
test("the security & repairs page keeps its rules: authorization named, no certification or guarantee claims, published prices only", () => {
  const html = pages.get("/website-security/");
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const text = visible(main);
  assert.match(text, /Protect Your Website\. Fix Problems\. Keep Your Business Running\./);
  assert.match(text, /Nuxy helps businesses identify technical problems, improve website reliability, and address verified security concerns through authorized assessments and professional repairs\./);
  for (const name of ["Free Website Health Consultation", "Authorized Security Assessment", "Website Repairs", "Ongoing Maintenance"]) assert.ok(text.includes(name), name);
  assert.deepEqual(health.map((o) => o.name), ["Free Website Health Consultation", "Authorized Security Assessment", "Website Repairs", "Ongoing Maintenance"]);
  // the three buttons, each to a choice the quote form has
  for (const [label, want] of [["Request a Website Health Check", "health-check"], ["Get a Website Repair Quote", "repair"], ["Ask About Security Assessments", "security"]]) {
    assert.ok(wants.some((w) => w.id === want), want);
    assert.match(main, new RegExp(`<a [^>]*href="/contact/\\?want=${want}"[^>]*>${label}</a>`), label);
  }
  for (const o of health) assert.ok(wants.some((w) => w.id === o.want), `${o.id} asks through ${o.want}`);
  // which work needs written authorization, said per offer and in its own section
  assert.match(text, /Written authorization from the website's owner is required before any testing starts\./);
  assert.match(text, /Only with your written authorization/i);
  assert.match(text, /If that isn't clear, we don't test\./);
  for (const o of health) assert.ok(text.includes(o.auth.replace(/’/g, "'")), `${o.id}: authorization line`);
  // no claims Nuxy can't back
  for (const banned of [/guarantee/i, /100\s?%/, /hack-?proof/i, /unhackable/i, /fully secure/i, /unlimited/i, /penetration test(?!ing firm)/i, /\bpen ?test/i, /compliant\b/i, /bank-level/i, /military-grade/i]) {
    assert.doesNotMatch(text, banned);
  }
  for (const m of text.matchAll(/certified/gi)) assert.equal(text.slice(m.index - 6, m.index), "not a ", "“certified” only as something we are not");
  for (const m of text.matchAll(/completely secure/gi)) assert.match(text.slice(m.index - 20, m.index), /No promise of .$/i, "“completely secure” only as something we don't promise");
  // every dollar amount is a published one
  const published = new Set([services.find((s) => s.id === "site-fixes").price.replace("from ", ""), plans[0].amount]);
  for (const price of text.match(/\$[\d,]+/g) ?? []) assert.ok(published.has(price), `${price} is not a published price for this page`);
  // found from the menu, the footer, the home page and the catalogue, without displacing the four primary services
  const home = pages.get("/");
  assert.equal(primary.length, 4);
  assert.equal(all(home.slice(home.indexOf("<main"), home.indexOf("</main>")), /<a [^>]*href="([/]website-security[/])"/g).length, 1);
  assert.ok(all(pages.get("/solutions/"), /<a [^>]*href="([/]website-security[/])"/g).length >= 3, "menu, footer and the catalogue's own link");
  for (const [u, page] of pages) if (!demoUrls.includes(u)) assert.ok(page.includes('href="/website-security/"'), `${u} has no link to the page`);
});

test("the handover page restates published terms only: published prices, both arrangements told apart, no portal, no unlimited or guaranteed anything", () => {
  const html = pages.get("/handover/");
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  const text = visible(main);
  // (the title's text, read through its markup: the flagship redesign sets one word of each title in the serif face)
  assert.equal(all(main, /<h1[^>]*>([\s\S]*?)<\/h1>/g).map((h) => h.replace(/<[^>]+>/g, "")).join("|"), "How Your Website Is Handed Over");
  // the eight things the brief asks the page to explain, each a section a link can land on
  for (const id of ["delivery", "who-does-what", "ownership", "costs", "care", "changes", "leaving"]) assert.match(main, new RegExp(`<section[^>]* id="${id}"`), `#${id}`);
  const plain = (line) => line.replace(/’/g, "'"); // visible() writes every apostrophe straight
  for (const line of [...delivery.map((d) => d.title), ...nuxyHandles, ...youDo, ...leaving]) assert.ok(text.toLowerCase().includes(plain(line).toLowerCase()), line); // step titles show in Title Case (approvals 85)
  // the two arrangements are not presented as the same thing, and the contract and the platform decide
  assert.ok(text.includes(plain(arrangementsNote)), "the arrangements note");
  assert.match(arrangementsNote, /not the same thing/);
  assert.match(arrangementsNote, /your plan and your contract/);
  assert.ok(text.includes(plain(dependsNote)), "what the customer sets up depends on the platform and the plan");
  // every dollar amount is a published one
  const published = new Set([services.find((s) => s.id === "site-fixes").price.replace("from ", ""), plans[0].amount]);
  const shown = text.match(/\$[\d,]+/g) ?? [];
  assert.ok(shown.length >= 2, "the care plan's price and the one-off fix price are shown");
  for (const price of shown) assert.ok(published.has(price), `${price} is not a published price for this page`);
  // nothing unlimited, guaranteed or instant; changes are said to be limited
  for (const m of text.matchAll(/unlimited/gi)) assert.match(text.slice(m.index - 8, m.index), /aren't $/, "“unlimited” only as something the plan is not");
  assert.doesNotMatch(text, /guarantee|instant|24\/7 support|always available/i);
  // the client portal isn't live, so no page says a customer can sign in to one
  // (site.ts reads import.meta.env, so the flag is read from the source text rather than imported)
  const handoverPortal = readFileSync(join(here, "..", "src", "data", "site.ts"), "utf8").match(/export const handoverPortal = (true|false);/)?.[1];
  assert.equal(handoverPortal, "false", "when the portal goes live, write its section from the working system and update this test");
  for (const [u, page] of pages) {
    if (demoUrls.includes(u) || u.startsWith("/docs/")) continue;
    const body = visible(page.slice(page.indexOf("<main"), page.indexOf("</main>")));
    assert.doesNotMatch(body, /(client|customer|handover) portal|log ?in to your (portal|dashboard)|sign in to your (portal|dashboard)/i, `${u} speaks of a portal that doesn't exist yet`);
  }
  // the same leaving steps on /websites/, and the page is reachable from the home page and every footer
  const websites = visible(pages.get("/websites/"));
  for (const line of leaving) assert.ok(websites.includes(plain(line)), `/websites/: ${line}`);
  const home = pages.get("/");
  assert.ok(all(home.slice(home.indexOf("<main"), home.indexOf("</main>")), /<a [^>]*href="([/]handover[/])"/g).length >= 1, "the home page links to it");
  for (const [u, page] of pages) if (!demoUrls.includes(u)) assert.ok(page.includes('href="/handover/"'), `${u} has no link to the page`);
});

test("the sitemap lists exactly the indexable pages, and robots.txt points at it", () => {
  const xml = readFileSync(join(dist, "sitemap.xml"), "utf8");
  const locs = all(xml, /<loc>([^<]*)<\/loc>/g);
  assert.deepEqual([...locs].sort(), indexable.map((u) => origin + u).sort());
  assert.match(readFileSync(join(dist, "robots.txt"), "utf8"), /Sitemap: https:\/\/nuxyautomation\.com\/sitemap\.xml/);
});

test("every demonstration says it is made up, where a reader sees it", () => {
  for (const u of demoUrls) assert.match(visible(pages.get(u)), /demonstration by Nuxy Automation[\s\S]*fictional/i, u);
  for (const d of demoSites) {
    assert.ok(demoUrls.includes(`/example-sites/${d.slug}/`), d.slug);
    assert.match(visible(pages.get(`/examples/${d.slug}/`)), /is a made-up business/, `/examples/${d.slug}/`);
  }
  for (const e of examples) assert.match(visible(pages.get(`/work/${e.slug}/`)), /is made up for this example/, e.slug);
  assert.match(visible(pages.get("/demo/")), /is a made-up salon/);
});

test("demo pages opt in to view transitions before any stylesheet, with the inline style allowed by the CSP", () => {
  // In a bundled stylesheet the opt-in was missed on pages whose CSS was not active at Chromium's first style pass,
  // and the transition aborted (fix row 25).
  const optIn = '<style id="demo-navigation">@view-transition{navigation:auto}</style>';
  const hash = "'sha256-" + createHash("sha256").update("@view-transition{navigation:auto}").digest("base64") + "'";
  for (const u of demoUrls) {
    const h = pages.get(u), head = h.slice(0, h.indexOf("</head>"));
    // the page's own CSS is inlined (astro.config.mjs, build.inlineStylesheets), so "any stylesheet" is the first other
    // <style> block or a <link rel="stylesheet">, and at least one must come after the opt-in
    const at = head.indexOf(optIn);
    const sheets = [...head.matchAll(/<style[^>]*>|<link rel="stylesheet"/g)].map((m) => m.index).filter((i) => i !== at);
    assert.ok(at > 0 && sheets.length > 0 && sheets.every((i) => i > at), `${u}: opt-in first`);
    assert.ok(/content-security-policy" content="[^"]*style-src [^;"]*/.exec(h)?.[0].includes(hash), `${u}: hash in the CSP`);
  }
});

test("website pricing metadata separates fixed offers, starting prices and a custom quote", () => {
  const catalog = ldJson(pages.get("/pricing/")).flat().find((node) => node["@id"] === origin + "/pricing/#website-prices");
  assert.ok(catalog);
  const offers = catalog.itemListElement;
  assert.deepEqual(offers.map((o) => [o.itemOffered.name, o.price, o.priceSpecification?.minPrice]), [
    ["Business website", "499", undefined],
    ["Business website", "900", undefined],
    ["Signature website", undefined, "3500"],
    ["Immersive website", undefined, "6000"],
    ["Flagship website", undefined, undefined],
  ]);
  assert.deepEqual(offers.slice(0, 2).map((o) => o.description), ["One page", "Up to 4 pages"]);
  assert.match(offers[4].description, /usually from about \$12,000/i);
  for (const offer of offers) {
    const url = new URL(offer.url);
    assert.equal(url.origin, origin);
    assert.ok(pages.has(url.pathname));
    if (url.hash) assert.ok(pages.get(url.pathname).includes(`id="${url.hash.slice(1)}"`));
  }
});

test("structured data parses, and its prices are the published ones in services.ts", () => {
  for (const html of pages.values()) ldJson(html); // throws on broken JSON-LD
  const offers = new Map();
  const collect = (node) => {
    if (Array.isArray(node)) return node.forEach(collect);
    if (!node || typeof node !== "object") return;
    if (node["@type"] === "Offer" && node.url) offers.set(node.url, node);
    for (const v of Object.values(node)) collect(v);
  };
  collect(ldJson(pages.get("/solutions/")));
  collect(ldJson(pages.get("/pricing/")));
  const digits = (p) => p.replace(/[^\d.]/g, "");
  for (const s of [...services, ...variants]) {
    const o = offers.get(`${origin}/solutions/#${s.id}`);
    assert.ok(o, `no offer for ${s.id}`);
    const got = o.price ?? o.priceSpecification?.minPrice;
    assert.equal(got, digits(s.price), `${s.id}: structured data says ${got}, the site says ${s.price}`);
    if (s.price.startsWith("from")) assert.equal(o.price, undefined, `${s.id}: a "from" price must be a minPrice`);
    // (a monthly management price is named, never added to the setup price)
    if (s.monthly) assert.ok(o.description?.includes(s.monthly), `${s.id}: its monthly price is not named`);
  }
  for (const b of bundles) {
    const o = offers.get(`${origin}/pricing/#${b.id}`);
    assert.ok(o, `no offer for bundle ${b.id}`);
    assert.equal(o.price, digits(b.price), b.id);
  }
  for (const p of plans) {
    const o = offers.get(`${origin}/pricing/#${p.id}`);
    assert.ok(o, `no offer for plan ${p.id}`);
    assert.equal(o.price, digits(p.amount), p.id);
  }
});

test("every Nuxy price shown comes from services.ts, and every service and plan shows its price", () => {
  const money = /\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g;
  const known = new Set(
    [...[...services, ...variants].flatMap((s) => [s.price, s.monthly ?? ""]), ...plans.map((p) => p.price), ...primary.map((p) => p.price),
      ...bundles.flatMap((b) => [b.price, usd(bundleMath(b).separately), usd(bundleMath(b).save)])].flatMap((p) => p.match(money) || []));
  // The Creative Studio page prints amounts from its own table (data/creative.ts) and nothing else. Every other page
  // may print only services.ts amounts, so a creative amount that is not also a services.ts price fails here if it
  // turns up anywhere else. Two limits, stated so nobody reads more into this: an amount that is in both lists can't
  // be told apart, and /contact/ repeats a visitor's own estimate from the address in the browser, which is not in
  // the built HTML this test reads (tests/contact-form.test.mjs covers that).
  const creative = new Set([...creativeRules.types.map((t) => t.base), ...creativeRules.durations.map((d) => d.add), ...creativeRules.extras.map((e) => e.add),
    creativeRules.extraFormat, creativeRules.revisions.extra].filter(Boolean).map(creativeUsd));
  // The website levels print their own prices and add-on prices from data/tiers.ts (Business reads its price from
  // services.ts). Node can't import tiers.ts as it stands (its imports leave out the .ts), so its amounts are read
  // from the file's text: that file holds no amount that isn't a level or add-on price.
  for (const a of readFileSync(join(here, "../src/data/tiers.ts"), "utf8").match(money) || []) known.add(a);
  // Not Nuxy prices: the made-up plumber's quote inside the lead demo.
  const demoAmounts = new Set(["$1,450"]);
  // Pages whose amounts belong to made-up businesses or sample program output, not to Nuxy.
  const notNuxy = (u) => /^\/(example-sites|docs|work)\//.test(u) || u === "/demo/";
  for (const [u, html] of pages) {
    if (notNuxy(u)) continue;
    const shown = visible(html.replace(/<select[^>]*name="budget"[\s\S]*?<\/select>/g, " ")).match(money) || [];
    if (u === "/creative-studio/") { for (const a of shown) assert.ok(creative.has(a), `${u} shows ${a}, which is not a price in creative.ts`); continue; }
    for (const a of shown) assert.ok(known.has(a) || demoAmounts.has(a), `${u} shows ${a}, which is not a price in services.ts or tiers.ts`);
  }
  const solutions = visible(pages.get("/solutions/"));
  for (const s of [...services, ...variants]) assert.ok(solutions.includes(s.price), `/solutions/ doesn't show ${s.name} ${s.price}`);
  const pricing = visible(pages.get("/pricing/"));
  for (const p of plans) assert.ok(pricing.includes(p.amount), `/pricing/ doesn't show ${p.name} ${p.amount}`);
  for (const b of bundles) assert.ok(pricing.includes(b.name) && pricing.includes(b.price), `/pricing/ doesn't show ${b.name} ${b.price}`);
});

test("every internal link, image and anchor lands on something that exists", () => {
  const problems = [];
  for (const [u, page] of pages) {
    // The demo websites' Call / Text / Directions buttons point at "#call" and the like on purpose: their script shows
    // "Demo: on a real site this button calls..." instead, and without JavaScript they do nothing. Leave them out.
    const html = page.replace(/<a\b[^>]*data-demo-action[^>]*>/g, "");
    const refs = [...all(html, /\shref="([^"]+)"/g), ...all(html, /\ssrc="([^"]+)"/g), ...all(html, /\sposter="([^"]+)"/g),
      ...all(html, /\ssrcset="([^"]+)"/g).flatMap((set) => set.split(",").map((c) => c.trim().split(/\s+/)[0]))];
    for (const raw of refs) {
      let ref = raw.replace(/&amp;/g, "&");
      if (ref.startsWith(origin)) ref = ref.slice(origin.length) || "/";
      if (/^(https?:|mailto:|tel:|sms:|data:|javascript:)/.test(ref)) continue;
      const [pathAndQuery, hash = ""] = ref.split("#");
      const path = pathAndQuery.split("?")[0] || u;
      if (!path.startsWith("/")) { problems.push(`${u}: relative link ${raw}`); continue; }
      const target = pages.get(path) ?? (path.endsWith("/") ? undefined : pages.get(path + "/"));
      if (target === undefined) {
        if (!existsSync(join(dist, decodeURIComponent(path)))) problems.push(`${u}: ${raw} -> nothing at ${path}`);
        continue;
      }
      const id = decodeURIComponent(hash);
      if (hash && !target.includes(`id="${id}"`) && !(path === "/" && legacy[id])) {
        problems.push(`${u}: ${raw} -> no id="${hash}" on ${path}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test("old one-page links (/#id) are mapped to a section that exists", () => {
  for (const s of services) assert.ok(legacy[s.id], `old link /#${s.id} is not mapped`);
  for (const p of plans) assert.ok(legacy[p.id], `old link /#${p.id} is not mapped`);
  for (const g of groups) for (const old of g.legacy) assert.ok(legacy[old], `old link /#${old} is not mapped`);
  // homepage sections that were live before the conversion upgrade and are now named or placed differently
  for (const old of ["what-we-build", "why", "ownership"]) assert.ok(legacy[old] && !pages.get("/").includes(`id="${old}"`), `old link /#${old} is not mapped`);
  for (const [from, to] of Object.entries(legacy)) {
    const [path, hash] = to.split("#");
    const target = pages.get(path);
    assert.ok(target, `/#${from} -> ${to}: no page`);
    if (hash) assert.ok(target.includes(`id="${hash}"`), `/#${from} -> ${to}: no id="${hash}"`);
  }
});

test("pages load nothing from other sites, and every image has alt text", () => {
  for (const [u, html] of pages) {
    const outside = [
      ...all(html, /<(?:script|img|iframe|source|video|audio|track)\b[^>]*\ssrc="(https?:\/\/[^"]+)"/g),
      ...all(html, /<link\b[^>]*rel="(?:stylesheet|preload|modulepreload|icon|apple-touch-icon|manifest)"[^>]*href="(https?:\/\/[^"]+)"/g),
    ].filter((src) => !src.startsWith(origin + "/"));
    assert.deepEqual(outside, [], `${u} loads from another site`);
    // a decorative picture may carry a bare `alt` (Astro writes alt="" that way), the same as alt=""
    for (const img of html.match(/<img\b[^>]*>/g) || []) assert.match(img, /\salt(="|[\s>/])/,`${u}: image without alt: ${img.slice(0, 80)}`);
  }
});

// The security policy (astro.config.mjs) stops any script that isn't one of Nuxy's own. A browser applies it only to
// what comes after it, and runs an inline script only if its hash is listed, so: every page has it, every inline
// script below it is listed (an `is:inline` script is not), only the homepage's old-link redirect sits above it, and
// the addresses the form posts to and the counts go to are allowed.
test("every page carries the security policy, it covers every script on the page, and lets the form and the counts through", () => {
  const sha = (s) => "sha256-" + createHash("sha256").update(s).digest("base64");
  const countUrl = /["'`](https:\/\/[^"'`\s]+\/hit)["'`]/g; // in a built script, quoted any of three ways
  const problems = [];
  for (const [u, html] of pages) {
    const at = html.search(/<meta http-equiv="content-security-policy"/);
    if (at < 0) { problems.push(`${u}: no security policy`); continue; }
    const policy = decode(first(html, /<meta http-equiv="content-security-policy" content="([^"]+)"/));
    const rule = (name) => policy.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name)?.slice(1) ?? [];
    if (rule("script-src").includes("'unsafe-inline'") || rule("object-src").join() !== "'none'") problems.push(`${u}: policy too loose`);
    const code = (part) => [...part.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
      .matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/\ssrc=/.test(m[1])).map((m) => m[2]);
    for (const s of code(html.slice(0, at))) if (!(u === "/" && s.includes("const legacy"))) problems.push(`${u}: script above the policy: ${s.slice(0, 50)}`);
    for (const s of code(html.slice(at))) if (!rule("script-src").includes(`'${sha(s)}'`)) problems.push(`${u}: inline script not in the policy: ${s.trim().slice(0, 50)}`);
    for (const a of all(html, /<form\b[^>]*\saction="(https?:\/\/[^"]+)"/g)) if (!rule("form-action").includes(new URL(a).origin)) problems.push(`${u}: form-action blocks ${a}`);
    for (const a of all(html, countUrl)) if (!rule("connect-src").includes(new URL(a).origin)) problems.push(`${u}: connect-src blocks ${a}`);
  }
  // the counts are really on the pages (so the connect-src check above checked something)
  assert.ok([...pages.values()].filter((h) => all(h, countUrl).length).length >= 20, "count address not found in the pages");
  assert.deepEqual(problems, []);
});

test("Nuxy's pages show no email but the inbox, no phone number and no street address", () => {
  const nuxyPage = (u) => !/^\/(example-sites|docs|work)\//.test(u) && u !== "/demo/";
  for (const [u, html] of pages) {
    if (!nuxyPage(u)) continue;
    const text = visible(html) + " " + all(html, /href="mailto:([^"?]+)/g).join(" ");
    for (const e of text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) {
      assert.equal(e, "nuxy@nuxyautomation.com", `${u} shows the email ${e}`);
    }
    for (const p of text.match(/\(?\b\d{3}\)?[ .-]\d{3}-\d{4}\b/g) || []) {
      assert.match(p, /555-01\d\d/, `${u} shows a phone number that isn't a made-up 555 one: ${p}`);
    }
    assert.doesNotMatch(text, /\b\d{2,5} [A-Z][a-z]+ (?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Way)\b/, `${u}: street address`);
  }
});

test("pictures drawn as SVG are named or hidden, and every docs table sits in its scrolling box", () => {
  const problems = [];
  for (const [u, html] of pages) {
    for (const svg of all(html, /(<svg\b[^>]*>)/g)) {
      const named = /\saria-label="[^"]+"/.test(svg) || /\saria-labelledby="[^"]+"/.test(svg);
      if (/\srole="img"/.test(svg) && !named) problems.push(`${u}: unnamed ${svg.slice(0, 80)}`);
    }
    if (u.startsWith("/docs/")) {
      const tables = (html.match(/<table\b/g) ?? []).length, boxed = (html.match(/<div class="table-scroll" role="region" tabindex="0" aria-label="Table[^"]*"><table\b/g) ?? []).length;
      if (tables !== boxed) problems.push(`${u}: ${tables - boxed} of ${tables} tables are not in a .table-scroll box`);
    }
  }
  assert.deepEqual(problems, []);
});

test("each icon is drawn once per page and every reused icon points at a drawing on the same page (F7)", () => {
  const problems = [];
  for (const [u, html] of pages) {
    const ids = all(html, /\sid="([^"]+)"/g);
    const seen = new Set();
    for (const id of ids) { if (seen.has(id)) problems.push(`${u}: id "${id}" is used twice`); seen.add(id); }
    for (const ref of all(html, /<use href="#([^"]+)"/g)) if (!seen.has(ref)) problems.push(`${u}: <use> points at missing #${ref}`);
  }
  assert.deepEqual(problems, []);
});

test("booking is shown only once a calendar link is set, and then the privacy policy names the booking service", () => {
  // (site.ts reads import.meta.env, so its calUrl is read from the source text rather than imported)
  const calUrl = readFileSync(join(here, "..", "src", "data", "site.ts"), "utf8").match(/export const calUrl = "([^"]*)"/)?.[1];
  assert.notEqual(calUrl, undefined, "site.ts has no calUrl line");
  const contact = readFileSync(join(dist, "contact", "index.html"), "utf8");
  const policies = readFileSync(join(dist, "policies", "index.html"), "utf8");
  if (calUrl === "") {
    // (/book/ is NUXY's own consultation booking, run on the inquiry service, not a calendar company's page: the
    // todo test below holds what the privacy policy still has to say about it)
    const offering = walk(dist).map((f) => [f, urlOf(f)]).filter(([f, u]) => u !== "/book/" && /book a call|pick a time for a free/i.test(readFileSync(f, "utf8"))).map(([, u]) => u);
    assert.deepEqual(offering, [], "a page offers a call with no calendar set");
    assert.doesNotMatch(policies, /Booking a call/);
  } else {
    assert.match(contact, /Book a call/);
    assert.ok(contact.includes(`href="${calUrl}"`), "the button goes to calUrl");
    assert.match(contact, /the form or an email gets the same written plan/, "the call is offered as optional");
    assert.match(policies, /<strong>Booking a call:<\/strong> the booking page is run by \S/);
  }
});

// Open, for the owner: the consultation booking page (/book/, published 2026-11-27) takes a name and an email and sends
// them to the inquiry service, but the privacy section names only the contact form and email. The wording is the
// owner's to approve; until then this is reported as a todo rather than failing the build.
test("the privacy policy names the consultation booking on /book/", { todo: "privacy wording waits on the owner's yes" }, () => {
  const policies = readFileSync(join(dist, "policies", "index.html"), "utf8");
  assert.match(policies, /consultation/i);
});

// The prices the owner approved in the pricing overhaul brief (2026-11-11). A change here is a price change for new
// customers: it needs the owner's written yes, and existing agreements keep what they agreed either way.
const approved = {
  "new-website": "$900", "starter-website": "$499", "site-fixes": "from $150", "google-profile": "$199", "online-shop": "$1,200",
  "mini-store": "$699", store: "$449", "gift-cards": "$150", ordering: "$349", "follow-up": "$399", "missed-calls": "$199",
  "ai-receptionist": "from $599 + from $249/month", "ai-receptionist-advanced": "from $999 + $399/month", "lead-qualification": "from $699",
  reviews: "$149", "ai-replies": "$649", booking: "$349", deposits: "$150", quotes: "$399", "estimate-follow-up": "$449",
  "re-engagement": "from $599", "email-list": "$249", "cold-outreach": "from $999", invoices: "$299", onboarding: "from $699",
  reports: "$249", data: "from $200", integrations: "from $750", "crm-system": "from $2,500",
  "lead-recovery": "$529", "appointment-protection": "$549", "quote-to-customer": "$749",
  care: "$79/month", "automation-starter": "$149/month", "automation-growth": "$349/month", "automation-partner": "$799/month",
};

test("the approved prices stay as approved, and every bundle beats the multi-service discount", () => {
  const now = Object.fromEntries([
    ...[...services, ...variants].map((s) => [s.id, s.monthly ? `${s.price} + ${s.monthly}` : s.price]),
    ...bundles.map((b) => [b.id, b.price]), ...plans.map((p) => [p.id, p.price]),
  ]);
  assert.deepEqual(now, approved);
  for (const b of bundles) {
    const { separately } = bundleMath(b);
    const off = b.items.length >= 3 ? 0.85 : 0.9;
    assert.ok(Number(b.price.replace(/\D/g, "")) < separately * off, `${b.id}: ${b.price} is not below ${separately} with the discount`);
  }
});

test("a client case study is published only with recorded consent, sourced results and described pictures; no page invents one", () => {
  const home = pages.get("/");
  for (const c of caseStudies) {
    assert.ok(c.consent?.trim().length >= 20, `${c.slug}: consent says who agreed, when and to what`);
    assert.match(c.slug, /^[a-z0-9-]+$/);
    for (const k of ["business", "industry", "projectType", "problem"]) assert.ok(c[k]?.trim(), `${c.slug}: ${k}`);
    assert.ok(c.built.length > 0 && c.services.length > 0, `${c.slug}: what was built and which services were delivered`);
    // the four checks: finished, permission on file, pictures approved, text confirmed (data/case-studies.ts)
    assert.ok(publishable(c), `${c.slug}: every publication check is written down`);
    assert.equal(Boolean(c.url), Boolean(liveLink(c)), `${c.slug}: a live link needs the client's yes to a link (checks.url)`);
    if (c.location) assert.doesNotMatch(c.location, /\d/, `${c.slug}: location is a town at most, never a street address`);
    for (const r of c.results ?? []) assert.ok(r.value.trim() && r.label.trim() && r.source.trim(), `${c.slug}: every result names its source`);
    if (c.quote) assert.ok(c.quote.text.trim() && c.quote.name.trim(), `${c.slug}: a quote has its speaker`);
    for (const p of [...(c.shots ?? []), ...(c.beforeAfter ? [c.beforeAfter.before, c.beforeAfter.after] : [])]) {
      assert.ok(p.alt.trim().length >= 10, `${c.slug}: ${p.src} is described`);
      assert.ok(p.width > 0 && p.height > 0, `${c.slug}: ${p.src} has its size, so the page doesn't jump`);
      assert.ok(existsSync(join(dist, p.src)), `${c.slug}: ${p.src} exists`);
    }
    assert.ok(home.includes(`id="case-${c.slug}"`), `${c.slug} is on the homepage`);
    assert.ok(pages.get("/portfolio/").includes(`id="case-${c.slug}"`), `${c.slug} is on /portfolio/`);
    const own = pages.get(`/portfolio/${c.slug}/`);
    assert.ok(own, `${c.slug} has its project page`);
    assert.doesNotMatch(own, /noindex/, `${c.slug}: a published project page is indexable`);
  }
  // /portfolio/ says "every business on this page is made up" exactly while that is true
  assert.equal(/Every business on this page is made up/.test(decode(pages.get("/portfolio/"))), caseStudies.length === 0, "the portfolio's made-up note follows the data");
  // nothing that reads as a client story appears anywhere unless an entry above put it there
  const ids = new Set(caseStudies.map((c) => `case-${c.slug}`));
  for (const [url, html] of pages) {
    for (const m of html.matchAll(/<article class="case[^"]*" id="(case-[^"]+)"/g)) assert.ok(ids.has(m[1]), `${url}: ${m[1]} is not in caseStudies`);
    if (!caseStudies.length) assert.doesNotMatch(decode(html.replace(/<script[\s\S]*?<\/script>/g, "")), /Client project ·|Real Client Website/, `${url} shows a client project`);
    // the production build never carries a staged preview (stage/case-studies.ts reaches only the stage build)
    assert.doesNotMatch(html, /Staged preview|data-staged/, `${url} carries a staged client preview`);
  }
  // a project page exists exactly for each published entry, and the sitemap lists exactly those
  const own = [...pages.keys()].filter((u) => /^\/portfolio\/[^/]+\/$/.test(u)).sort();
  assert.deepEqual(own, caseStudies.map((c) => `/portfolio/${c.slug}/`).sort(), "a project page only for a published client project");
  const map = readFileSync(join(dist, "sitemap.xml"), "utf8");
  assert.deepEqual([...map.matchAll(/\/portfolio\/([^/<]+)\/</g)].map((m) => m[1]).sort(), caseStudies.map((c) => c.slug).sort(), "the sitemap lists published project pages only");
  // the quote form's lead-source field exists only while a shown project has a lead source
  assert.equal(/name="lead"/.test(pages.get("/contact/") ?? ""), caseStudies.some((c) => c.lead), "the quote form's lead field follows the data");
});
