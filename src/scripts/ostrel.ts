// Native radios run the still comparison. Only subscribe to movement while a
// moving tier is on screen, and never capture a wheel, scroll or touch gesture.
export function setupCafe(root: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const hero = find(".oc-hero");
  const art = find(".oc-art");
  const arch = find(".oc-arch img");
  const film = find("[data-turn]");
  const bag = find(".oc-bag");
  const replay = find<HTMLButtonElement>("[data-replay]");
  const play = find<HTMLButtonElement>("[data-play]");
  const pause = find<HTMLButtonElement>("[data-pause]");
  const scenes = Array.from(root.querySelectorAll<HTMLInputElement>(".oc-radio"));
  const desktop = matchMedia("(min-width: 680px) and (hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const selected = () => find<HTMLInputElement>(".tl-radio:checked").value;
  let mode = selected();
  let heroVisible = false, artVisible = false, paused = false, active = false;
  let request = 0, anchor = 0, entered = false;
  let timer = 0, decoded = false;
  let strip: HTMLImageElement | undefined;
  let angle = 8, target = 8, sweep = 0, last = 0;
  const spacing = () => Math.min(150, innerHeight * .18);

  // Each frame is a view of the same original object, rendered 3° apart.
  // Keep the static image underneath until the strip is decoded. No frame
  // requests on phones, in reduced/light mode, or just because the page loaded.
  function loadTurn() {
    if (strip) return;
    strip = new Image();
    strip.alt = "";
    strip.src = film.dataset.turn!;
    strip.decode().then(() => {
      decoded = true;
      if (active && mode === "immersive") queue();
    }).catch(() => { root.dataset.noTurn = ""; });
  }

  function queue() {
    if (!request && active) request = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    request = 0;
    if (mode === "signature") {
      const bounds = art.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
      arch.style.transform = `translateY(${-12 * progress}%)`;
      return;
    }
    if (!scenes[0].checked || !decoded || !strip) return;
    if (sweep) {
      const p = Math.min(1, (now - sweep) / 1600);
      target = 8 + Math.sin(p * Math.PI) * 14;
      if (p === 1) sweep = 0;
    }
    // Damping uses elapsed time, so the turn has the same weight at 60 or 120 Hz.
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    angle += (target - angle) * (1 - Math.exp(-12 * dt));
    film.style.transform = `translateX(${-100 * Math.round(angle) / 29}%)`;
    if (!film.firstChild) {
      // Reuse the decoded image, including when browser caching is disabled.
      film.append(strip);
      bag.classList.add("has-film");
    }
    if (sweep || Math.abs(target - angle) > .04) queue();
  }

  function move(e: PointerEvent) {
    if (!scenes[0].checked || e.pointerType !== "mouse") return;
    const rect = art.getBoundingClientRect();
    sweep = 0;
    target = 28 * Math.min(1, Math.max(0, ((e.clientX - rect.left) / rect.width - .18) / .64));
    queue();
  }

  function leave() {
    target = 8;
    queue();
  }

  function scroll() {
    if (mode === "immersive") {
      // Count ordinary page movement from the selected step. Do not consume it.
      const beat = Math.min(2, Math.max(0, Math.round((scrollY - anchor) / spacing())));
      if (!scenes[beat].checked) {
        stopStory();
        scenes[beat].checked = true;
        sweep = 0;
        target = 8;
      }
    }
    queue();
  }

  function align() {
    anchor = scrollY - Math.max(0, scenes.findIndex(s => s.checked)) * spacing();
  }

  function stopStory() {
    clearTimeout(timer);
    timer = 0;
    delete root.dataset.playing;
  }

  // On touch screens the initial view stays still. Playback only crossfades
  // the same three photographs that the manual controls already use.
  function advance(index: number) {
    if (index === scenes.length) return stopStory();
    scenes[index].checked = true;
    align();
    timer = window.setTimeout(() => advance(index + 1), index === 0 ? 2600 : 2100);
  }

  function sync() {
    const policy = document.documentElement.dataset.motion;
    const full = (policy === "standard" || policy === "enhanced") && !connection?.saveData;
    const immersive = mode === "immersive";
    const still = !policy || policy === "reduced" || reduce.matches || (immersive && (!desktop.matches || !full));
    if (still) {
      delete root.dataset.effects;
    } else {
      root.dataset.effects = full ? "full" : "light";
    }
    if (still || (immersive && paused)) delete root.dataset.enter;
    // On narrow screens the headline can be fully visible a screenful
    // before the photograph. Only the story needs the artwork on screen.
    const onScreen = (immersive ? artVisible : heroVisible) && !document.hidden;
    root.classList.toggle("run", onScreen);
    replay.hidden = still || immersive;
    play.hidden = !full || reduce.matches || !immersive;
    root.toggleAttribute("data-can-play", !play.hidden);
    if (play.hidden || !onScreen) stopStory();
    pause.hidden = still || !immersive;
    pause.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
    root.toggleAttribute("data-paused", paused && immersive);
    active = onScreen && !still && full && mode !== "business" && !(paused && immersive);
    if (!onScreen || !full || !immersive || still) {
      bag.classList.remove("has-film");
      strip?.remove();
      film.style.removeProperty("transform");
    }
    if (!active || immersive) arch.style.removeProperty("transform");

    window.removeEventListener("scroll", scroll);
    art.removeEventListener("pointermove", move);
    art.removeEventListener("pointerleave", leave);
    cancelAnimationFrame(request);
    request = 0;
    if (onScreen && !entered) {
      entered = true;
      if (!still && !(immersive && paused)) root.dataset.enter = mode;
      if (immersive) {
        align();
        // When the switch is just above the fold, let the whole pouch come
        // into view before the first scroll distance starts counting.
        if (!still && scenes[0].checked) anchor += Math.max(0, art.getBoundingClientRect().bottom - innerHeight + 24);
        sweep = performance.now();
      }
    }
    if (!active) return;
    window.addEventListener("scroll", scroll, { passive: true });
    if (immersive) {
      loadTurn();
      art.addEventListener("pointermove", move);
      art.addEventListener("pointerleave", leave);
    }
    queue();
  }

  function start() {
    stopStory();
    delete root.dataset.enter;
    mode = selected();
    scenes[0].checked = true;
    paused = entered = false;
    target = angle = 8;
    sync();
  }

  root.addEventListener("change", e => {
    const input = e.target as HTMLInputElement;
    if (input.matches(".tl-radio")) start();
    if (input.matches(".oc-radio")) {
      stopStory();
      align();
      sweep = 0;
      leave();
    }
  });
  // Selecting the current chapter again does not fire a radio change event.
  root.addEventListener("click", e => {
    if (timer && (e.target as Element).closest(".oc-rail, .oc-radio")) stopStory();
  });
  play.addEventListener("click", () => {
    if (timer) return stopStory();
    start();
    art.scrollIntoView({ block: "nearest", behavior: "instant" });
    root.dataset.playing = "";
    advance(0);
  });
  replay.addEventListener("click", () => {
    // Keep focus on Replay. If the art is below the fold, bring it into
    // view on explicit replay only. Switching levels never moves the page.
    const rect = art.getBoundingClientRect();
    if (rect.top + rect.height / 2 > innerHeight) {
      art.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
    delete root.dataset.enter;
    void art.offsetWidth;
    start();
  });
  pause.addEventListener("click", () => {
    stopStory();
    paused = !paused;
    sweep = 0;
    align();
    sync();
  });
  const refresh = () => { align(); sync(); };
  desktop.addEventListener("change", refresh);
  reduce.addEventListener("change", refresh);
  window.addEventListener("resize", refresh);
  document.addEventListener("nuxy:motion", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", () => {
    mode = selected();
    refresh();
  });
  sync();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === hero) heroVisible = entry.isIntersecting;
      if (entry.target === art) artVisible = entry.isIntersecting;
    }
    sync();
  }, { rootMargin: "0px 0px -10% 0px" });
  observer.observe(hero);
  observer.observe(art);
}
