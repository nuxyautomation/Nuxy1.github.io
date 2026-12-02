// GetLayers Refract — preset "fluted", verbatim from the workbench build prompt (getlayers_tool_look, 2026-12-01).
export const VERT = `attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const FRAG = `precision highp float;

uniform sampler2D uImage;
uniform vec2  uResolution;   // frame size in px
uniform int   uPattern;      // 0..8
uniform float uScale;        // cell size in px (design units already converted)
uniform float uRelief;
uniform float uThickness;    // px (design units already converted)
uniform float uAngle;        // degrees
uniform float uDispersion;
uniform float uSpecular;
uniform float uGap;
uniform float uSeed;
uniform vec2  uParallax;      // pointer tilt of the view ray (unitless, ~±0.12)

const float IOR = 1.50;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) - 0.5) * 2.0;
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float height(vec2 cell) {
  vec2 seed2 = vec2(uSeed, uSeed * 1.37);

  if (uPattern == 0) {
    float t = fract(cell.x) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - t * t));
  }

  if (uPattern == 1) {
    float x = fract(cell.x) * 2.0 - 1.0;
    float y = fract(cell.y) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - x * x)) * sqrt(max(0.0, 1.0 - y * y));
  }

  if (uPattern == 2) {
    vec2 u = abs(fract(cell) - 0.5) * 2.0;
    return 1.0 - smoothstep(0.62, 1.0, max(u.x, u.y));
  }

  if (uPattern == 3) {
    float t = fract(length(cell)) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - t * t));
  }

  if (uPattern == 4) {
    vec2 id = floor(cell);
    vec2 f  = fract(cell);
    vec2 o  = vec2(valueNoise(id + seed2), valueNoise(id + seed2 + 7.3));
    float d = length(f - mix(vec2(0.25), vec2(0.75), o));
    float r = 0.18 + 0.22 * valueNoise(id * 1.7 + seed2);
    return smoothstep(r, 0.0, d);
  }

  if (uPattern == 5) {
    float zig = tri(cell.y * 0.5) * 2.0 - 1.0;
    float t   = fract(cell.x + zig * 0.5) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - t * t));
  }

  if (uPattern == 6) {
    float a = tri(dot(cell, vec2( 1.0, 0.0)));
    float b = tri(dot(cell, vec2( 0.5, 0.8660254)));
    float c = tri(dot(cell, vec2(-0.5, 0.8660254)));
    return (a + b + c) / 3.0;
  }

  if (uPattern == 7) {
    vec2 warp = vec2(valueNoise(cell * 0.7 + seed2),
                     valueNoise(cell * 0.7 + seed2 + 3.1));
    return smoothstep(0.15, 0.85, valueNoise(cell + warp * 2.0));
  }

  return valueNoise(cell + seed2)       * 0.55
       + valueNoise(cell * 2.7 + seed2) * 0.30
       + valueNoise(cell * 6.9 + seed2) * 0.15;
}

bool masked(vec2 cell) {
  if (uPattern != 2 || uGap <= 0.0) return false;
  vec2 u = abs(fract(cell) - 0.5) * 2.0;
  return max(u.x, u.y) > 1.0 - uGap;
}

vec2 mirrorUV(vec2 uv) {
  return 1.0 - abs(mod(uv, 2.0) - 1.0);
}

vec3 sampleAt(vec3 normal, vec2 frag, float ior) {
  // Tilt the view ray with the pointer — the scene behind the glass shifts as
  // if you moved your head, and the shift scales with thickness, which is the
  // depth cue that makes it read as parallax rather than a pan.
  vec3 incident = normalize(vec3(uParallax, -1.0));
  vec3 bent = refract(incident, normal, 1.0 / ior);

  if (dot(bent, bent) == 0.0) bent = incident;

  vec2 offset = bent.xy / max(abs(bent.z), 1e-4) * uThickness;
  return texture2D(uImage, mirrorUV((frag + offset) / uResolution)).rgb;
}

void main() {
  vec2 frag   = gl_FragCoord.xy;
  vec2 centre = uResolution * 0.5;
  float cellPx = max(uScale, 2.0);

  float a    = radians(uAngle);
  mat2  turn = mat2( cos(a), -sin(a),  sin(a), cos(a));
  mat2  back = mat2( cos(a),  sin(a), -sin(a), cos(a));
  // Drift the glass sheet itself a little with the pointer, so it reads as a
  // near layer sliding over the background (which the view-ray tilt shifts far
  // more, scaled by thickness) — a two-layer parallax rather than one flat pan.
  vec2  surf = uParallax * (uResolution.y * 0.05);
  vec2  cell = (turn * (frag - centre - surf)) / cellPx;

  if (masked(cell)) {
    vec3 behind = texture2D(uImage, frag / uResolution).rgb;
    gl_FragColor = vec4(behind * 0.45, 1.0);
    return;
  }

  float e  = 1.0 / cellPx;
  float hx = (height(cell + vec2(e, 0.0)) - height(cell - vec2(e, 0.0))) / (2.0 * e);
  float hy = (height(cell + vec2(0.0, e)) - height(cell - vec2(0.0, e))) / (2.0 * e);

  vec3 n = normalize(vec3(-hx * uRelief, -hy * uRelief, 1.0));

  vec3 normal = normalize(vec3(back * n.xy, n.z));

  vec3 colour;
  if (uDispersion > 0.0) {
    float d = uDispersion * 0.06;
    colour.r = sampleAt(normal, frag, IOR - d).r;
    colour.g = sampleAt(normal, frag, IOR).g;
    colour.b = sampleAt(normal, frag, IOR + d).b;
  } else {
    colour = sampleAt(normal, frag, IOR);
  }

  if (uSpecular > 0.0) {
    float fresnel = pow(max(0.0, 1.0 - normal.z), 5.0);
    colour += fresnel * uSpecular;
  }

  gl_FragColor = vec4(colour, 1.0);
}`;
