// three ships without its own type declarations and @types/three is not installed (the site builds with esbuild,
// which does not type-check); as in src/lib/halvane/three.d.ts, these lines keep the editor quiet about the
// GetLayers engines' imports (particle-forms, svg-to-3d).
declare module "three";
declare module "three/examples/jsm/controls/OrbitControls.js";
declare module "three/examples/jsm/loaders/SVGLoader.js";
declare module "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
declare module "three/examples/jsm/environments/RoomEnvironment.js";
declare module "three/examples/jsm/postprocessing/EffectComposer.js";
declare module "three/examples/jsm/postprocessing/RenderPass.js";
declare module "three/examples/jsm/postprocessing/UnrealBloomPass.js";
declare module "three/examples/jsm/postprocessing/OutputPass.js";
declare module "three/examples/jsm/postprocessing/ShaderPass.js";
declare module "three/examples/jsm/shaders/FXAAShader.js";
