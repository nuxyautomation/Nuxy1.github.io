// @ts-nocheck
// GetLayers Dither Art — preset "Warp Grid (Toxic Grid), re-coloured through its own settings", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
import { type RGB } from "./dither";

export interface DirectColors {
  fg: RGB;
  bg: RGB;
  accent: RGB;
}

export interface DirectParams {
  customText: string;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  autoSpin: number;
  flatten: number;
}

export type DirectEffect = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  intensity: number,
  scale: number,
  colors: DirectColors,
  params: DirectParams,
) => void;

/** Only the active effect is included — it sits at index 0. */
export const OTHER_EFFECTS: readonly DirectEffect[] = [];
