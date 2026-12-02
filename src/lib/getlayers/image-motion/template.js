// @ts-nocheck
// GetLayers Image Motion — preset "card-tunnel (Corridor)", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
// ── Shared helpers — src/lib/motion-templates/core.ts (minified names)
/*
 * Legend:
 *   We  clamp01(x)
 *   Ci  cubic-bezier easing (Newton + bisection)
 *   H6  easing table
 *   w5  pick an easing by name (+ custom amount / bezier)
 *   H   numeric param (params, id, default)
 *   he  string param (params, id, default)
 *   Bm  boolean param (params, id, default)
 *   k5  u = min(w, h) / 100 — the '1%' unit every size uses
 *   Xa  rounded-rect path (ctx, x, y, w, h, r)
 *   Y6  object-fit: cover (+ zoom / pan)
 *   M5  card shadow (shadowOffsetX = 1e5 trick: shape drawn off-screen, only its shadow lands)
 *   Ds  draw media cover-fitted inside a rounded clip
 *   Re  draw one card (ctx, img, slot, rect, radius, { alpha, shadow, zoom, panX, panY }) — grey placeholder when img is missing
 *   He  frame start: clear, paint background, set shadow, offset → { u, content, radius, ease, shadow }
 *   je  images[i % images.length]
 */

function We(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

const _5 = (t) => t;

const Va = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const D6 = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const Hm = (t) => 1 + 3.2 * Math.pow(t - 1, 3) + 2.2 * Math.pow(t - 1, 2);

const P6 = (t) => {
  const n = 2.5949095;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((n + 1) * 2 * t - n)) / 2
    : (Math.pow(2 * t - 2, 2) * ((n + 1) * (t * 2 - 2) + n) + 2) / 2;
};

const L6 = (t) =>
  t < 1 / 2.75
    ? 7.5625 * t * t
    : t < 2 / 2.75
      ? 7.5625 * (t -= 1.5 / 2.75) * t + 0.75
      : t < 2.5 / 2.75
        ? 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375
        : 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;

const U6 = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const e = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * e) + 1;
};

function Ci(t, e, n, a) {
  const r = 3 * t,
    o = 3 * (n - t) - r,
    c = 1 - r - o,
    d = 3 * e,
    h = 3 * (a - e) - d,
    f = 1 - d - h,
    p = (y) => ((c * y + o) * y + r) * y,
    m = (y) => ((f * y + h) * y + d) * y,
    b = (y) => (3 * c * y + 2 * o) * y + r;
  return (y) => {
    if (y <= 0) return 0;
    if (y >= 1) return 1;
    let _ = y;
    for (let E = 0; E < 6; E++) {
      const T = p(_) - y;
      if (Math.abs(T) < 1e-5) return m(_);
      const k = b(_);
      if (Math.abs(k) < 1e-6) break;
      _ -= T / k;
    }
    let x = 0,
      w = 1;
    for (_ = y; w - x > 1e-5;) (p(_) < y ? (x = _) : (w = _), (_ = (x + w) / 2));
    return m(_);
  };
}

function I6(t) {
  const e = t.split(",").map(Number);
  return e.length !== 4 || e.some(Number.isNaN)
    ? null
    : [Math.min(1, Math.max(0, e[0])), e[1], Math.min(1, Math.max(0, e[2])), e[3]];
}

const H6 = {
  linear: _5,
  smooth: Va,
  natural: Ci(0.4, 0, 0.2, 1),
  slowdown: Ci(0, 0, 0.35, 1),
  snappy: D6,
  accelerate: Ci(0.55, 0, 0.85, 0.3),
  overshoot: Hm,
  bounce: L6,
  elastic: U6,
  impulse: Ci(0.5, -0.6, 0.3, 1),
  swing: P6,
};

function w5(t, e = 60, n = "") {
  if (t === "custom") {
    const a = I6(n);
    if (a) return Ci(...a);
    const r = Math.max(-100, Math.min(100, e)) / 100;
    if (r === 0) return _5;
    const o = 1 + Math.abs(r) * 4;
    return r > 0 ? (c) => 1 - Math.pow(1 - c, o) : (c) => Math.pow(c, o);
  }
  return H6[t] ?? Va;
}

function H(t, e, n) {
  const a = t[e];
  return typeof a == "number" ? a : n;
}

function he(t, e, n) {
  const a = t[e];
  return typeof a == "string" ? a : n;
}

function Bm(t, e, n) {
  const a = t[e];
  return typeof a == "boolean" ? a : n;
}

function k5(t, e) {
  return Math.min(t, e) / 100;
}

function G6(t, e, n) {
  const a = k5(t, e) * n;
  return { x: a, y: a, w: t - a * 2, h: e - a * 2 };
}

function Fm(t) {
  return "videoWidth" in t ? { w: t.videoWidth, h: t.videoHeight } : { w: t.width, h: t.height };
}

function Xa(t, e, n, a, r, o) {
  const c = Math.max(0, Math.min(o, a / 2, r / 2));
  if ((t.beginPath(), typeof t.roundRect == "function")) {
    t.roundRect(e, n, a, r, c);
    return;
  }
  (t.moveTo(e + c, n),
    t.arcTo(e + a, n, e + a, n + r, c),
    t.arcTo(e + a, n + r, e, n + r, c),
    t.arcTo(e, n + r, e, n, c),
    t.arcTo(e, n, e + a, n, c),
    t.closePath());
}

function Y6(t, e, n, a, r = 1, o = 0, c = 0) {
  const d = Math.max(n / t, a / e) * Math.max(r, 1e-4),
    h = n / d,
    f = a / d,
    p = (t - h) / 2,
    m = (e - f) / 2;
  return {
    sx: p * (1 + Math.max(-1, Math.min(1, o))),
    sy: m * (1 + Math.max(-1, Math.min(1, c))),
    sw: h,
    sh: f,
  };
}

let jc = null;

function W6(t) {
  jc = t;
}

let T5 = !1;

function V6(t) {
  T5 = t;
}

function M5(t, e, n, a, r) {
  const o = r.unit > 0 ? a / r.unit : 1;
  (t.save(), (t.shadowColor = r.color), (t.shadowBlur = r.blur * o));
  let c = 0,
    d = 0,
    h = !1;
  const f = 1e5;
  try {
    const m = t.getTransform(),
      b = m.a * m.d - m.b * m.c;
    b && ((c = (-f * m.d) / b), (d = (f * m.b) / b), (h = !0));
  } catch {}
  ((t.shadowOffsetX = (h ? f : 0) + r.offX), (t.shadowOffsetY = r.offY));
  const p = h ? r.spread : Math.min(r.spread, -1);
  (Xa(t, e.x + c - p, e.y + d - p, Math.max(0, e.w + p * 2), Math.max(0, e.h + p * 2), Math.max(0, n + p)),
    (t.fillStyle = "#000"),
    t.fill(),
    t.restore());
}

function qm(t, e, n, a) {
  (t.save(), Xa(t, e.x, e.y, e.w, e.h, n), t.clip());
  const r = 30 + ((a * 11) % 30);
  ((t.fillStyle = `hsl(230, 6%, ${r}%)`), t.fillRect(e.x, e.y, e.w, e.h), t.restore());
}

function Ds(t, e, n, a, r = {}) {
  if (n.w <= 0 || n.h <= 0) return;
  const o = r.alpha ?? 1;
  if (o <= 0) return;
  const c = e ? Fm(e) : null;
  if (!e || !c || c.w <= 0 || c.h <= 0) {
    (t.save(), (t.globalAlpha *= o), qm(t, n, a, 0), t.restore());
    return;
  }
  const d = Y6(c.w, c.h, n.w, n.h, r.zoom, r.panX, r.panY);
  (t.save(),
    (t.globalAlpha *= o),
    Xa(t, n.x, n.y, n.w, n.h, a),
    t.clip(),
    t.drawImage(e, d.sx, d.sy, d.sw, d.sh, n.x, n.y, n.w, n.h),
    t.restore());
}

function Re(t, e, n, a, r, o = {}) {
  if (a.w <= 0 || a.h <= 0) return;
  const c = o.alpha ?? 1;
  if (c <= 0) return;
  const d = e ? Fm(e) : null,
    h = e && d && d.w > 0 && d.h > 0;
  if (T5 && h) {
    const f = d.w / d.h;
    let p = a.w,
      m = a.h;
    (p / m > f ? (p = m * f) : (m = p / f),
      (a = { x: a.x + (a.w - p) / 2, y: a.y + (a.h - m) / 2, w: p, h: m }));
  }
  (t.save(),
    (t.globalAlpha *= c),
    o.shadow && o.shadow > 0 && jc && M5(t, a, r, o.shadow, jc),
    h ? Ds(t, e, a, r, { zoom: o.zoom, panX: o.panX, panY: o.panY }) : qm(t, a, r, n),
    t.restore());
}

const om = [
  {
    id: "dusk",
    label: "Dusk",
    angle: 135,
    stops: [
      { at: 0, color: "#2b1055" },
      { at: 1, color: "#7597de" },
    ],
  },
  {
    id: "ember",
    label: "Ember",
    angle: 135,
    stops: [
      { at: 0, color: "#f12711" },
      { at: 1, color: "#f5af19" },
    ],
  },
  {
    id: "mint",
    label: "Mint",
    angle: 135,
    stops: [
      { at: 0, color: "#0f2027" },
      { at: 0.5, color: "#203a43" },
      { at: 1, color: "#2c5364" },
    ],
  },
  {
    id: "grape",
    label: "Grape",
    angle: 135,
    stops: [
      { at: 0, color: "#41295a" },
      { at: 1, color: "#2f0743" },
    ],
  },
  {
    id: "peach",
    label: "Peach",
    angle: 135,
    stops: [
      { at: 0, color: "#ee9ca7" },
      { at: 1, color: "#ffdde1" },
    ],
  },
  {
    id: "slate",
    label: "Slate",
    angle: 135,
    stops: [
      { at: 0, color: "#232526" },
      { at: 1, color: "#414345" },
    ],
  },
  {
    id: "halo",
    label: "Halo",
    angle: 0,
    radial: !0,
    stops: [
      { at: 0, color: "#3a3a5a" },
      { at: 1, color: "#0d0d14" },
    ],
  },
];

function X6(t) {
  return om.find((e) => e.id === t);
}

function J6(t) {
  try {
    const e = JSON.parse(t);
    if (!e || !Array.isArray(e.stops) || e.stops.length < 2) return null;
    const n = e.stops
      .filter((a) => a && typeof a.color == "string")
      .map((a) => ({ at: Math.min(1, Math.max(0, Number(a.at) || 0)), color: a.color }));
    return n.length < 2
      ? null
      : { id: "custom", label: "Custom", angle: Number(e.angle) || 0, radial: !!e.radial, stops: n };
  } catch {
    return null;
  }
}

function Z6(t, e, n, a) {
  let r;
  if (a.radial) {
    const o = Math.hypot(e, n) / 2;
    r = t.createRadialGradient(e / 2, n / 2, 0, e / 2, n / 2, o);
  } else {
    const o = (a.angle * Math.PI) / 180,
      c = e / 2,
      d = n / 2,
      h = (Math.abs(Math.cos(o)) * e + Math.abs(Math.sin(o)) * n) / 2,
      f = Math.cos(o) * h,
      p = Math.sin(o) * h;
    r = t.createLinearGradient(c - f, d - p, c + f, d + p);
  }
  for (const o of a.stops) r.addColorStop(o.at, o.color);
  ((t.fillStyle = r), t.fillRect(0, 0, e, n));
}

function sz(t, e) {
  const n = /^#?([0-9a-f]{6})$/i.exec(t.trim());
  if (!n) return `rgba(0,0,0,${e})`;
  const a = parseInt(n[1], 16);
  return `rgba(${(a >> 16) & 255},${(a >> 8) & 255},${a & 255},${e})`;
}

function He(t) {
  const { ctx: e, width: n, height: a, params: r } = t;
  try {
    ((e.imageSmoothingEnabled = !0), (e.imageSmoothingQuality = "high"));
  } catch {}
  (e.setTransform(1, 0, 0, 1, 0, 0),
    e.clearRect(0, 0, n, a),
    (e.fillStyle = he(r, "background", "#101014")),
    e.fillRect(0, 0, n, a));
  const o = he(r, "backgroundType", "color");
  if (o === "gradient") {
    const p = he(r, "backgroundGradient", ""),
      m = p === "custom" ? J6(he(r, "backgroundGradientCustom", "")) : X6(p);
    m && Z6(e, n, a, m);
  } else
    (o === "image" || o === "preset") && t.background && Ds(e, t.background, { x: 0, y: 0, w: n, h: a }, 0);
  const c = k5(n, a),
    d = Bm(r, "shadowEnabled", !1);
  (W6(
    d
      ? {
          offX: c * H(r, "shadowX", 0),
          offY: c * H(r, "shadowY", 1),
          blur: c * H(r, "shadowBlur", 1.5),
          spread: c * H(r, "shadowSpread", -0.25),
          color: sz(he(r, "shadowColor", "#000000"), H(r, "shadowOpacity", 40) / 100),
          unit: c,
        }
      : null,
  ),
    V6(he(r, "cardAspect", "") === "auto"));
  const h = c * H(r, "offsetX", 0),
    f = c * H(r, "offsetY", 0);
  return (
    (h || f) && e.translate(h, f),
    {
      u: c,
      content: G6(n, a, H(r, "padding", 6)),
      radius: c * H(r, "cornerRadius", 3),
      easeName: he(r, "easing", "smooth"),
      ease: w5(he(r, "easing", "smooth"), H(r, "easeAmount", 60), he(r, "easeBezier", "")),
      shadow: d ? c : 0,
    }
  );
}

function je(t, e) {
  return t.images[e % t.images.length] ?? null;
}

// ── The template — src/lib/motion-templates/presets/01-3d-and-perspective/card-tunnel.ts

const _i = new Map();

const Cj = 24e6;

let B0 = 0;

const cw = new WeakMap();

let Oj = 1;

function $j(t) {
  if (!t) return "ph";
  let e = cw.get(t);
  return (e || ((e = Oj++), cw.set(t, e)), String(e));
}

let cr = null;

function zj(t, e, n) {
  const a = Math.max(2, Math.ceil(t * n)),
    r = Math.max(2, Math.ceil(e * n));
  if ((cr || (cr = Gm(a, r)), !cr)) return null;
  const o = cr.canvas;
  return (
    o.width < a || o.height < r
      ? ((o.width = Math.max(o.width, a)), (o.height = Math.max(o.height, r)))
      : (cr.ctx.setTransform(1, 0, 0, 1, 0, 0), cr.ctx.clearRect(0, 0, a, r)),
    cr
  );
}

const Md = new Map();

function jj(t, e) {
  const n = `${t}x${e}`;
  let a = Md.get(n);
  if (!a) {
    const r = Gm(t, e);
    if (!r) return null;
    (Md.size > 32 && Md.clear(), Md.set(n, (a = r)));
  }
  return (a.ctx.clearRect(0, 0, t, e), a);
}

function Gm(t, e) {
  let n;
  if (typeof OffscreenCanvas < "u") n = new OffscreenCanvas(t, e);
  else if (typeof document < "u") ((n = document.createElement("canvas")), (n.width = t), (n.height = e));
  else return null;
  const a = n.getContext("2d");
  return a ? { canvas: n, ctx: a } : null;
}

const bE = {
  id: "card-tunnel",
  name: "Corridor",
  description: "Glide down a passage of cards toward a distant vanishing point.",
  slotCount: 8,
  slotRange: { min: 4, max: 16 },
  defaultDuration: 20,
  params: [
    {
      type: "number",
      id: "cornerRadius",
      label: "Corner radius",
      default: 1.5,
      min: 0,
      max: 12,
      step: 0.5,
      unit: "%",
    },
    {
      type: "number",
      id: "tunnelSize",
      label: "Tunnel size",
      default: 90,
      min: 60,
      max: 120,
      step: 2,
      unit: "%",
    },
    {
      type: "number",
      id: "cardLength",
      label: "Card length",
      default: 55,
      min: 30,
      max: 90,
      step: 5,
      unit: "%",
    },
    { type: "number", id: "gap", label: "Gap", default: 10, min: 2, max: 20, step: 1, unit: "%" },
    {
      type: "number",
      id: "depthFade",
      label: "Depth fade",
      default: 45,
      min: 0,
      max: 100,
      step: 5,
      unit: "%",
    },
    {
      type: "select",
      id: "direction",
      label: "Direction",
      default: "forward",
      options: [
        { value: "forward", label: "Forward" },
        { value: "backward", label: "Backward" },
      ],
    },
  ],
  render(t) {
    const { ctx: e, t: n, width: a, height: r, params: o } = t,
      MS = Math.max(1, t.meshScale ?? 1),
      c = He(t),
      d = H(o, "tunnelSize", 90) / 100,
      h = (a / 2) * d,
      f = (r / 2) * d,
      p = Math.min(a, r),
      m = p * (H(o, "cardLength", 55) / 100),
      b = H(o, "gap", 10) / 100,
      y = m * (1 - b),
      _ = 2 * f * (1 - b),
      x = 2 * h * (1 - b),
      w = H(o, "depthFade", 45) / 100,
      E = he(o, "direction", "forward") === "forward" ? 1 : -1,
      T = a / 2,
      k = r / 2;
    let A = 1;
    try {
      const F = e.getTransform();
      A = Math.hypot(F.a, F.b) || 1;
    } catch {}
    const C = Math.max(4, t.images.length),
      I = Math.max(1, Math.round(C / 4)),
      z = (F) => ((F % C) + C) % C,
      B = p * 0.18,
      O = p * 4.5,
      $ = E * n * m * C,
      L = [
        { side: !0, s: -1, farAnchor: !1 },
        { side: !0, s: 1, farAnchor: !0 },
        { side: !1, s: -1, farAnchor: !1 },
        { side: !1, s: 1, farAnchor: !0 },
      ],
      X = Math.floor((B + $) / m) - 1,
      Y = Math.ceil((O + $) / m);
    for (let F = Y; F >= X; F--) {
      const Q = (F + 0.5) * m - $,
        P = Math.max(Q - y / 2, B),
        q = Q + y / 2;
      if (q <= P || P > O) continue;
      const W = We((Q - B) / (O - B)),
        V = (1 - w * Math.pow(W, 1.2)) * We((O - Q) / (m * 0.9));
      if (V <= 0.004) continue;
      const K = p / Math.max(B, Q - y / 2),
        M = Math.max(0, Math.floor(T - h * K)),
        U = Math.max(0, Math.floor(k - f * K)),
        N = Math.min(a, Math.ceil(T + h * K)) - M,
        j = Math.min(r, Math.ceil(k + f * K)) - U,
        Z = V < 0.99 && N > 0 && j > 0 ? zj(N, j, A) : null,
        ne = Z ? Z.ctx : e;
      Z && ne.setTransform(A, 0, 0, A, -M * A, -U * A);
      for (let le = 0; le < 4; le++) {
        const te = L[le],
          se = te.side ? h : f,
          re = te.side ? a / 2 : r / 2;
        if ((p * se) / q > re + 4) continue;
        const fe = z(F + le * I),
          ge = je(t, fe),
          _e = te.side ? _ : x,
          be = p * se * (1 / P - 1 / q),
          Ee = (p * _e) / Math.min(P, q),
          ye = Math.max(be / y, Ee / _e) * A,
          ke = Math.max(y, _e),
          Se = Math.min(2048, Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(1, ke * ye))))) / ke,
          $e = Math.max(8, Math.round(y * Se)),
          Fe = Math.max(8, Math.round(_e * Se)),
          Ge = te.side ? $e : Fe,
          Ze = te.side ? Fe : $e,
          Xe = c.radius * Se,
          Rt = typeof HTMLVideoElement < "u" && ge instanceof HTMLVideoElement;
        let bt = null;
        if (Rt) {
          const Ae = jj(Ge, Ze);
          Ae && (Re(Ae.ctx, ge, fe, { x: 0, y: 0, w: Ge, h: Ze }, Xe), (bt = Ae));
        } else {
          const Ae = `${$j(ge)}|${fe}|${Ge}x${Ze}|${Math.round(Xe)}`;
          let Qe = _i.get(Ae);
          if (Qe) (_i.delete(Ae), _i.set(Ae, Qe));
          else {
            const Be = Gm(Ge, Ze);
            if (Be)
              for (
                Re(Be.ctx, ge, fe, { x: 0, y: 0, w: Ge, h: Ze }, Xe),
                  Qe = { ...Be, px: Ge * Ze },
                  _i.set(Ae, Qe),
                  B0 += Qe.px;
                B0 > Cj && _i.size > 1;
              ) {
                const vt = _i.keys().next().value;
                ((B0 -= _i.get(vt).px), _i.delete(vt));
              }
          }
          bt = Qe ?? null;
        }
        if (!bt) {
          const Ae = p / Q;
          (ne.save(), ne.translate(T + (te.side ? te.s * se * Ae : 0), k + (te.side ? 0 : te.s * se * Ae)));
          const Qe = (te.side ? y : _e) * Ae,
            Be = (te.side ? _e : y) * Ae;
          (Re(ne, ge, fe, { x: -Qe / 2, y: -Be / 2, w: Qe, h: Be }, c.radius, { alpha: Z ? 1 : V }),
            ne.restore());
          continue;
        }
        const ft = Ge,
          yt = Ze,
          Jt = (P - (Q - y / 2)) / y,
          Yt = 14 * Math.min(MS, 1.6);
        // Safari's live loop (`meshScale` > 1, see `MotionRenderArgs`) draws
        // a lighter mesh; exports and every other browser keep the original.
        //  - No 4 × 2 floor: a far face a few pixels deep is one patch. The
        //    tunnel holds dozens of small far faces, and those minimums were
        //    most of the ~1,000 draws per frame.
        //  - Depth step ~22px (14 × min(meshScale, 1.6): 35px left
        //    saw-tooth triangles on the near rows), and patches ~40 × meshScale px
        //    (~100px) across, up to 12. Each patch is an affine stand-in for
        //    a trapezoid, and its far-corner error grows with its width: a
        //    flat cap of 4 left saw-tooth notches on big near faces, so the
        //    count follows the face's on-screen width instead.
        let ot = Math.min(96, Math.max(MS > 1 ? 1 : 4, Math.round(be / Yt)));
        const Ct = Math.min(Ee, 2.5 * Math.max(a, r));
        let Me = MS > 1
          ? Math.min(12, Math.max(1, Math.ceil(Ct / (40 * MS))))
          : Math.min(48, Math.max(2, Math.round(Ct / Yt)));
        const qe = 1600;
        if (ot * Me > qe) {
          const Ae = Math.sqrt(qe / (ot * Me));
          ((ot = Math.max(4, Math.floor(ot * Ae))), (Me = Math.max(2, Math.floor(Me * Ae))));
        }
        (ne.save(), Z || (ne.globalAlpha *= V));
        const ut = (Ae) => (te.farAnchor ? q - (Ae / ot) * (q - P) : P + (Ae / ot) * (q - P)),
          nt = (Ae) => (te.farAnchor ? (Ae / ot) * (1 - Jt) : Jt + (Ae / ot) * (1 - Jt)),
          ct = (Ae, Qe) => {
            const Be = p / ut(Qe);
            return te.side ? T + te.s * se * Be : T + (Ae / Me - 0.5) * _e * Be;
          },
          wt = (Ae, Qe) => {
            const Be = p / ut(Qe);
            return te.side ? k + (Ae / Me - 0.5) * _e * Be : k + te.s * se * Be;
          },
          At = (1 - Jt) / ot;
        for (let Ae = 0; Ae < ot; Ae++) {
          const Qe = nt(Ae);
          for (let Be = 0; Be < Me; Be++) {
            const vt = ct(Be, Ae),
              Ht = wt(Be, Ae),
              St = te.side ? ct(Be, Ae + 1) : ct(Be + 1, Ae),
              Et = te.side ? wt(Be, Ae + 1) : wt(Be + 1, Ae),
              zt = te.side ? ct(Be + 1, Ae) : ct(Be, Ae + 1),
              sn = te.side ? wt(Be + 1, Ae) : wt(Be, Ae + 1),
              Zt = St - vt,
              on = Et - Ht,
              is = zt - vt,
              ys = sn - Ht,
              Ns = vt + Zt + is,
              Ps = Ht + on + ys;
            if (
              Math.max(vt, St, zt, Ns) < -2 ||
              Math.min(vt, St, zt, Ns) > a + 2 ||
              Math.max(Ht, Et, sn, Ps) < -2 ||
              Math.min(Ht, Et, sn, Ps) > r + 2
            )
              continue;
            const Yn = te.side ? At * ft : ft / Me,
              Ls = te.side ? yt / Me : At * yt,
              Mn = te.side ? Qe * ft : (Be / Me) * ft,
              Wn = te.side ? (Be / Me) * yt : Qe * yt,
              an = Math.hypot(Zt, on) || 1,
              Tt = Math.hypot(is, ys) || 1,
              // Seam overlap, in source units (≈1 device px; ≈4px for
              // Safari's lighter mesh, whose larger patches leave wider
              // cracks. Overdraw sits under the neighbour: no extra draws).
              Un = (Yn / an) * (MS > 1 ? 4 : 1),
              _s = (Ls / Tt) * (MS > 1 ? 4 : 1),
              xs = te.side ? Ae === 0 : Be === 0,
              Ka = te.side ? Ae === ot - 1 : Be === Me - 1,
              Js = te.side ? Be === 0 : Ae === 0,
              Zs = te.side ? Be === Me - 1 : Ae === ot - 1,
              Qs = xs ? 0 : Un,
              Us = Ka ? 0 : Un,
              Vn = Js ? 0 : _s,
              Is = Zs ? 0 : _s;
            (ne.save(),
              ne.transform(Zt / Yn, on / Yn, is / Ls, ys / Ls, vt, Ht),
              ne.drawImage(
                bt.canvas,
                Mn - Qs,
                Wn - Vn,
                Yn + Qs + Us,
                Ls + Vn + Is,
                -Qs,
                -Vn,
                Yn + Qs + Us,
                Ls + Vn + Is,
              ),
              ne.restore());
          }
        }
        ne.restore();
      }
      Z &&
        (e.save(),
        (e.globalAlpha *= V),
        e.drawImage(
          Z.canvas,
          0,
          0,
          Math.ceil(N * A),
          Math.ceil(j * A),
          M,
          U,
          Math.ceil(N * A) / A,
          Math.ceil(j * A) / A,
        ),
        e.restore());
    }
  },
};

export default bE;
