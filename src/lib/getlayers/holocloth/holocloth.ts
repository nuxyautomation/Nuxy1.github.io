// GetLayers "Holographic Cloth", preset "Ice Chrome" (glossy finish), built to its build spec
// (D:\Work\Business\Nuxy-Flagship-2026-12\getlayers\holocloth-iceChrome.prompt.md + .look.json, 2026-12-01).
// Every number below is the spec's. The spec renders with three r185 maths; this site has one three, 0.181.2, so the
// r185 pieces 0.181 lacks are ported exactly as the spec's "r158 port" notes describe (r185 sources in ./r185.ts):
// - lights: r185 lights_physical_pars_fragment + lights_physical_fragment spliced in onBeforeCompile, with r185's
//   16x16 DFG LUT (sampler renamed dfgLUT185 so 0.181's own 32x32 LUT is not bound to it), the metal/dielectric
//   iridescence split in lights_fragment_begin, and main() adding the sheen lobes without the old 0.157 factor.
//   Already r185 in 0.181 (left alone): the pow4(roughness) env bend, GGX VNDF PMREM shader, no OPAQUE define for
//   alphaToCoverage materials (so spec step 2, "#undef OPAQUE", is a no-op here), Khronos PBR Neutral curve,
//   scene.environmentIntensity, bloom kernels 6..22 with sigma = kernel / 3 and the Rec.709 high pass.
// - PMREM: r185 changed only the GGX blur strength (0.05 + 0.95 r -> 1.25 r); _applyGGXFilter is overridden below.
// - RoomEnvironment: r185 lowers the room to y -3.5 (same 900 cd ceiling light); set on the instance.
// - UnrealBloomPass: r185's composite (3 x strength, alpha = max rgb) and premultiplied additive blend, patched on.
// - Output pass: the spec's own OutputShader GLSL (Neutral with exposure inside the curve, then sRGB OETF).
// Site changes, documented: the artwork is the site's /media/flagship/mobius-still.webp (16:9) contain-fitted on its
// own black into the spec's 2:3 surface, so the spec's cloth, baked drape and camera framing stay exact; the bump is a
// same-origin copy of bump-scratches.jpg; pixel ratio is capped by the stage tier (2 on "high", as the spec); zoom is
// off, there is no wheel or Space handler, one finger scrolls the page (two fingers turn); the depth-of-field pass is
// off in the spec and is not built; "poke" is a workbench button with no control here, so it is left out.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { LIGHTS_PHYSICAL_PARS_R185, LIGHTS_PHYSICAL_FRAGMENT_R185, BLOOM_COMPOSITE_R185, DFG_LUT_R185 } from "./r185";
import { DRAPE_COLS, DRAPE_ROWS, drapePositions } from "./drape";

const BUMP_URL = "/media/flagship/holocloth/bump-scratches.jpg";
const DEFAULT_ART = "/media/flagship/mobius-still.webp";

// cloth: the spec's 2:3 sheet, long side 3, 48 segments along it (matches the baked drape 1:1)
const CLOTH_W = 2.0015625, CLOTH_H = 3, SEG_X = 32, SEG_Y = 48;
const SURF_W = 1366, SURF_H = 2048;

// physics (look.json "physics")
const VISCOSITY = 0.55, STIFFNESS = 1, ITERATIONS = 14, SMOOTHING = 0.045, GRAB_RADIUS = 0.27;
const SUBSTEP = 1 / 120, MAX_SUBSTEPS = 4, SETTLE_STEPS = 120;

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function swap(src: string, from: string, to: string): string {
  if (!src.includes(from)) throw new Error("holocloth: shader hook not found: " + from.slice(0, 60));
  return src.replace(from, to);
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return img;
}

// r185 PMREMGenerator: identical to 0.181 except the GGX blur strength per LOD
class PMREMGenerator185 extends THREE.PMREMGenerator {
  _applyGGXFilter(cubeUVRenderTarget: any, lodIn: number, lodOut: number) {
    const self = this as any;
    const renderer = self._renderer;
    const pingPongRenderTarget = self._pingPongRenderTarget;
    const ggxMaterial = self._ggxMaterial;
    const ggxMesh = self._lodMeshes[lodOut];
    ggxMesh.material = ggxMaterial;
    const ggxUniforms = ggxMaterial.uniforms;
    const targetRoughness = lodOut / (self._lodMeshes.length - 1);
    const sourceRoughness = lodIn / (self._lodMeshes.length - 1);
    const incrementalRoughness = Math.sqrt(targetRoughness * targetRoughness - sourceRoughness * sourceRoughness);
    const blurStrength = 0.0 + targetRoughness * 1.25;
    const adjustedRoughness = incrementalRoughness * blurStrength;
    const lodMax = self._lodMax;
    const LOD_MIN = 4;
    const outputSize = self._sizeLods[lodOut];
    const x = 3 * outputSize * (lodOut > lodMax - LOD_MIN ? lodOut - lodMax + LOD_MIN : 0);
    const y = 4 * (self._cubeSize - outputSize);
    const setViewport = (t: any) => {
      t.viewport.set(x, y, 3 * outputSize, 2 * outputSize);
      t.scissor.set(x, y, 3 * outputSize, 2 * outputSize);
    };
    ggxUniforms["envMap"].value = cubeUVRenderTarget.texture;
    ggxUniforms["roughness"].value = adjustedRoughness;
    ggxUniforms["mipInt"].value = lodMax - lodIn;
    setViewport(pingPongRenderTarget);
    renderer.setRenderTarget(pingPongRenderTarget);
    renderer.render(ggxMesh, flatCamera);
    ggxUniforms["envMap"].value = pingPongRenderTarget.texture;
    ggxUniforms["roughness"].value = 0.0;
    ggxUniforms["mipInt"].value = lodMax - lodOut;
    setViewport(cubeUVRenderTarget);
    renderer.setRenderTarget(cubeUVRenderTarget);
    renderer.render(ggxMesh, flatCamera);
  }
}
const flatCamera = new THREE.OrthographicCamera();

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

// spec "Post chain" 4: r185 OutputShader with Khronos PBR Neutral, exposure inside the curve, then linear -> sRGB.
// The spec's text verbatim, with its three declarations moved above the curve (GLSL needs them declared before use;
// in r185 they come from the shader prefix, ahead of tonemapping_pars).
const OUTPUT_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float toneMappingExposure; // = renderer.toneMappingExposure (Exposure slider)
varying vec2 vUv;

vec3 NeutralToneMapping( vec3 color ) {
  const float StartCompression = 0.8 - 0.04;
  const float Desaturation = 0.15;
  color *= toneMappingExposure;
  float x = min( color.r, min( color.g, color.b ) );
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < StartCompression ) return color;
  float d = 1. - StartCompression;
  float newPeak = 1. - d * d / ( peak + d - StartCompression );
  color *= newPeak / peak;
  float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
  return mix( color, vec3( newPeak ), g );
}

void main() {
  gl_FragColor = texture2D( tDiffuse, vUv );
  gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
  gl_FragColor = sRGBTransferOETF( gl_FragColor );           // linear → sRGB
}`;

// spec "Post chain" 5: mono film grain, last pass
const GRAIN_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uAmount;   // = Noise slider
uniform float uTime;     // = elapsed seconds % 61.7
varying vec2 vUv;
// sinless hash (Dave Hoskins style): sin-based hashes lose precision at
// large arguments on some ANGLE backends and collapse into marching bands
float gHash(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  // coords wrapped to keep magnitudes float32-safe; time is a hash
  // dimension, not an offset, so no pattern travels between frames
  vec2 p = mod(gl_FragCoord.xy, 1024.0);
  float n = gHash(vec3(p, mod(uTime * 120.0, 512.0))) - 0.5;
  c.rgb += n * uAmount;
  gl_FragColor = c;
}`;

// onBeforeCompile 4: vertex
const VERT_HEAD = /* glsl */ `varying vec2 vHoloUv;
attribute float aCavity;
varying float vCavity;
`;
const VERT_UV = /* glsl */ `#include <uv_vertex>
	vHoloUv = uv;
	vCavity = aCavity;`;

// onBeforeCompile 5: fragment header
const FRAG_HEAD = /* glsl */ `varying vec2 vHoloUv;
uniform float uHoloIntensity;
uniform float uHoloScale;
uniform float uBandFreq;
uniform float uRadialFreq;
uniform float uSaturation;
uniform float uHueShift;
uniform float uSparkle;
uniform float uSpecTint;
uniform sampler2D uSurfaceMap;
uniform float uSurfaceOpacity;
varying float vCavity;
uniform float uCavityAmount;
uniform float uCornerRound;
uniform vec2 uClothSize;

float holoHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 holoHsv2rgb(vec3 c) {
  vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  rgb = rgb * rgb * (3.0 - 2.0 * rgb); // smooth rainbow
  return c.z * mix(vec3(1.0), rgb, c.y);
}
`;

// onBeforeCompile 6: after emissivemap_fragment
const FRAG_EMISSIVE = /* glsl */ `#include <emissivemap_fragment>
{
  // rounded-corner cutout: rounded-rect SDF in cloth space; sharp at 0
  if (uCornerRound > 0.0) {
    vec2 cp = (vHoloUv - 0.5) * uClothSize;
    float cr = uCornerRound * 0.5 * min(uClothSize.x, uClothSize.y);
    vec2 cq = abs(cp) - (0.5 * uClothSize - vec2(cr));
    float cd = length(max(cq, vec2(0.0))) - cr;
    float cEdge = fwidth(cd) + 1e-4;
    float cMask = 1.0 - smoothstep(-cEdge, cEdge, cd);
    if (cMask <= 0.0) discard;
    diffuseColor.a *= cMask;
  }

  // uploaded graphics live in UV space, so they morph with the cloth;
  // ink reads as dielectric, so pull metalness down where it covers
  vec4 surf = texture2D(uSurfaceMap, vHoloUv);
  float surfA = surf.a * uSurfaceOpacity;
  diffuseColor.rgb = mix(diffuseColor.rgb, surf.rgb, surfA);
  metalnessFactor = mix(metalnessFactor, 0.05, surfA * 0.8);

  vec3 hView = normalize(vViewPosition);
  float facing = clamp(abs(dot(normal, hView)), 0.0, 1.0);
  float fres = pow(1.0 - facing, 1.5);

  // micro flake cells — each has a random phase so neighbouring
  // flakes catch different colors, like holo foil grain
  vec2 cellUv = vHoloUv * uHoloScale;
  vec2 cellId = floor(cellUv);
  float rnd = holoHash(cellId);
  float rnd2 = holoHash(cellId + 71.7);

  // diffraction sweep: broad smooth bands driven by view angle and
  // radial distance; flakes only nudge the phase slightly
  float radial = length(vHoloUv - 0.5) * uRadialFreq;
  float hue = fract(uHueShift + facing * uBandFreq + radial + rnd * 0.06);
  vec3 rainbow = holoHsv2rgb(vec3(hue, uSaturation, 1.0));

  // flake mask: soft variation so the foil reads as granular, not flat
  float flake = 0.82 + 0.18 * rnd2;

  // angle-gated glints: a sparse set of flakes flares at specific angles
  float gate = fract(rnd2 * 13.7 + facing * 6.0);
  float glint = smoothstep(1.0 - 0.012 * uSparkle, 1.0, gate) * 5.0;

  // rainbow brightest at grazing angles but present face-on too;
  // folds swallow the glow where cavity occlusion applies
  float energy = (0.22 + 0.78 * fres) * flake;
  float holoAO = 1.0 - uCavityAmount * vCavity * 0.8;
  totalEmissiveRadiance += rainbow * uHoloIntensity * (energy * 0.55 + glint * fres * 0.5) * holoAO;

  // tint the metallic F0 so specular reflections go iridescent —
  // this is what makes real holo foil flash color, not glow
  vec3 tinted = diffuseColor.rgb * (0.25 + rainbow * 1.9);
  diffuseColor.rgb = mix(diffuseColor.rgb, tinted, uSpecTint);
}`;

// onBeforeCompile 7: after aomap_fragment
const FRAG_AO = /* glsl */ `#include <aomap_fragment>
{
  // cavity occlusion: deep folds see less of the environment.
  // Mirrors aomap_fragment's application points.
  float cavityAO = 1.0 - uCavityAmount * vCavity;
  reflectedLight.indirectDiffuse *= cavityAO;
  #if defined( USE_CLEARCOAT )
    clearcoatSpecularIndirect *= cavityAO;
  #endif
  #if defined( USE_SHEEN )
    sheenSpecularIndirect *= cavityAO;
  #endif
  #if defined( USE_ENVMAP ) && defined( STANDARD )
    float cavDotNV = saturate( dot( geometryNormal, geometryViewDir ) );
    reflectedLight.indirectSpecular *= computeSpecularOcclusion( cavDotNV, cavityAO, material.roughness );
  #endif
}`;

// spec onBeforeCompile 1, third patch: r185 iridescence Fresnel for both F0s, mixed by metalness
const IRID_181 = "material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );";
const IRID_185 = `material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );`;
const SHEEN_181 = "outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;";
const SHEEN_185 = "outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;";

export function mountHolocloth(
  canvas: HTMLCanvasElement,
  box: HTMLElement,
  opts: { still: boolean; dprCap: number; artwork?: string },
) {
  const still = opts.still;
  let disposed = false;

  // Renderer & colour
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, stencil: false, powerPreference: "high-performance" });
  // Shader logs are read only in development: reading them makes the main thread wait for every compile (about
  // 180 ms at Lighthouse's phone throttle), and three only logs a failure either way (2026-12-01).
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const dpr = () => Math.min(devicePixelRatio || 1, 2, opts.dprCap);
  renderer.setPixelRatio(dpr());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 0.58;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a1118");

  // Lighting: IBL from the r185 room, intensity 1.40
  const pmrem = new PMREMGenerator185(renderer);
  const room = new RoomEnvironment();
  room.position.y = -3.5;
  const envRT = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.4;
  const addSun = (color: string, intensity: number, x: number, y: number, z: number) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  };
  addSun("#7fd4ff", 1.1, -4, 2.5, -3);
  addSun("#ff9ad5", 0.9, 4.5, -1.5, -2.5);
  addSun("#ffffff", 0.7, 1.5, 3, 4);

  // Camera & controls
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0.925, 0.654, 5.166);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0.525, -0.046, -0.034);
  controls.enableDamping = !still;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.6;
  controls.maxDistance = 30;
  controls.enableZoom = false;
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = "pan-y";
  controls.update();

  // Cloth geometry: positions are the simulation array
  const geo = new THREE.PlaneGeometry(CLOTH_W, CLOTH_H, SEG_X, SEG_Y);
  const posAttr = geo.getAttribute("position");
  const pos = posAttr.array as Float32Array;
  const flat = Float32Array.from(pos);
  const count = posAttr.count;
  if (count !== DRAPE_COLS * DRAPE_ROWS) throw new Error("holocloth: grid does not match the drape");
  pos.set(drapePositions());
  const prev = Float32Array.from(pos);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const cavity = new Float32Array(count);
  const cavAttr = new THREE.BufferAttribute(cavity, 1);
  cavAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("aCavity", cavAttr);
  geo.computeVertexNormals();
  const COLS = SEG_X + 1, ROWS = SEG_Y + 1;

  // constraints in build order: structural (right, down), shear (both diagonals), bend (2 apart, right and down)
  const cA: number[] = [], cB: number[] = [], cRest: number[] = [], cMul: number[] = [];
  const addC = (a: number, b: number, mul: number) => {
    cA.push(a);
    cB.push(b);
    cRest.push(Math.hypot(flat[b * 3] - flat[a * 3], flat[b * 3 + 1] - flat[a * 3 + 1], flat[b * 3 + 2] - flat[a * 3 + 2]));
    cMul.push(mul);
  };
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (x < SEG_X) addC(i, i + 1, 1.0);
      if (y < SEG_Y) addC(i, i + COLS, 1.0);
      if (x < SEG_X && y < SEG_Y) {
        addC(i, i + COLS + 1, 0.85);
        addC(i + 1, i + COLS, 0.85);
      }
      if (x < SEG_X - 1) addC(i, i + 2, 0.35);
      if (y < SEG_Y - 1) addC(i, i + 2 * COLS, 0.35);
    }
  }
  const NC = cA.length;
  const nbr: number[][] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const n: number[] = [];
      if (x > 0) n.push(y * COLS + x - 1);
      if (x < SEG_X) n.push(y * COLS + x + 1);
      if (y > 0) n.push((y - 1) * COLS + x);
      if (y < SEG_Y) n.push((y + 1) * COLS + x);
      nbr.push(n);
    }
  }

  // grab state
  let grabIdx: number[] = [], grabW: number[] = [], grabOff: number[] = [];
  const grabTarget = new THREE.Vector3();
  const applyGrab = () => {
    for (let k = 0; k < grabIdx.length; k++) {
      const i = grabIdx[k] * 3, w = grabW[k];
      pos[i] += (grabTarget.x + grabOff[k * 3] - pos[i]) * w;
      pos[i + 1] += (grabTarget.y + grabOff[k * 3 + 1] - pos[i + 1]) * w;
      pos[i + 2] += (grabTarget.z + grabOff[k * 3 + 2] - pos[i + 2]) * w;
    }
  };

  const damp = Math.pow(1 - Math.min(VISCOSITY, 0.99), SUBSTEP * 60);
  const tmp = new Float32Array(count * 3);
  const substep = () => {
    for (let i = 0; i < count * 3; i++) {
      const cur = pos[i];
      pos[i] = cur + (cur - prev[i]) * damp;
      prev[i] = cur;
    }
    // Laplacian smoothing toward the 4-neighbour average
    const k = SMOOTHING * 0.5;
    tmp.set(pos);
    for (let v = 0; v < count; v++) {
      const n = nbr[v];
      let ax = 0, ay = 0, az = 0;
      for (const j of n) {
        ax += tmp[j * 3];
        ay += tmp[j * 3 + 1];
        az += tmp[j * 3 + 2];
      }
      const inv = 1 / n.length;
      pos[v * 3] += (ax * inv - tmp[v * 3]) * k;
      pos[v * 3 + 1] += (ay * inv - tmp[v * 3 + 1]) * k;
      pos[v * 3 + 2] += (az * inv - tmp[v * 3 + 2]) * k;
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let c = 0; c < NC; c++) {
        const a = cA[c] * 3, b = cB[c] * 3;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d === 0) continue;
        const corr = ((d - cRest[c]) / d) * 0.5 * STIFFNESS * cMul[c];
        pos[a] += dx * corr;
        pos[a + 1] += dy * corr;
        pos[a + 2] += dz * corr;
        pos[b] -= dx * corr;
        pos[b + 1] -= dy * corr;
        pos[b + 2] -= dz * corr;
      }
      applyGrab();
    }
  };
  let acc = 0;
  const step = (dt: number) => {
    acc += Math.min(dt, 0.05);
    let n = 0;
    while (acc >= SUBSTEP) {
      substep();
      acc -= SUBSTEP;
      if (++n >= MAX_SUBSTEPS) {
        acc = 0;
        break;
      }
    }
  };

  const normAttr = () => geo.getAttribute("normal").array as Float32Array;
  const cavRaw = new Float32Array(count);
  const cell = Math.min(CLOTH_W / SEG_X, CLOTH_H / SEG_Y);
  const computeCavity = () => {
    const nrm = normAttr();
    for (let v = 0; v < count; v++) {
      const n = nbr[v];
      let ax = 0, ay = 0, az = 0;
      for (const j of n) {
        ax += pos[j * 3];
        ay += pos[j * 3 + 1];
        az += pos[j * 3 + 2];
      }
      const inv = 1 / n.length;
      const lx = ax * inv - pos[v * 3], ly = ay * inv - pos[v * 3 + 1], lz = az * inv - pos[v * 3 + 2];
      const dot = lx * nrm[v * 3] + ly * nrm[v * 3 + 1] + lz * nrm[v * 3 + 2];
      cavRaw[v] = Math.min(1, Math.max(0, (dot / cell) * 6));
    }
    for (let v = 0; v < count; v++) {
      const n = nbr[v];
      let s = 0;
      for (const j of n) s += cavRaw[j];
      cavity[v] = 0.5 * cavRaw[v] + 0.5 * (s / n.length);
    }
    cavAttr.needsUpdate = true;
  };

  // Material
  const baseColor = new THREE.Color("#cfe3f2");
  const textures: any[] = [];
  const rough = document.createElement("canvas");
  rough.width = rough.height = 256;
  {
    const ctx = rough.getContext("2d")!;
    const img = ctx.createImageData(256, 256);
    const rand = mulberry32(4242);
    for (let p = 0; p < 256 * 256; p++) {
      const v = Math.round(215 + (rand() - 0.5) * 70);
      img.data[p * 4] = img.data[p * 4 + 1] = img.data[p * 4 + 2] = v;
      img.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const roughTex = new THREE.CanvasTexture(rough);
  roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(4, 4);
  roughTex.anisotropy = maxAniso;
  textures.push(roughTex);

  const surface = document.createElement("canvas");
  surface.width = SURF_W;
  surface.height = SURF_H;
  const surfTex = new THREE.CanvasTexture(surface);
  surfTex.colorSpace = THREE.SRGBColorSpace;
  surfTex.anisotropy = maxAniso;
  textures.push(surfTex);

  const lut = new THREE.DataTexture(DFG_LUT_R185, 16, 16, THREE.RGFormat, THREE.HalfFloatType);
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.wrapS = lut.wrapT = THREE.ClampToEdgeWrapping;
  lut.generateMipmaps = false;
  lut.needsUpdate = true;
  textures.push(lut);

  const material = new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    alphaToCoverage: true,
    transparent: false,
    color: baseColor,
    metalness: 1.0,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    sheen: 0.2,
    sheenRoughness: 0.55,
    sheenColor: baseColor.clone().lerp(new THREE.Color(1, 1, 1), 0.5),
    iridescence: 0.4,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [120, 480],
    normalScale: new THREE.Vector2(0.15, 0.15),
    roughnessMap: roughTex,
  });
  const customUniforms = {
    uHoloIntensity: { value: 0.35 },
    uHoloScale: { value: 300 },
    uBandFreq: { value: 0.6 },
    uRadialFreq: { value: 1.6 },
    uSaturation: { value: 0.25 },
    uHueShift: { value: 0.55 },
    uSparkle: { value: 0.9 },
    uSpecTint: { value: 0.15 },
    uSurfaceMap: { value: surfTex },
    uSurfaceOpacity: { value: 1.0 },
    uCavityAmount: { value: 1.0 },
    uCornerRound: { value: 0.0 },
    uClothSize: { value: new THREE.Vector2(CLOTH_W, CLOTH_H) },
  };
  material.onBeforeCompile = (shader: any) => {
    // 1. r185 physical lighting (pow4 env bend is already r185 in 0.181)
    let fs: string = shader.fragmentShader;
    fs = swap(fs, "#include <lights_physical_pars_fragment>", LIGHTS_PHYSICAL_PARS_R185);
    fs = swap(fs, "#include <lights_physical_fragment>", LIGHTS_PHYSICAL_FRAGMENT_R185);
    fs = swap(fs, "#include <lights_fragment_begin>", swap(THREE.ShaderChunk.lights_fragment_begin, IRID_181, IRID_185));
    fs = swap(fs, SHEEN_181, SHEEN_185);
    // 2. "#undef OPAQUE": 0.181 already leaves OPAQUE undefined for alphaToCoverage materials
    // 3. custom uniforms (+ the r185 DFG LUT)
    Object.assign(shader.uniforms, customUniforms, { dfgLUT185: { value: lut } });
    // 4. vertex
    shader.vertexShader = VERT_HEAD + swap(shader.vertexShader, "#include <uv_vertex>", VERT_UV);
    // 5.-7. fragment
    fs = swap(fs, "#include <emissivemap_fragment>", FRAG_EMISSIVE);
    fs = swap(fs, "#include <aomap_fragment>", FRAG_AO);
    shader.fragmentShader = FRAG_HEAD + fs;
  };
  material.customProgramCacheKey = () => "holocloth-icechrome-r185";

  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  // Post chain
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 8, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(dpr());
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.18, 0.85, 1.0);
  bloom.strength = 0.2;
  bloom.threshold = 1.0;
  bloom.compositeMaterial.fragmentShader = BLOOM_COMPOSITE_R185;
  bloom.compositeMaterial.needsUpdate = true;
  bloom.blendMaterial.premultipliedAlpha = true;
  bloom.blendMaterial.needsUpdate = true;
  composer.addPass(bloom);
  const outputMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 0.58 } },
    vertexShader: QUAD_VERT,
    fragmentShader: OUTPUT_FRAG,
  });
  const outputPass = new ShaderPass(outputMat);
  composer.addPass(outputPass);
  const grainMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.04 }, uTime: { value: 0 } },
    vertexShader: QUAD_VERT,
    fragmentShader: GRAIN_FRAG,
  });
  const grain = new ShaderPass(grainMat);
  composer.addPass(grain);

  let ready = false;
  let elapsed = 0;
  const draw = () => {
    grainMat.uniforms.uTime.value = elapsed % 61.7;
    composer.render();
  };
  const settle = (dt: number) => {
    step(dt);
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
    computeCavity();
  };

  const resize = () => {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    renderer.setPixelRatio(dpr());
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (still && ready) draw();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(box);

  // Interaction: left-drag on the cloth grabs it (controls off while grabbing); elsewhere OrbitControls orbits.
  // pointerdown listens in the capture phase, so on the cloth it turns the controls off before OrbitControls sees it.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const camDir = new THREE.Vector3();
  let grabId = -1;
  const toNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const hitCloth = (e: PointerEvent) => {
    if (!ready) return null;
    toNdc(e);
    raycaster.setFromCamera(ndc, camera);
    geo.computeBoundingSphere();
    return raycaster.intersectObject(mesh, false)[0] ?? null;
  };
  const onDown = (e: PointerEvent) => {
    if (still || e.button !== 0) return;
    const hit = hitCloth(e);
    if (!hit) return;
    controls.enabled = false;
    grabId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    grabIdx = [];
    grabW = [];
    grabOff = [];
    for (let v = 0; v < count; v++) {
      const dx = pos[v * 3] - hit.point.x, dy = pos[v * 3 + 1] - hit.point.y, dz = pos[v * 3 + 2] - hit.point.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d >= GRAB_RADIUS) continue;
      grabIdx.push(v);
      grabW.push(smooth01(1 - d / GRAB_RADIUS));
      grabOff.push(dx, dy, dz);
    }
    grabTarget.copy(hit.point);
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir, hit.point);
    canvas.style.cursor = "grabbing";
  };
  const onMove = (e: PointerEvent) => {
    if (grabId === e.pointerId) {
      toNdc(e);
      raycaster.setFromCamera(ndc, camera);
      raycaster.ray.intersectPlane(plane, grabTarget);
      return;
    }
    if (still || e.pointerType !== "mouse" || e.buttons) return;
    canvas.style.cursor = hitCloth(e) ? "grab" : "";
  };
  const onUp = (e: PointerEvent) => {
    if (grabId !== e.pointerId) return;
    grabId = -1;
    grabIdx = [];
    grabW = [];
    grabOff = [];
    controls.enabled = true;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor = "";
  };
  canvas.addEventListener("pointerdown", onDown, { capture: true });
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  const onChange = () => {
    if (still && ready) draw();
  };
  controls.addEventListener("change", onChange);

  // The cloth stays hidden until the artwork and the bump have loaded; then it is revealed in the baked drape.
  // three's compileAsync polls each material's program until it is ready; tearing the renderer down while that poll
  // runs makes it read a program that no longer exists (a page error when the cloth is scrolled past mid-compile), so
  // dispose() waits for a pending compile before it frees anything the poll touches
  let pendingCompile: Promise<unknown> | null = null;
  const readyPromise = (async () => {
    const [art, bump] = await Promise.all([loadImage(opts.artwork ?? DEFAULT_ART), loadImage(BUMP_URL)]);
    if (disposed) return;

    // surface compositor: the artwork over the whole sheet (contain-fit on its own corner colour, see header)
    const sctx = surface.getContext("2d")!;
    sctx.clearRect(0, 0, SURF_W, SURF_H);
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const pctx = probe.getContext("2d")!;
    pctx.drawImage(art, 0, 0, 1, 1, 0, 0, 1, 1);
    const [pr, pg, pb] = pctx.getImageData(0, 0, 1, 1).data;
    sctx.fillStyle = `rgb(${pr},${pg},${pb})`;
    sctx.fillRect(0, 0, SURF_W, SURF_H);
    const s = Math.min(SURF_W / art.naturalWidth, SURF_H / art.naturalHeight);
    const dw = art.naturalWidth * s, dh = art.naturalHeight * s;
    sctx.drawImage(art, (SURF_W - dw) / 2, (SURF_H - dh) / 2, dw, dh);
    surfTex.needsUpdate = true;

    // normal map from the bump image (512 x 512, wrap-around central differences x 1.6)
    const N = 512;
    const bc = document.createElement("canvas");
    bc.width = bc.height = N;
    const bctx = bc.getContext("2d", { willReadFrequently: true })!;
    bctx.drawImage(bump, 0, 0, N, N);
    const src = bctx.getImageData(0, 0, N, N);
    const hgt = new Float32Array(N * N);
    for (let p = 0; p < N * N; p++) hgt[p] = (0.2126 * src.data[p * 4] + 0.7152 * src.data[p * 4 + 1] + 0.0722 * src.data[p * 4 + 2]) / 255;
    const out = bctx.createImageData(N, N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (hgt[y * N + ((x + 1) % N)] - hgt[y * N + ((x - 1 + N) % N)]) * 1.6;
        const dy = (hgt[((y + 1) % N) * N + x] - hgt[((y - 1 + N) % N) * N + x]) * 1.6;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const o = (y * N + x) * 4;
        out.data[o] = (-dx * inv * 0.5 + 0.5) * 255;
        out.data[o + 1] = (dy * inv * 0.5 + 0.5) * 255;
        out.data[o + 2] = (inv * 0.5 + 0.5) * 255;
        out.data[o + 3] = 255;
      }
    }
    bctx.putImageData(out, 0, 0);
    const normalTex = new THREE.CanvasTexture(bc);
    normalTex.colorSpace = THREE.NoColorSpace;
    normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
    normalTex.repeat.set(6, 6);
    normalTex.anisotropy = maxAniso;
    textures.push(normalTex);
    material.normalMap = normalTex;
    material.needsUpdate = true;

    // compile the cloth's program for the composer's linear target through three's parallel compile path
    mesh.visible = true;
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.readBuffer);
    const compiling = renderer.compileAsync(scene, camera);
    pendingCompile = compiling;
    renderer.setRenderTarget(prevTarget);
    await compiling;
    pendingCompile = null;
    if (disposed) return;

    if (still) {
      for (let i = 0; i < SETTLE_STEPS; i++) substep();
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
    computeCavity();
    ready = true;
    draw();
  })();

  return {
    ready: readyPromise,
    frame(dt: number) {
      if (!ready || disposed) return;
      elapsed += dt;
      settle(dt);
      controls.update();
      draw();
    },
    dispose() {
      disposed = true;
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown, { capture: true });
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      controls.removeEventListener("change", onChange);
      controls.dispose();
      canvas.style.cursor = "";
      const free = () => {
        geo.dispose();
        material.dispose();
        for (const t of textures) t.dispose();
        envRT.dispose();
        pmrem.dispose();
        renderPass.dispose();
        bloom.dispose();
        outputPass.dispose(); // its ShaderMaterial + full-screen quad
        grain.dispose();
        composer.dispose(); // both render targets (rt is the first) + its copy pass
        renderer.dispose();
        renderer.forceContextLoss();
      };
      if (pendingCompile) pendingCompile.then(free, free);
      else free();
    },
  };
}
