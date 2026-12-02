// GetLayers SVG to 3D, preset "Ring" (liquid chrome, rim + fill), built to its prompt (getlayers_tool_look svg_to_3d,
// 2026-12-01; spec saved with the report). Every number below is the prompt's. Two documented changes:
// - three is the site's 0.181.2, not the pinned 0.158.0 (one three.js per site; the prompt notes the chrome,
//   reflections and bloom shift slightly on later releases; physical light units are the default since r155);
// - zoom is off and one finger scrolls the page (two fingers turn the ring), so the canvas never traps scrolling.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="currentColor"><path fill-rule="evenodd" d="M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4 Z M50 32 A18 18 0 1 1 50 68 A18 18 0 1 1 50 32 Z"/></svg>`;

function buildGeometry() {
  const data = new SVGLoader().parse(SVG.replace(/currentColor/g, "#ffffff"));
  const shapes = data.paths.flatMap((p: unknown) => SVGLoader.createShapes(p));
  const pts = shapes.flatMap((s: any) => s.getPoints(16));
  const box = new THREE.Box2().setFromPoints(pts);
  const sourceSize = Math.max(box.max.x - box.min.x, box.max.y - box.min.y);
  const scaleFactor = 200 / sourceSize;
  const complexity = shapes.reduce((n: number, s: any) => n + s.curves.length + s.holes.reduce((m: number, h: any) => m + h.curves.length, 0), 0);
  const bevelSegments = complexity > 900 ? 8 : complexity > 450 ? 14 : complexity > 160 ? 24 : 32;
  const curveSegments = complexity > 900 ? 8 : complexity > 450 ? 12 : complexity > 160 ? 16 : 20;
  const steps = complexity > 900 ? 1 : 2;
  const holeDims = shapes.flatMap((s: any) => s.holes.map((h: any) => {
    const b = new THREE.Box2().setFromPoints(h.getPoints(16));
    return Math.min(b.max.x - b.min.x, b.max.y - b.min.y);
  }));
  const smallestHole = holeDims.length ? Math.min(...holeDims) : Infinity;
  const bevelSize = Math.max(0.18 / scaleFactor, Math.min(4 / scaleFactor, smallestHole * 0.38));
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 60 / scaleFactor, bevelEnabled: true, bevelSize, bevelThickness: bevelSize * (2.4 / 1.45), bevelOffset: -0.2 * bevelSize,
    bevelSegments, curveSegments, steps,
  });
  geo.center();
  geo.scale(scaleFactor, -scaleFactor, scaleFactor);
  // the Y flip turned the triangles inside out: reverse every triangle's winding (swap vertices 1 and 2)
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < pos.count; i += 3) {
    for (const attr of [pos, uv]) {
      if (!attr) continue;
      for (let k = 0; k < attr.itemSize; k++) {
        const a = attr.array[(i + 1) * attr.itemSize + k];
        attr.array[(i + 1) * attr.itemSize + k] = attr.array[(i + 2) * attr.itemSize + k];
        attr.array[(i + 2) * attr.itemSize + k] = a;
      }
    }
  }
  // normals: caps (|n.z| > 0.94) flat (0, 0, ±1); everything else angle-weighted and welded by position (1e-4)
  const normals = new Float32Array(pos.count * 3);
  const sums = new Map<string, any>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const isCap: boolean[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    const cap = Math.abs(n.z) > 0.94;
    isCap[i / 3] = cap;
    if (cap) continue;
    const corners = [[a, b, c], [b, c, a], [c, a, b]] as const;
    corners.forEach(([p, q, r], k) => {
      const angle = new THREE.Vector3().subVectors(q, p).angleTo(new THREE.Vector3().subVectors(r, p));
      const id = key(i + k);
      const s = sums.get(id) ?? new THREE.Vector3();
      s.addScaledVector(n, angle);
      sums.set(id, s);
    });
  }
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    for (let k = 0; k < 3; k++) {
      const v = isCap[i / 3] ? new THREE.Vector3(0, 0, Math.sign(n.z)) : (sums.get(key(i + k)) ?? n).clone().normalize();
      normals.set([v.x, v.y, v.z], (i + k) * 3);
    }
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return geo;
}

export function mountRing(canvas: HTMLCanvasElement, box: HTMLElement, opts: { still: boolean; dprCap: number }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  // Shader logs are read only in development: reading them makes the main thread wait for every compile (about
  // 180 ms at Lighthouse's phone throttle), and three only logs a failure either way (2026-12-01).
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07070a");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  scene.environment = envRT.texture;
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 5000);
  camera.position.set(0, 0, 420);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 150;
  controls.maxDistance = 900;
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = "pan-y";

  RectAreaLightUniformsLib.init();
  const geo = buildGeometry();
  const caps = new THREE.MeshPhysicalMaterial({ color: "#354a88", metalness: 0.94, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, transmission: 0, ior: 1.48, thickness: 0, envMapIntensity: 2.3, iridescence: 0, side: THREE.FrontSide });
  const walls = new THREE.MeshPhysicalMaterial({ color: "#5d71b3", emissive: "#19223f", emissiveIntensity: 0.11, metalness: 0.94, roughness: 0.18, clearcoat: 1, ior: 1.5, transmission: 0, thickness: 0, envMapIntensity: 2.05, iridescence: 0, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, [caps, walls]);
  const objectGroup = new THREE.Group();
  objectGroup.add(mesh);
  scene.add(objectGroup);
  const lights = new THREE.Group();
  lights.add(new THREE.AmbientLight("#8babff", 0.056));
  const rect = (color: string, intensity: number, w: number, h: number, p: [number, number, number], look: [number, number, number]) => {
    const l = new THREE.RectAreaLight(color, intensity, w, h);
    l.position.set(...p);
    l.lookAt(...look);
    lights.add(l);
  };
  rect("#4d64ab", 3.5, 240, 300, [-90, -40, 170], [0, 0, 0]);
  rect("#7896f7", 16.8, 72, 520, [-165, 20, -60], [-18, 0, 0]);
  rect("#7896f7", 15.4, 72, 520, [165, 10, -58], [18, 0, 0]);
  rect("#99a6dd", 7, 150, 300, [120, 90, 160], [0, 0, 0]);
  scene.add(lights);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.5, 0.9);
  bloom.strength = 0.2;
  bloom.radius = 0.5;
  bloom.threshold = 0.86;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fxaa = new ShaderPass(FXAAShader);
  composer.addPass(fxaa);

  const resize = () => {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    const dpr = Math.min(devicePixelRatio || 1, opts.dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    fxaa.material.uniforms.resolution.value.set(1 / (w * dpr), 1 / (h * dpr));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(box);

  const frame = (dt: number) => {
    if (!opts.still) objectGroup.rotation.y += dt * 0.4;
    controls.update();
    composer.render();
  };
  // reduced motion: a still pose a little turned, so the bevel and the rim light read, redrawn when dragged
  if (opts.still) {
    objectGroup.rotation.y = 0.6;
    controls.addEventListener("change", () => frame(0));
  }
  frame(0);
  return {
    frame,
    dispose() {
      ro.disconnect();
      controls.dispose();
      geo.dispose();
      caps.dispose();
      walls.dispose();
      envRT.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
