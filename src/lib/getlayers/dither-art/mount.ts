// @ts-nocheck
// GetLayers Dither Art — preset "Warp Grid (Toxic Grid), re-coloured through its own settings", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
import { DotForgeEngine, type DotforgeFrameInput } from "./engine";

// The exact state on screen (effectIndex is 0 — the arrays above hold only this effect).
const input: DotforgeFrameInput = {
  "family": "dither",
  "effectIndex": 0,
  "speed": 1,
  "intensity": 55,
  "scale": 4,
  "targetFps": 60,
  "fgColor": "#00ff66",
  "bgColor": "#001100",
  "accentColor": "#ffff00",
  "accentMix": 30,
  "accentMixMode": "blend",
  "pattern": "crosshatch",
  "threshold": 120,
  "spread": 45,
  "pixelSize": 3,
  "randomness": 0,
  "asciiChars": " .:-=+*#%@",
  "customText": "DOTFORGE",
  "rotateX": 30,
  "rotateY": 0,
  "rotateZ": 0,
  "autoSpin": 30,
  "flatten": 0,
  "postfx": [
    {
      "id": "scanlines",
      "intensity": 50
    },
    {
      "id": "vignette",
      "intensity": 50
    }
  ]
};

// (NUXY host, 2026-12) the only change to the workbench's mount: it takes overrides of the preset's own keys (the
// three colours) and a `still` flag, which paints one frame and runs no loop (reduced motion).
export const mountDotforge = (canvas: HTMLCanvasElement, overrides: Partial<DotforgeFrameInput> = {}, still = false): (() => void) => {
  const engine = new DotForgeEngine(canvas, { ...input, ...overrides });
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    engine.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
    engine.paint();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  let raf = 0;
  let last = performance.now();
  const tick = (now: number) => {
    engine.renderFrame(Math.min(0.05, (now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(tick);
  };
  if (!still) raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    engine.dispose();
  };
};
