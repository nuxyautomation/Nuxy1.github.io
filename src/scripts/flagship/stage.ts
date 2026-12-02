// The flagship's shared stage rules (2026-12). Every GetLayers effect on the site goes through `whenNear`:
// - it mounts only when its box comes near the screen, and is torn down (GPU memory handed back) once it is well
//   off it, so a page never holds more than one or two live canvases at a time;
// - it renders a still frame, or nothing at all, unless the site's motion level allows looping ambient motion
//   (scripts/motion.ts: "reduced" is the device setting or the footer's Motion choice; "light" is a data saver, a slow
//   network or a weak device). On "light" no video is fetched either;
// - `tier()` sizes the work: a software GPU (no graphics card, a VM, a headless test browser) gets the lightest
//   version, a phone a lighter one;
// - an effect that loops carries its own Pause motion button ([data-fx-pause], WCAG 2.2.2): it re-mounts the effect
//   as its still version, and Play brings the motion back. The button only shows while something really moves.

export type Cleanup = () => void;
export type Mount = (ctx: { still: boolean; tier: Tier }) => Cleanup | void | Promise<Cleanup | void>;
export type Tier = "high" | "mid" | "low";

/** true when effects must hold still: the site's level is "reduced" or "light" (no looping ambient motion). Read
 *  from <html data-motion> / <html data-ambient>, which scripts/motion.ts writes, as every component does: importing
 *  motion.ts here would split it into a shared file that every page fetches (tests/cinematic.test.mjs counts them). */
export const reducedMotion = () => {
  const root = document.documentElement;
  const device = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!root.dataset.motion) return device; // motion.ts has not run yet: the device setting decides
  return device || !root.hasAttribute("data-ambient");
};

let cachedTier: Tier | null = null;
// One look at the graphics device per page: making a WebGL context costs 100 ms or more of main-thread time on some
// devices (D3D11 on Windows; about 0.8 s at Lighthouse's phone throttle when three separate probes ran on the home
// page), so tier() and hasWebGL() share a single probe, and its context is given back at once.
let probed: { ok: boolean; software: boolean } | null = null;
function probe() {
  if (probed) return probed;
  probed = { ok: false, software: false };
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      probed = { ok: true, software: /swiftshader|llvmpipe|software|basic render/i.test(name) };
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    /* no WebGL */
  }
  return probed;
}

export function tier(): Tier {
  if (cachedTier) return cachedTier;
  let t: Tier = matchMedia("(max-width: 767px), (pointer: coarse)").matches ? "mid" : "high";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.deviceMemory && nav.deviceMemory <= 4) || nav.connection?.saveData) t = "low";
  const g = probe();
  if (!g.ok || g.software) t = "low";
  return (cachedTier = t);
}

export const hasWebGL = () => probe().ok;

/** Mount `mount` while `el` is within `margin` of the screen; tear it down when it leaves. Re-mounts when the
 *  visitor changes the Motion choice, or presses the effect's own Pause motion button, so the still/moving version
 *  always matches what the visitor asked for. */
/** Resolves once the first screen is on the glass: after the load event AND the browser's report of the largest
 *  paint, capped at 1.5 s (where the browser has no such report: load + one frame). No effect makes a WebGL context or
 *  fetches its engine before then, so none competes with the first screen on a slow phone ("load + one frame" alone
 *  fired before the frame was shown; measured with Lighthouse, 2026-12-01). */
let settledP: Promise<void> | null = null;
export function settled(): Promise<void> {
  return (settledP ??= new Promise<void>((resolve) => {
    let done = false;
    const go = () => { if (!done) { done = true; setTimeout(resolve, 0); } };
    const afterLoad = () => {
      if (typeof PerformanceObserver !== "undefined" && PerformanceObserver.supportedEntryTypes?.includes("largest-contentful-paint")) {
        const po = new PerformanceObserver(() => { po.disconnect(); go(); });
        po.observe({ type: "largest-contentful-paint", buffered: true });
        setTimeout(() => { po.disconnect(); go(); }, 1500);
      } else requestAnimationFrame(() => setTimeout(go, 0));
    };
    if (document.readyState === "complete") afterLoad(); else addEventListener("load", afterLoad, { once: true });
  }));
}

export function whenNear(el: Element, mount: Mount, margin = "35% 0px"): void {
  let cleanup: Cleanup | void;
  let on = false;
  let busy: Promise<void> | null = null;
  let paused = false;
  const pause = el.querySelector<HTMLButtonElement>("[data-fx-pause]");
  const label = pause?.querySelector<HTMLElement>("[data-fx-pause-label]");
  const showPause = (live: boolean) => {
    if (!pause) return;
    // only while something can move: the effect drew, and neither the device nor the footer asks for less motion
    pause.hidden = !live || reducedMotion();
    pause.dataset.paused = String(paused);
    if (label) label.textContent = paused ? "Play motion" : "Pause motion";
  };
  const up = () => {
    if (on || busy) return;
    on = true;
    busy = Promise.resolve(mount({ still: paused || reducedMotion(), tier: tier() }))
      .then((c) => {
        cleanup = c;
        el.classList.add("is-live");
        showPause(typeof c === "function");
      })
      .catch((e) => {
        console.warn("[flagship] effect did not start:", e);
        el.classList.add("is-fallback");
      })
      .finally(() => {
        busy = null;
        if (!on) down();
      });
  };
  const down = () => {
    on = false;
    if (busy) return; // finishes, then runs down() again
    el.classList.remove("is-live");
    try {
      cleanup?.();
    } catch {}
    cleanup = undefined;
  };
  const remount = () => {
    if (!on) return;
    down();
    up();
  };
  pause?.addEventListener("click", () => {
    paused = !paused;
    remount();
  });
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? up() : down()), { rootMargin: margin });
  // marks the effect as one that starts by itself, then gains is-live or is-fallback: tests/visual.test.mjs waits for
  // that on every one on screen before its shot
  el.setAttribute("data-near", "");
  settled().then(() => io.observe(el));
  new MutationObserver(remount).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
}

/** A requestAnimationFrame loop that only runs while `el` is on screen and the tab is visible: off screen or in a
 *  hidden tab no frame is even requested. */
export function loop(el: Element, frame: (dt: number, now: number) => void): Cleanup {
  let raf = 0;
  let last = 0;
  let visible = true;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    frame(dt, now);
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    const run = visible && !document.hidden;
    if (run && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  });
  io.observe(el);
  document.addEventListener("visibilitychange", sync);
  sync();
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    io.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };
}

/** A canvas whose WebGL context was lost on purpose (loseContext / forceContextLoss) never gets one back, so an
 *  effect that mounts again (scrolled back to, Play pressed, Motion changed) would draw nothing: swap in a blank
 *  copy of the element (same class, attributes and inline style) and let the next mount look it up again. */
export function freshCanvas(c: HTMLCanvasElement): HTMLCanvasElement {
  const blank = c.cloneNode(false) as HTMLCanvasElement;
  c.replaceWith(blank);
  return blank;
}

/** Releases a WebGL context straight away instead of waiting for garbage collection. */
export function loseContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined) {
  try {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {}
}
