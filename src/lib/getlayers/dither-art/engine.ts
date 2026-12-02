// @ts-nocheck
// GetLayers Dither Art — preset "Warp Grid (Toxic Grid), re-coloured through its own settings", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
import { type AccentMixMode, applyToBuffer, type DitherColors, type DitherPattern, patternIsAscii, renderAscii, renderToImageData3, type RGB } from "./dither";
import { DITHER_EFFECTS } from "./effects";
import { type DirectParams, OTHER_EFFECTS } from "./other-effects";
import { PostFX, type PostFxItem } from "./postfx";

/** The resolved per-frame state the engine renders. Built by the stage from the
 *  UI settings + the effect catalogue, so the engine never looks names up. */
export interface DotforgeFrameInput {
  family: "dither" | "other";
  /** Index within the family's effect array. */
  effectIndex: number;
  speed: number;
  intensity: number;
  scale: number;
  targetFps: number;
  fgColor: string;
  bgColor: string;
  accentColor: string;
  accentMix: number;
  accentMixMode: AccentMixMode;
  pattern: DitherPattern;
  threshold: number;
  spread: number;
  pixelSize: number;
  randomness: number;
  asciiChars: string;
  customText: string;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  autoSpin: number;
  flatten: number;
  postfx: PostFxItem[];
}

const MAX_LONG = 460;

const hexToRgb = (hex: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export class DotForgeEngine {
  private display: HTMLCanvasElement;
  private dctx: CanvasRenderingContext2D;
  private work: HTMLCanvasElement;
  private wctx: CanvasRenderingContext2D;
  private post = new PostFX();
  private buf: Float32Array = new Float32Array(1);

  private W = 1;
  private H = 1;
  private dispW = 1;
  private dispH = 1;

  private input: DotforgeFrameInput;
  private colors: DitherColors;

  private time = 0;
  private drawAcc = 0;

  constructor(canvas: HTMLCanvasElement, input: DotforgeFrameInput) {
    this.display = canvas;
    const d = canvas.getContext("2d");
    if (!d) throw new Error("DotForge: no 2D context");
    this.dctx = d;
    this.work = document.createElement("canvas");
    const w = this.work.getContext("2d", { willReadFrequently: true });
    if (!w) throw new Error("DotForge: no working 2D context");
    this.wctx = w;
    this.input = input;
    this.colors = this.resolveColors(input);
  }

  private resolveColors(input: DotforgeFrameInput): DitherColors {
    return {
      fg: hexToRgb(input.fgColor),
      bg: hexToRgb(input.bgColor),
      accent: hexToRgb(input.accentColor),
    };
  }

  /** Whole-state push — one call per change (mirrors the other tool engines). */
  apply(input: DotforgeFrameInput): void {
    this.input = input;
    this.colors = this.resolveColors(input);
  }

  /** Size the display + internal buffers. `dpr` scales the display backing
   *  store; the internal render resolution is bounded by {@link MAX_LONG}. */
  resize(cssW: number, cssH: number, dpr: number): void {
    if (cssW <= 0 || cssH <= 0) return;
    this.dispW = Math.round(cssW * dpr);
    this.dispH = Math.round(cssH * dpr);
    this.display.width = this.dispW;
    this.display.height = this.dispH;

    const long = Math.max(cssW, cssH);
    const scale = long > MAX_LONG ? MAX_LONG / long : 1;
    this.W = Math.max(2, Math.round(cssW * scale));
    this.H = Math.max(2, Math.round(cssH * scale));
    this.work.width = this.W;
    this.work.height = this.H;
    if (this.buf.length !== this.W * this.H) {
      this.buf = new Float32Array(this.W * this.H);
    }
  }

  /** Advance time (continuous, so a low FPS limit slows draws not motion) and
   *  draw when the frame budget allows. */
  renderFrame(dt: number): void {
    this.time += dt * this.input.speed;
    this.drawAcc += dt;
    const fps = this.input.targetFps;
    if (fps < 60 && this.drawAcc < 1 / fps) return;
    this.drawAcc = 0;
    this.draw();
  }

  private draw(): void {
    const { W, H, wctx } = this;
    const inp = this.input;

    if (inp.family === "dither") {
      const fn = DITHER_EFFECTS[inp.effectIndex] ?? DITHER_EFFECTS[0];
      fn(this.buf, W, H, this.time, inp.intensity, inp.scale);
      if (patternIsAscii(inp.pattern)) {
        renderAscii(wctx, this.buf, W, H, this.colors, inp.pixelSize, inp.asciiChars);
      } else {
        const bits = applyToBuffer(this.buf, W, H, {
          pattern: inp.pattern,
          threshold: inp.threshold,
          spread: inp.spread,
          pixelSize: inp.pixelSize,
          randomness: inp.randomness,
        });
        const img = renderToImageData3(
          this.buf,
          bits,
          W,
          H,
          this.colors,
          inp.accentMix,
          inp.accentMixMode,
        );
        wctx.putImageData(img, 0, 0);
      }
    } else {
      const fn = OTHER_EFFECTS[inp.effectIndex] ?? OTHER_EFFECTS[0];
      const params: DirectParams = {
        customText: inp.customText,
        rotateX: inp.rotateX,
        rotateY: inp.rotateY,
        rotateZ: inp.rotateZ,
        autoSpin: inp.autoSpin,
        flatten: inp.flatten,
      };
      fn(wctx, W, H, this.time, inp.intensity, inp.scale, this.colors, params);
    }

    this.post.process(wctx, W, H, this.time, inp.postfx);

    // Blit to the display canvas. Dithered frames stay crisp; vector frames
    // smooth. The working canvas is scaled up to the display backing store.
    this.dctx.imageSmoothingEnabled = inp.family === "other";
    this.dctx.clearRect(0, 0, this.dispW, this.dispH);
    this.dctx.drawImage(this.work, 0, 0, W, H, 0, 0, this.dispW, this.dispH);
  }

  /** The engine clock (seconds, speed-scaled) — offline export starts here so
   *  the file begins on the frame the preview is showing. */
  get currentTime(): number {
    return this.time;
  }

  /**
   * Offline export — render the frame at an absolute engine `time` and blit it
   * into `target` (`w`×`h`) with the same filtering the live display uses
   * (nearest for dithered frames, smooth for vector ones). The working
   * resolution is whatever {@link resize} last set, so sizing this engine with
   * the preview's CSS size reproduces the preview's exact pixel grid, just
   * scaled up. Pure function of `time`: every effect/post pass reads it.
   */
  renderAt(time: number, target: CanvasRenderingContext2D, w: number, h: number): void {
    this.time = time;
    this.draw();
    target.imageSmoothingEnabled = this.input.family === "other";
    target.imageSmoothingQuality = "high";
    target.clearRect(0, 0, w, h);
    target.drawImage(this.work, 0, 0, this.W, this.H, 0, 0, w, h);
  }

  /** Render a one-off frame at the current time (for a paused/first paint). */
  paint(): void {
    this.draw();
  }

  dispose(): void {
    this.work.width = 0;
    this.work.height = 0;
  }
}
