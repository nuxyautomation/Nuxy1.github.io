// GetLayers Custom Cursors, preset "dot-ring" (Dot & Ring), built to its prompt (getlayers_tool_look cursor_lab,
// 2026-12-01): follow 0.14, ring 36px, dot 6px, hover scale 1.9x, colour #FFFFFF. An additive overlay: the system
// cursor is never hidden, the overlay takes no clicks, hovers or focus, and it mounts only for a fine pointer that
// can hover, never under reduced motion (re-checked when either setting changes).
const FOLLOW = 0.14;
const RING = 36;
const DOT = 6;
const GROW = 1.9;
const COLOUR = "#FFFFFF";

const fine = matchMedia("(hover: hover) and (pointer: fine)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const reducedChoice = () => document.documentElement.dataset.motion === "reduced";

let teardown: (() => void) | null = null;

function mount() {
  const ring = document.createElement("div");
  const dot = document.createElement("div");
  for (const el of [ring, dot]) {
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
      position: "fixed", left: "0", top: "0", pointerEvents: "none", willChange: "transform", borderRadius: "50%",
      zIndex: "2147483000", opacity: "0", transition: "opacity 200ms ease",
    });
  }
  Object.assign(ring.style, { boxSizing: "border-box", width: `${RING}px`, height: `${RING}px`, border: `1.5px solid ${COLOUR}`, background: "transparent" });
  Object.assign(dot.style, { width: `${DOT}px`, height: `${DOT}px`, border: "0", background: COLOUR });
  document.body.append(ring, dot); // the ring first, so the dot paints on top

  let x = -100, y = -100, rx = -100, ry = -100, s = 1, over = false, raf = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    x = e.clientX;
    y = e.clientY;
    over = !!(document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest("a, button, input");
    ring.style.opacity = dot.style.opacity = "1";
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const leave = () => {
    over = false;
    ring.style.opacity = dot.style.opacity = "0";
  };
  const tick = () => {
    rx += (x - rx) * FOLLOW;
    ry += (y - ry) * FOLLOW;
    s += ((over ? GROW : 1) - s) * 0.22;
    ring.style.transform = `translate(${rx - RING / 2}px, ${ry - RING / 2}px) scale(${s})`;
    dot.style.transform = `translate(${x - DOT / 2}px, ${y - DOT / 2}px)`;
    // settled on the pointer: stop until it moves again (no frame work while the mouse rests)
    const settled = Math.abs(x - rx) < 0.1 && Math.abs(y - ry) < 0.1 && Math.abs((over ? GROW : 1) - s) < 0.002;
    raf = settled ? 0 : requestAnimationFrame(tick);
  };
  addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    ring.remove();
    dot.remove();
  };
}

function sync() {
  const want = fine.matches && !calm.matches && !reducedChoice();
  if (want && !teardown) teardown = mount();
  else if (!want && teardown) {
    teardown();
    teardown = null;
  }
}
fine.addEventListener("change", sync);
calm.addEventListener("change", sync);
new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
sync();
