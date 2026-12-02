// GetLayers Text Animations, preset "blur-in" (Blur In): "text resolves out of a soft blur, letter by letter", from
// its prompt (getlayers_tool_look text_animation, 2026-12-01): every letter springs from { opacity 0, blur(8px) } to
// { opacity 1, blur(0px) } with tension 200, friction 24 and a 25 ms stagger, once.
// The prompt's spring-text-engine is a React component; this site has no React and its headings are server-rendered
// text that must read without JavaScript, so the same spring (react-spring's integrator: mass 1, the given tension
// and friction) runs here in plain script. Documented in docs/flagship-redesign-2026-12.md (workbench report).
// Rules kept from the site:
// - the heading's text never changes (each letter is wrapped, words and spaces stay, so textContent is the same);
//   while it is split, the heading is named by an aria-label holding its own text and the letter spans are hidden
//   from assistive tech (some screen readers read split letters one by one); when the letters have landed the
//   original markup and attributes are put back;
// - nothing animates under reduced motion (the device setting or the footer's Motion choice);
// - a heading already on screen when the page opens is left alone, so the first screen (and its LCP, the hero
//   title) paints at once; only headings that scroll in later play;
// - a heading is split only on the frame its letters start, so it never sits blank waiting for a busy main thread.
// A clipped gradient ink (Base.astro: h1/h2) is clipped to every glyph inside the heading, so while letters play the
// heading's own ink is switched off (.blur-run) and each letter carries its slice of the same gradient.
const TENSION = 200;
const FRICTION = 24;
const STAGGER = 25; // ms
const BLUR = 8; // px

const reduced = () =>
  document.documentElement.dataset.motion === "reduced" || matchMedia("(prefers-reduced-motion: reduce)").matches;

type Split = { letters: { el: HTMLElement; ink: HTMLElement | null }[]; restore: () => void };

/** the nearest element (the heading or inside it) that paints its text with a clipped background */
function inkSource(from: Element | null, h: HTMLElement): HTMLElement | null {
  for (let a = from; a; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (cs.webkitTextFillColor === "rgba(0, 0, 0, 0)" && cs.backgroundImage !== "none") return a as HTMLElement;
    if (cs.webkitTextFillColor !== "rgba(0, 0, 0, 0)") return null; // a solid ink (the serif word) wins
    if (a === h) break;
  }
  return null;
}

function split(h: HTMLElement): Split {
  const original = [...h.childNodes].map((n) => n.cloneNode(true));
  const label = h.getAttribute("aria-label");
  h.setAttribute("aria-label", label ?? (h.textContent ?? "").replace(/\s+/g, " ").trim());
  const letters: Split["letters"] = [];
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? "";
        if (!text.trim()) continue;
        const ink = inkSource(child.parentElement, h);
        const frag = document.createDocumentFragment();
        for (const part of text.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(part);
            continue;
          }
          const word = document.createElement("span");
          word.className = "bw";
          word.setAttribute("aria-hidden", "true");
          for (const ch of part) {
            const l = document.createElement("span");
            l.className = "bl";
            l.textContent = ch;
            word.append(l);
            letters.push({ el: l, ink });
          }
          frag.append(word);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && !(child as Element).matches("svg, img, br")) walk(child);
    }
  };
  walk(h);
  h.classList.add("blur-run");
  return {
    letters,
    restore: () => {
      h.replaceChildren(...original);
      if (label === null) h.removeAttribute("aria-label");
      h.classList.remove("blur-run");
    },
  };
}

/** gives each letter its slice of its ink's gradient, measured now (fonts and layout settled) */
function inkLetters(s: Split) {
  const boxes = new Map<HTMLElement, { r: DOMRect; img: string }>();
  for (const { ink } of s.letters) {
    if (!ink) continue;
    let b = boxes.get(ink);
    if (!b) boxes.set(ink, (b = { r: ink.getBoundingClientRect(), img: getComputedStyle(ink).backgroundImage }));
  }
  const rects = s.letters.map(({ el }) => el.getBoundingClientRect());
  s.letters.forEach(({ el, ink }, i) => {
    if (!ink) return;
    const b = boxes.get(ink)!;
    el.style.backgroundImage = b.img;
    el.style.backgroundSize = `${b.r.width}px ${b.r.height}px`;
    el.style.backgroundPosition = `${b.r.left - rects[i].left}px ${b.r.top - rects[i].top}px`;
  });
}

// the split a heading is playing, so a Motion change or a jump past it can put its markup back mid-animation
const playing = new WeakMap<HTMLElement, Split>();
function settle(h: HTMLElement) {
  playing.get(h)?.restore();
  playing.delete(h);
  h.dataset.blurIn = "done";
}

/** Splits the heading on the frame its letters start, not before, so until then it shows its real text (split
 *  early, a heading sat blank while a busy main thread, three.js compiling next to it, held that frame back: up to
 *  2.4 s on a phone, critique 2026-12-01). When the frame comes late and the heading is already well inside the
 *  screen, the visitor has read it: it stays as it is. */
function play(h: HTMLElement) {
  if (h.dataset.blurIn === "done") return;
  h.dataset.blurIn = "done";
  if (reduced()) return;
  requestAnimationFrame(() => {
    if (reduced() || h.getBoundingClientRect().top < innerHeight * 0.75) return;
    const s = split(h);
    playing.set(h, s);
    inkLetters(s);
    const t0 = performance.now();
    const items = s.letters.map(({ el }, i) => ({ el, start: t0 + i * STAGGER, x: 0, v: 0 }));
    let last = t0;
    const step = (now: number) => {
      if (playing.get(h) !== s) return; // settled meanwhile: its markup is already back
      // wall-clock time: after the main thread was held up (an effect starting next door), the letters are where they
      // would have been, so the heading lands at once instead of crawling in after the wait
      const from = last;
      last = now;
      let moving = false;
      for (const it of items) {
        if (now < it.start) {
          moving = true;
          continue;
        }
        const dt = Math.min(1, (now - Math.max(from, it.start)) / 1000); // a letter moves from its own start
        // a damped spring toward 1 (react-spring: mass 1), integrated in 1 ms steps for stability
        for (let t = 0; t < dt; t += 0.001) {
          const a = -TENSION * (it.x - 1) - FRICTION * it.v;
          it.v += a * 0.001;
          it.x += it.v * 0.001;
        }
        if (Math.abs(it.x - 1) < 0.001 && Math.abs(it.v) < 0.001) it.x = 1;
        else moving = true;
        it.el.style.opacity = String(Math.min(1, Math.max(0, it.x)));
        it.el.style.filter = it.x >= 1 ? "" : `blur(${Math.max(0, BLUR * (1 - it.x)).toFixed(2)}px)`;
      }
      if (moving) requestAnimationFrame(step);
      else settle(h);
    };
    requestAnimationFrame(step);
  });
}

const heads = [...document.querySelectorAll<HTMLElement>("main h1, main h2")].filter((h) => !h.closest("[data-no-blur-in]"));
if (heads.length && !reduced()) {
  // play a heading as it comes in at the bottom edge (it is split on that frame); none plays while the page loads, so
  // the blur never competes with the first screen (Lighthouse, /pricing/ on a phone: TBT 36-71 ms, against 157-308 ms when a
  // heading just below the fold played during load)
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const h = e.target as HTMLElement;
        if (e.isIntersecting) {
          io.unobserve(h);
          play(h);
        } else if (e.boundingClientRect.bottom < 0) {
          // jumped past it (an in-page link): shown as it is, never played behind the visitor's back
          io.unobserve(h);
          settle(h);
        }
      }
    },
    { rootMargin: "0px" },
  );
  const fold = innerHeight;
  for (const h of heads) {
    if (h.getBoundingClientRect().top < fold) continue; // any part on the first screen: painted as it is
    io.observe(h);
  }
  // the visitor switching Motion to Reduced lands every heading at once
  new MutationObserver(() => {
    if (!reduced()) return;
    for (const h of heads) settle(h);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
}
