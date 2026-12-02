// @ts-nocheck
// GetLayers Dither Art — preset "Warp Grid (Toxic Grid), re-coloured through its own settings", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
export type PostFxId =
  | "bloom"
  | "chromaticAberration"
  | "rgbSplit"
  | "grain"
  | "scanlines"
  | "vignette"
  | "crt"
  | "colorOverlay"
  | "blur"
  | "zoomBlur"
  | "noiseBlur"
  | "fog"
  | "gridLines"
  | "glitch"
  | "pixelate"
  | "posterize"
  | "invert"
  | "filmDust"
  | "lightLeak"
  | "retroScreen"
  | "waveDistort"
  | "sharpen"
  | "emboss"
  | "halftone"
  | "crtCurvature"
  | "matrixRain"
  | "godRays";

/** Canonical pass order — the descriptor array the reference declares. */
export const POSTFX_ORDER: readonly PostFxId[] = [
  "bloom",
  "chromaticAberration",
  "rgbSplit",
  "grain",
  "scanlines",
  "vignette",
  "crt",
  "colorOverlay",
  "blur",
  "zoomBlur",
  "noiseBlur",
  "fog",
  "gridLines",
  "glitch",
  "pixelate",
  "posterize",
  "invert",
  "filmDust",
  "lightLeak",
  "retroScreen",
  "waveDistort",
  "sharpen",
  "emboss",
  "halftone",
  "crtCurvature",
  "matrixRain",
  "godRays",
];

export interface PostFxItem {
  id: PostFxId;
  /** 0–100. */
  intensity: number;
  color?: string;
  color1?: string;
  color2?: string;
  blob1Pos?: string;
  blob1Color?: string;
  blob1Opacity?: number;
  blob2Pos?: string;
  blob2Color?: string;
  blob2Opacity?: number;
}

type Impl = (
  self: PostFX,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  i: number,
  time: number,
  fx: PostFxItem,
) => void;

/**
 * The post-processing engine. Owns the two scratch canvases (§5 `ensureTmp` —
 * singletons, cleared on resize) and the frame-quantised `hash` that drives the
 * reproducible randomness in noiseBlur / glitch / filmDust / matrixRain.
 */
export class PostFX {
  private tmp1: HTMLCanvasElement | null = null;
  private tmp2: HTMLCanvasElement | null = null;
  ctx1: CanvasRenderingContext2D | null = null;
  ctx2: CanvasRenderingContext2D | null = null;
  private grainTile: HTMLCanvasElement | null = null;
  // Accessed by the pass implementations (declared outside the class).
  rainBuf: HTMLCanvasElement | null = null;
  rainCtx: CanvasRenderingContext2D | null = null;
  frame = 0;

  private ensureTmp(w: number, h: number): void {
    if (!this.tmp1) {
      this.tmp1 = document.createElement("canvas");
      this.ctx1 = this.tmp1.getContext("2d", { willReadFrequently: true });
      this.tmp2 = document.createElement("canvas");
      this.ctx2 = this.tmp2.getContext("2d");
    }
    if (this.tmp1!.width !== w || this.tmp1!.height !== h) {
      this.tmp1!.width = w;
      this.tmp1!.height = h;
      this.tmp2!.width = w;
      this.tmp2!.height = h;
    }
  }

  /** Double xorshift-multiply masked to 16 bits (§5). */
  hash(n: number): number {
    let x = (n | 0) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
    x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
    return ((x ^ (x >>> 15)) & 0xffff) / 0xffff;
  }

  grainPattern(): HTMLCanvasElement {
    if (this.grainTile) return this.grainTile;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    const img = g.createImageData(256, 256);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = (Math.random() * 255) | 0;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.grainTile = c;
    return c;
  }

  process(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    stack: PostFxItem[],
  ): void {
    if (!stack.length) return;
    this.ensureTmp(w, h);
    this.frame++;
    for (const id of POSTFX_ORDER) {
      const fx = stack.find((s) => s.id === id);
      if (!fx) continue;
      const impl = IMPLS[id];
      if (!impl) continue;
      try {
        ctx.save();
        impl(this, ctx, w, h, fx.intensity, time, fx);
      } catch {
        // A throwing pass is skipped, not fatal.
      } finally {
        ctx.restore();
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.filter = "none";
      }
    }
  }
}

// Only the passes this look uses. `PostFX.process` walks POSTFX_ORDER and
// skips ids missing here.
const IMPLS: Partial<Record<PostFxId, Impl>> = {
  scanlines: (ctx0, ctx, w, h, i, time) => {
    void ctx0;
    const gap = Math.max(2, 4 - Math.floor(i / 30));
    ctx.fillStyle = `rgba(0,0,0,${0.15 + i / 400})`;
    for (let y = 0; y < h; y += gap) ctx.fillRect(0, y, w, 1);
    const barY = ((time * 80) % (h + 40)) - 20;
    const g = ctx.createLinearGradient(0, barY, 0, barY + 40);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, `rgba(255,255,255,${i / 500})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, barY, w, 40);
  },

  vignette: (_self, ctx, w, h, i) => {
    const max = Math.max(w, h);
    const g = ctx.createRadialGradient(
      w / 2,
      h / 2,
      max * (0.5 - i / 200),
      w / 2,
      h / 2,
      max * 0.75,
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${0.3 + i / 140})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  },
};
