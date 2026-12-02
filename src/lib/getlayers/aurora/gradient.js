// @ts-nocheck
// GetLayers Liquid Colour — preset "aurora:au6 Ice dome", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
function be(e) {
  let t = parseInt(e.slice(1), 16);
  return [(t >> 16) & 255, (t >> 8) & 255, t & 255];
}

function wi(e, t, n) {
  let a = (o) => {
    let s = o / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * a(e) + 0.7152 * a(t) + 0.0722 * a(n);
}

function Me(e) {
  let [t, n, a] = be(e);
  return wi(t, n, a);
}

function vs(e) {
  return Array.from({ length: Math.max(0, e - 1) }, (t, n) => (n + 1) / e);
}

function Ut(e, t) {
  if (e <= 1) return [50];
  let a = [0, ...(t && t.length === e - 1 ? t : vs(e)), 1];
  return Array.from({ length: e }, (o, s) => ((a[s] + a[s + 1]) / 2) * 100);
}

var Us = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

var ol = 0.35;

var To = 60;

function Hs(e) {
  let t = [...e].sort((o, s) => Me(s) - Me(o)),
    n = t.length,
    a = (o) => be(o).map((s) => s / 255);
  return {
    rim: a(t[0]),
    glow: a(t[Math.min(1, n - 1)]),
    horizon: a(t[Math.min(n - 1, Math.max(1, n - 2))]),
    deep: a(t[n - 1]),
  };
}

function gt(e, t) {
  let n = Math.sin(e * 127.1 + t * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function He(e, t) {
  let n = Math.floor(e),
    a = Math.floor(t),
    o = e - n,
    s = t - a;
  ((o = o * o * (3 - 2 * o)), (s = s * s * (3 - 2 * s)));
  let r = gt(n, a),
    i = gt(n + 1, a),
    c = gt(n, a + 1),
    d = gt(n + 1, a + 1);
  return r + (i - r) * o + (c - r) * s + (r - i - c + d) * o * s;
}

var Bo = Math.cos(0.5);

var Go = Math.sin(0.5);

function jn(e, t, n) {
  let a = 0,
    o = 0.5,
    s = e,
    r = t;
  for (let i = 0; i < n; i++) {
    a += o * He(s, r);
    let c = Bo * s - Go * r,
      d = Go * s + Bo * r;
    ((s = c * 2.02 + 37), (r = d * 2.02 + 17), (o *= 0.5));
  }
  return a;
}

function Vs(e) {
  return {
    freq: 1 + (1 - (e.scale ?? Gt.scale) / 100) * 2.8,
    foldN: (e.distortion ?? Gt.distortion) / 100,
    drift: 0.15 + ((e.swirl ?? Gt.swirl) / 100) * 1.1,
  };
}

function sl(e, t, n, a, o, s = Gt, r = ae, i = false) {
  let c = Hs(a),
    { freq: d, foldN: l, drift: u } = Vs(s),
    p = r * ol,
    m = t / n,
    f = [1, 0.3],
    b = 0.05 + l * 0.22,
    h = (He(p * 0.11, 71.3) - 0.5) * 0.9,
    g = (He(p * 0.07, 41.7) - 0.5) * 0.35,
    v = new Float32Array(t),
    L = new Float32Array(t);
  for (let M = 0; M < t; M++) {
    let S = ((M + 0.5) / t - 0.5) * m,
      A = (jn(S * d * 0.6 + p * u * 0.3, p * 0.09, 2) - 0.5) * 1.6,
      x = (C) => {
        let F = C * d * d * 0.65 + p * u * 0.7 + A;
        return 0.5 + 0.5 * (0.78 * Math.sin(F) + 0.22 * Math.sin(2 * F + 2.1));
      },
      y = x(S);
    ((v[M] = (y - 0.5) * 2 + S * g), (L[M] = Math.abs(x(S + 0.012) - y) / 0.012));
  }
  let w = [0, 1].map((M) => {
      let S = d * (1 + M * 0.15),
        A = u * (0.75 + M * 0.25),
        x = new Float32Array(t),
        y = new Float32Array(t),
        C = new Float32Array(t),
        F = new Float32Array(t),
        $ = new Float32Array(t);
      for (let R = 0; R < t; R++) {
        let k = ((R + 0.5) / t - 0.5) * m,
          O = Se(0.35, 0.65, jn(k * S * 0.5 + p * A * 0.4 + M * 21.3, M * 3.77 + p * 0.07, 2)),
          P = jn(k * S * 2.6 + p * A + M * 3.7, M * 7.31 + p * 0.13, 3) - 0.5;
        x[R] = 0.31 + M * 0.12 + b * v[R];
        let D = L[R],
          T = D * b * 2,
          B = Math.sqrt(1 + Math.min(T * T * 2.5, 5));
        y[R] = (0.17 + l * 0.07) * (0.7 + O * 0.85) * (1 - M * 0.2) * B;
        let G = 1 + (0.25 + 1.15 * l) * Se(1.1, 3, D * b * 6),
          _ = 0.78 + 0.22 * He(k * 1.1 - p * 1.3, 5.5 + M * 2.2);
        ((C[R] = (0.6 + 0.4 * O) * G * _), (F[R] = k * S * (4.5 + 2 * O) + P * 2.2 + p * A * 1.6));
        let z = He(k * S * 1.4 + p * A * 0.8 + M * 17.3, M * 4.77),
          Y = 0.85 + 0.15 * He(k * S * 3.1 + p * 2.8, 7.7 + M * 3);
        $[R] = (0.45 + 0.55 * Se(0.26, 0.72, z)) * Y;
      }
      return { spine: x, height: y, lum: C, xr: F, bundle: $ };
    }),
    I = (M, S, A, x) => {
      let y = w[M],
        C = ((S + 0.5) / t - 0.5) * m,
        F = y.xr[S] + Math.max(A, 0) * y.height[S] * (h + C * 0.22) * 3,
        $ = x * 0.8 + M * 9.13,
        R =
          0.5 * He(F, $) +
          0.28 * He(F * 2.7 + 13.7, $ * 1.7 + 5.2) +
          0.14 * He(F * 6.1 + 31.9, $ * 2.3 + 11.4);
      R += i ? 0.04 : 0.08 * He(F * 12.3 + 57.1, $ * 2.9 + 23.7);
      let k = 0.55 + 0.45 * Se(0.3, 0.7, R),
        O = 0.1 + 0.9 * Se(0.38, 0.6, R);
      return (k + (O - k) * l) * y.bundle[S];
    },
    E = yt(e, t, n),
    N = E.data;
  for (let M = 0; M < n; M++) {
    let S = 1 - (M + 0.5) / n,
      A = 1 - Se(0, 0.22, S),
      x = A * A * 0.18,
      y = c.deep[0] + (c.horizon[0] - c.deep[0]) * x,
      C = c.deep[1] + (c.horizon[1] - c.deep[1]) * x,
      F = c.deep[2] + (c.horizon[2] - c.deep[2]) * x,
      $ = 0.299 * y + 0.587 * C + 0.114 * F,
      R = Se(0.03, 0.12, S) * (1 - Se(0.25, 0.6, $));
    for (let k = 0; k < t; k++) {
      let O = ((k + 0.5) / t - 0.5) * m,
        P = 0,
        D = 0,
        T = 0,
        B = 0;
      for (let z = 0; z < 2; z++) {
        let Y = w[z],
          Z = (S - Y.spine[k]) / Y.height[k];
        if (Z < -1.2 || Z > 2.2) continue;
        let Q = I(z, k, Z, S),
          K = Y.lum[k],
          J = Z - 0.15,
          te = J < 0 ? 0.26 : 0.55,
          H = Math.exp(-(J * J) / (2 * te * te)),
          j = H * (0.28 + 0.72 * Q),
          U = f[z] * K,
          W = H * H * 0.75,
          V = Se(0.35, 1.05, Z) * 0.5,
          X = Se(-0.12, -0.38, J) * 0.3,
          ne = c.glow[0] + (c.rim[0] - c.glow[0]) * W,
          he = c.glow[1] + (c.rim[1] - c.glow[1]) * W,
          fe = c.glow[2] + (c.rim[2] - c.glow[2]) * W;
        ((ne += (c.deep[0] - ne) * V),
          (he += (c.deep[1] - he) * V),
          (fe += (c.deep[2] - fe) * V),
          (ne += (c.horizon[0] - ne) * X),
          (he += (c.horizon[1] - he) * X),
          (fe += (c.horizon[2] - fe) * X));
        let ve = j * (0.88 + l * 0.36) * U;
        ((P += ne * ve), (D += he * ve), (T += fe * ve), (B += ve));
      }
      let G = 0;
      if (R > 0 && B < 0.45) {
        let z = O * To,
          Y = S * To,
          Z = Math.floor(z),
          Q = Math.floor(Y),
          K = gt(Z, Q);
        if (K > 0.96) {
          let J = gt(Z + 11.3, Q + 11.3) * 0.6 + 0.2,
            te = gt(Z + 27.7, Q + 27.7) * 0.6 + 0.2,
            H = Math.hypot(z - Z - J, Y - Q - te),
            j = 0.6 + 0.4 * Math.sin(r * (2 + K * 6) + K * 100),
            U = (K - 0.96) / 0.04;
          ((G = Math.pow(Math.max(0, 1 - H / 0.14), 4) * (0.3 + 0.7 * U) * j),
            (G *= R * Math.max(0, 1 - B * 2.2)));
        }
      }
      let _ = (M * t + k) * 4;
      ((N[_] = Math.min(255, (y + P + 0.95 * G) * 255)),
        (N[_ + 1] = Math.min(255, (C + D + 0.97 * G) * 255)),
        (N[_ + 2] = Math.min(255, (F + T + G) * 255)),
        (N[_ + 3] = 255));
    }
  }
  e.putImageData(E, 0, 0);
}

var rl = `precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform vec3 u_deep;
uniform vec3 u_horizon;
uniform vec3 u_glow;
uniform vec3 u_rim;
uniform float u_drift;
uniform float u_fold;
uniform float u_freq;
uniform vec2 u_dirv;

float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453123); }
float noise2(vec2 p){
  vec2 ip = floor(p); vec2 u = fract(p);
  u = u*u*(3.0-2.0*u);
  return mix(mix(hash21(ip), hash21(ip+vec2(1.0,0.0)), u.x), mix(hash21(ip+vec2(0.0,1.0)), hash21(ip+vec2(1.0,1.0)), u.x), u.y);
}
float fbm3(vec2 p){
  float v = 0.0; float a = 0.5;
  mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
  for (int i = 0; i < 3; i++) { v += a*noise2(p); p = rot*p*2.02 + vec2(37.0, 17.0); a *= 0.5; }
  return v;
}
float fbm2(vec2 p){
  float v = 0.0; float a = 0.5;
  mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
  for (int i = 0; i < 2; i++) { v += a*noise2(p); p = rot*p*2.02 + vec2(37.0, 17.0); a *= 0.5; }
  return v;
}
void main(){
  vec2 st = gl_FragCoord.xy/u_res - 0.5;
  st.x *= u_res.x/u_res.y;
  st = mat2(u_dirv.x, u_dirv.y, -u_dirv.y, u_dirv.x)*st;
  float x = st.x;
  float hv = st.y + 0.5; // 0 at the horizon foot, 1 at the zenith
  float time = u_t*0.35;
  // night everywhere: the ribbon is the only bright object. Just a weak
  // pool of horizon light at the very foot of the frame
  float hzp = 1.0 - smoothstep(0.0, 0.22, hv);
  vec3 sky = mix(u_deep, u_horizon, hzp*hzp*0.18);
  // how far the ribbon swoops across the frame: the Fold dial's main job
  float amp = 0.05 + u_fold*0.22;
  // one coherent field-aligned lean for every ray, breathing slowly
  float tiltG = (noise2(vec2(time*0.11, 71.3)) - 0.5)*0.9;
  // ONE spine, computed once: the companion strand is strictly parallel
  // (offset only) \u2014 independent phases enclose dark pockets between strands
  float tiltR = (noise2(vec2(time*0.07, 41.7)) - 0.5)*0.35;
  float wob = (fbm2(vec2(x*u_freq*0.6 + time*u_drift*0.3, time*0.09)) - 0.5)*1.6;
  float ph = time*u_drift*0.7 + wob;
  // freq is squared so the Scale dial genuinely commands the wave count;
  // the second harmonic breaks the metronome sine into uneven crests
  float sf = u_freq*u_freq*0.65;
  float th = x*sf + ph;
  float th2 = (x + 0.012)*sf + ph;
  float wv = 0.5 + 0.5*(0.78*sin(th) + 0.22*sin(2.0*th + 2.1));
  float wv2 = 0.5 + 0.5*(0.78*sin(th2) + 0.22*sin(2.0*th2 + 2.1));
  float wave = (wv - 0.5)*2.0 + x*tiltR;
  float slope = abs(wv2 - wv)/0.012;
  vec3 aur = vec3(0.0);
  float cover = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float freq = u_freq*(1.0 + fi*0.15);
    float drift = u_drift*(0.75 + fi*0.25);
    // depth meander: near stretches are tall and bright, far ones compact
    float nr = smoothstep(0.35, 0.65, fbm2(vec2(x*freq*0.5 + time*drift*0.4 + fi*21.3, fi*3.77 + time*0.07)));
    // the wig detail only textures the rays; the spine stays SMOOTH \u2014
    // wavy, never kinked
    float wig = fbm3(vec2(x*freq*2.6 + time*drift + fi*3.7, fi*7.31 + time*0.13)) - 0.5;
    float spine = 0.31 + fi*0.12 + amp*wave;
    // a ribbon keeps constant PERPENDICULAR thickness: the vertical
    // cross-section widens where the spine runs steep, and the edge-on fold
    // stacks the line of sight into a bright knot
    float m = slope*amp*2.0;
    float widen = sqrt(1.0 + min(m*m*2.5, 5.0));
    float s = (0.17 + u_fold*0.07)*(0.7 + nr*0.85)*(1.0 - fi*0.2)*widen;
    float knotK = 1.0 + (0.25 + 1.15*u_fold)*smoothstep(1.1, 3.0, slope*amp*6.0);
    // the life of the aurora: brightness SURGES travel along the band,
    // the way real displays ripple lengthwise
    float surge = 0.78 + 0.22*noise2(vec2(x*1.1 - time*1.3, 5.5 + fi*2.2));
    float L = (0.6 + 0.4*nr)*knotK*surge;
    float u = (hv - spine)/s; // ribbon-local altitude
    // field-aligned rays: global lean + a gentle perspective fan, x-only
    // octaves (a rotating fbm domain cross-hatches)
    float xr = x*freq*(4.5 + 2.0*nr) + wig*2.2 + time*drift*1.6 + max(u, 0.0)*s*(tiltG + x*0.22)*3.0;
    float yr = hv*0.8 + fi*9.13;
    float v = 0.5*noise2(vec2(xr, yr)) + 0.28*noise2(vec2(xr*2.7 + 13.7, yr*1.7 + 5.2)) + 0.14*noise2(vec2(xr*6.1 + 31.9, yr*2.3 + 11.4)) + 0.08*noise2(vec2(xr*12.3 + 57.1, yr*2.9 + 23.7));
    // quiet arc = homogeneous glow; storm = hard pickets. Fold morphs the gate
    float soft = 0.55 + 0.45*smoothstep(0.3, 0.7, v);
    float hard = 0.1 + 0.9*smoothstep(0.38, 0.6, v);
    // low-frequency bundles: whole folds brighten, night shows between them
    float bn = noise2(vec2(x*freq*1.4 + time*drift*0.8 + fi*17.3, fi*4.77));
    // fast per-ray twinkle: single ray bundles blink in and out
    float flick = 0.85 + 0.15*noise2(vec2(x*freq*3.1 + time*2.8, 7.7 + fi*3.0));
    float rayK = mix(soft, hard, u_fold)*(0.45 + 0.55*smoothstep(0.26, 0.72, bn))*flick;
    float kBody = 1.0 - 0.7*fi;
    // NO lines anywhere: the whole aurora is one soft BEAM. An asymmetric
    // gaussian around the spine \u2014 tighter below, a long fade above \u2014 so
    // the light melts into the night in every direction
    float d = u - 0.15;
    float sig = d < 0.0 ? 0.26 : 0.55;
    float beam = exp(-(d*d)/(2.0*sig*sig));
    float body = beam*(0.28 + 0.72*rayK);
    float k = kBody*L;
    // colour lives inside the beam: the lightest tone burns the core, the
    // body is the glow tone, the top thins toward deep, and the lower tail
    // cools toward the horizon tone. All blends, no bands
    float peakK = beam*beam*0.75;
    vec3 gcol = mix(u_glow, u_rim, peakK);
    gcol = mix(gcol, u_deep, smoothstep(0.35, 1.05, u)*0.5);
    gcol = mix(gcol, u_horizon, (1.0 - smoothstep(-0.38, -0.12, d))*0.3);
    // intensity rides the storminess: quiet arcs soft, storms blazing
    float gB = body*(0.88 + u_fold*0.36)*k;
    aur += gcol*gB;
    cover += gB;
  }
  // hash-grid stars: kept clear of the horizon, the curtains and any
  // daylight-bright palette
  vec2 gp = vec2(x, hv)*60.0;
  vec2 cell = floor(gp);
  float hct = hash21(cell);
  float starI = 0.0;
  if (hct > 0.96) {
    vec2 spos = vec2(hash21(cell + 11.3), hash21(cell + 27.7))*0.6 + 0.2;
    float r = length(fract(gp) - spos);
    float tw = 0.6 + 0.4*sin(u_t*(2.0 + hct*6.0) + hct*100.0);
    float bmag = (hct - 0.96)/0.04;
    starI = pow(max(0.0, 1.0 - r/0.14), 4.0)*(0.3 + 0.7*bmag)*tw;
    starI *= smoothstep(0.03, 0.12, hv)*clamp(1.0 - cover*2.2, 0.0, 1.0);
    float skyL = dot(sky, vec3(0.299, 0.587, 0.114));
    starI *= 1.0 - smoothstep(0.25, 0.6, skyL);
  }
  vec3 col = clamp(sky + aur + vec3(0.95, 0.97, 1.0)*starI, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;

var wt = null;

function il() {
  if (wt === "failed") return null;
  if (wt) return wt;
  try {
    let e = document.createElement("canvas"),
      t = e.getContext("webgl2") || e.getContext("webgl") || e.getContext("experimental-webgl");
    if (!t) throw new Error("no webgl");
    let n = t.createProgram();
    for (let [o, s] of [
      [t.VERTEX_SHADER, Us],
      [t.FRAGMENT_SHADER, rl],
    ]) {
      let r = t.createShader(o);
      (t.shaderSource(r, s), t.compileShader(r), t.attachShader(n, r));
    }
    if (
      (t.bindAttribLocation(n, 0, "p"), t.linkProgram(n), !t.getProgramParameter(n, t.LINK_STATUS))
    )
      throw new Error(t.getProgramInfoLog(n) ?? "link failed");
    (t.useProgram(n),
      t.bindBuffer(t.ARRAY_BUFFER, t.createBuffer()),
      t.bufferData(t.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), t.STATIC_DRAW),
      t.enableVertexAttribArray(0),
      t.vertexAttribPointer(0, 2, t.FLOAT, false, 0, 0));
    let a = (o) => t.getUniformLocation(n, o);
    return (
      (wt = {
        canvas: e,
        gl: t,
        u: {
          res: a("u_res"),
          t: a("u_t"),
          deep: a("u_deep"),
          horizon: a("u_horizon"),
          glow: a("u_glow"),
          rim: a("u_rim"),
          drift: a("u_drift"),
          fold: a("u_fold"),
          freq: a("u_freq"),
          dirv: a("u_dirv"),
        },
        rampKey: "",
      }),
      wt
    );
  } catch (e) {
    return (
      console.warn("[aurora] WebGL unavailable \u2014 CPU fallback:", e),
      (wt = "failed"),
      null
    );
  }
}

function ll(e, t, n, a, o, s, r = ae) {
  let i = s ?? Gt,
    c = il();
  if (!c) {
    sl(e, t, n, a, o, i, r);
    return;
  }
  let { canvas: d, gl: l, u } = c;
  (d.width !== t && (d.width = t), d.height !== n && (d.height = n));
  let p = JSON.stringify(a);
  if (c.rampKey !== p) {
    let b = Hs(a);
    (l.uniform3f(u.deep, b.deep[0], b.deep[1], b.deep[2]),
      l.uniform3f(u.horizon, b.horizon[0], b.horizon[1], b.horizon[2]),
      l.uniform3f(u.glow, b.glow[0], b.glow[1], b.glow[2]),
      l.uniform3f(u.rim, b.rim[0], b.rim[1], b.rim[2]),
      (c.rampKey = p));
  }
  (l.viewport(0, 0, t, n), l.uniform2f(u.res, t, n), l.uniform1f(u.t, r));
  let m = Vs(i);
  (l.uniform1f(u.freq, m.freq), l.uniform1f(u.fold, m.foldN), l.uniform1f(u.drift, m.drift));
  let f = ((i.dir ?? 0) % 4) * (Math.PI / 2);
  (l.uniform2f(u.dirv, Math.cos(f), Math.sin(f)),
    l.drawArrays(l.TRIANGLES, 0, 3),
    e.drawImage(d, 0, 0, t, n));
}

var ae = 20.75;

var Gt = { scale: 47, distortion: 62, swirl: 40, dir: 0 };

var _o = new WeakMap();

function yt(e, t, n) {
  let a = _o.get(e);
  return (
    (!a || a.width !== t || a.height !== n) && ((a = e.createImageData(t, n)), _o.set(e, a)),
    a
  );
}

function Se(e, t, n) {
  if (t <= e) return n >= t ? 1 : 0;
  let a = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return a * a * (3 - 2 * a);
}

function Zn(e, t, n, a, o, s, r, i, c = false, d) {
  ll(e, t, n, a, s, r, i);
}

var Tl = 1.2;

function or(e, t, n, a, o) {
  let s = Ut(e.length, n),
    r = e.map((i, c) => `${i} ${s[c].toFixed(1)}%`).join(", ");
  return `linear-gradient(0deg in oklab, ${r})`;
}

var kt = 256;

var Hn = null;

var Vn = null;

function ac() {
  if (Hn) return Hn;
  let e = document.createElement("canvas");
  e.width = e.height = kt;
  let t = e.getContext("2d"),
    n = t.createImageData(kt, kt),
    a = n.data;
  for (let o = 0; o < a.length; o += 4) {
    let s = Math.round(((Math.random() + Math.random()) / 2) * 255);
    ((a[o] = a[o + 1] = a[o + 2] = s), (a[o + 3] = 255));
  }
  return (t.putImageData(n, 0, 0), (Hn = e), e);
}

function sr() {
  return (Vn == null && (Vn = ac().toDataURL()), Vn);
}

var rr = (e) => (Math.max(0, Math.min(100, e)) / 100) * 0.5;

function render(canvas, recipe, t = recipe.startT ?? ae, interactive = false) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width,
    H = canvas.height,
    stops = recipe.stops;
  Zn(
    ctx,
    W,
    H,
    stops,
    "AURORA",
    recipe.divs ?? void 0,
    recipe.params ?? void 0,
    t,
    interactive,
    recipe.mesh,
  );
}

function backgroundCss(recipe) {
  return or(recipe.stops, "AURORA", recipe.divs ?? void 0, recipe.mesh, recipe.cube ?? void 0);
}

function backingSize(cssW, cssH, animating = false, recipe = null) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const dw = Math.round(cssW * dpr),
    dh = Math.round(cssH * dpr);
  const fit = (w, h, cap, byLongest) => {
    const k = Math.min(1, cap / Math.max(1, byLongest ? Math.max(w, h) : w));
    return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
  };
  if (animating) {
    return fit(dw, dh, 2560, false);
  }
  return fit(dw, dh, 2560, false);
}

function mountGradient(host, recipe) {
  host.style.position = "relative";
  host.style.overflow = "hidden";
  host.style.isolation = "isolate";
  const field = document.createElement("div");
  Object.assign(field.style, {
    position: "absolute",
    inset: "0",
    background: backgroundCss(recipe),
  });
  const blur = Math.max(0, recipe.fieldBlur);
  if (blur > 0) {
    field.style.filter = `blur(${blur}px)`;
    field.style.transform = `scale(${1 + blur / 200})`;
  }
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    display: "block",
  });
  field.appendChild(canvas);
  host.appendChild(field);
  if (recipe.grain > 0) {
    const grain = document.createElement("div");
    Object.assign(grain.style, {
      position: "absolute",
      inset: "0",
      pointerEvents: "none",
      backgroundImage: `url(${sr()})`,
      backgroundSize: `${kt}px ${kt}px`,
      imageRendering: "pixelated",
      mixBlendMode: "overlay",
      opacity: String(rr(recipe.grain)),
    });
    host.appendChild(grain);
  }
  let t = recipe.startT ?? ae;
  const speed = Math.max(0, Math.min(100, recipe.speed));
  const animates = speed > 0;
  const draw = (animating) => {
    const box = host.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const [w, h] = backingSize(box.width, box.height, animating, recipe);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    render(canvas, recipe, t, animating);
  };
  const motionOk = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0,
    last = 0,
    visible = true;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) {
      last = 0;
      return;
    }
    if (last) t += (speed / 100) * Tl * Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(true);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  });
  io.observe(host);
  const ro = new ResizeObserver(() => {
    if (!raf) draw(false);
  });
  ro.observe(host);
  if (animates && motionOk()) raf = requestAnimationFrame(frame);
  else draw(false);
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    io.disconnect();
    ro.disconnect();
    field.remove();
    host.replaceChildren();
  };
}

export { render, backgroundCss, backingSize, mountGradient };
