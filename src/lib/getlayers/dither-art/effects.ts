// @ts-nocheck
// GetLayers Dither Art — preset "Warp Grid (Toxic Grid), re-coloured through its own settings", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
export type DitherEffect = (
  buf: Float32Array,
  w: number,
  h: number,
  t: number,
  intensity: number,
  scale: number,
) => void;

// 8 — Warp Grid
const warpGrid: DitherEffect = (buf, w, h, t, intensity, scale) => {
  const amp = intensity / 50;
  const gridSize = scale;
  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const wx = nx + Math.sin(ny * 8 + t * 2) * 0.05 * amp;
      const wy = ny + Math.sin(nx * 8 + t * 2) * 0.05 * amp;
      const grid = Math.min(
        Math.abs(Math.sin(wx * gridSize * Math.PI)),
        Math.abs(Math.sin(wy * gridSize * Math.PI)),
      );
      buf[y * w + x] = grid < 0.08 ? 1 : grid < 0.15 ? 0.5 : 0;
    }
  }
};

/** Only the active effect is included — it sits at index 0. */
export const DITHER_EFFECTS: readonly DitherEffect[] = [warpGrid];
