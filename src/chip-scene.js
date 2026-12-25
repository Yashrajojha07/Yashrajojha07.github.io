/* ============================================================
   CHIP SCENE - the homepage opening: "first clock edge"
   Loaded after the page is readable (three.js is not in the main bundle).
   The picture is a pure function of (t, p): seconds since it came into view and
   how far it has been scrolled away, so any frame can be redrawn exactly.
     0.0  a loose cloud of cells        0.6  it tightens
     1.0  placement: cells fly to rows  1.9  clock tree and metal layers are drawn
     3.1  the layers press together     3.7  hush
     4.2  first clock edge              4.8  it reaches all 64 leaves at once (peak)
   After that the clock ticks every 2.55 s: the 2.55 ns period of the 90 nm NoC,
   a billion times slower. The tree is a real H-tree, so every leaf is the same
   distance from the root and lights at the same moment.
   ============================================================ */
import {
  WebGLRenderer, Scene, PerspectiveCamera, InstancedBufferGeometry, InstancedBufferAttribute, BoxGeometry, PlaneGeometry, ShaderMaterial, Mesh,
  Vector2, Vector3, Vector4, Color, Sprite, SpriteMaterial, MeshBasicMaterial, CanvasTexture, LinearSRGBColorSpace, HalfFloatType, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const FLY = 1.0, WIRE = 1.9, CLOSE = 3.1, HUSH = 3.7, EDGE = 4.2, TRAVEL = 0.6, PERIOD = 2.55;
export { createSignals } from "./hero-signals.js";
export { PARTS } from "./chip-parts.js";
export const STILL = EDGE + TRAVEL + 2 * PERIOD + 0.35; // the finished pose, for reduced motion
const cl = (x) => Math.min(1, Math.max(0, x));
const io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- floorplan, in units of 1/100 die ---------- */
const MACROS = [ // label, x, z, width, depth, height
  ["RTL CORE", 0, 0, 27, 24, 2.6], ["SRAM", -35, -33, 24, 26, 2.2], ["BRAM", 36, -34, 22, 24, 2.2], ["DSP", 38, 7, 18, 20, 1.9],
  ["FIFO", -39, 5, 16, 15, 1.7], ["PLL", -40, 38, 13, 13, 2], ["CDC", -10, 38, 18, 13, 1.7], ["SPI", 36, 38, 20, 13, 1.7],
];
const LIFT = 3; // how far a part rises when it is pointed at
const CELL = 0, MACRO = 1, TREE = 2, METAL = 3, VIA = 4, PAD = 5, SLAB = 6;

/* the wide branches of the clock tree, for pointing at them */
const TRUNK = [];
(function grow(x, z, h) {
  if (h < 10) return;
  [-1, 1].forEach((i) => { TRUNK.push([x + i * h / 2, z, h / 2, 0]); [-1, 1].forEach((j) => { TRUNK.push([x + i * h, z + j * h / 2, 0, h / 2]); grow(x + i * h, z + j * h, h / 2); }); });
})(0, 0, 25);
/* a part's key to what the shader matches: kind, layer, centre */
const which = (key) => {
  const m = MACROS.find(([s]) => s === key); if (m) return [MACRO, 0, m[1], m[2]];
  return key === "PADS" ? [PAD, 0, 0, 0] : key === "TREE" ? [TREE, 0, 0, 0] : key === "CELLS" ? [CELL, 0, 0, 0] : [METAL, +key[1], 0, 0];
};

function parts() {
  const pos = [], size = [], a = [], b = [];
  const add = (kind, x, y, z, w, h, d, layer = 0, s0 = 0, s1 = 0, dir = 0) => {
    pos.push(x, y, z); size.push(w, h, d); a.push(kind, rnd(pos.length * 0.37), layer, dir); b.push(s0, s1);
  };
  add(SLAB, 0, -2.2, 0, 112, 4.4, 112);
  for (let i = 0; i < 20; i++) { // I/O ring
    const q = -47.5 + i * 5;
    add(PAD, q, 0.35, -53.2, 2.6, 0.7, 2.6); add(PAD, q, 0.35, 53.2, 2.6, 0.7, 2.6); add(PAD, -53.2, 0.35, q, 2.6, 0.7, 2.6); add(PAD, 53.2, 0.35, q, 2.6, 0.7, 2.6);
  }
  MACROS.forEach(([, x, z, w, d, h]) => add(MACRO, x, h / 2, z, w, h, d));
  for (let r = 0; r < 38; r++) { // standard cells sit in rows and never overlap a macro
    const z = -48 + r * 2.6;
    for (let x = -50, i = 0; x < 49; i++) {
      const w = 1.2 + Math.floor(rnd(r * 61 + i) * 4) * 0.9, c = x + w / 2;
      if (c + w / 2 <= 50 && rnd(r * 17 + i * 3) > 0.1 && !MACROS.some(([, mx, mz, mw, md]) => Math.abs(c - mx) < (mw + w) / 2 + 0.8 && Math.abs(z - mz) < md / 2 + 1.9)) add(CELL, c, 0.55, z, w, 1.1, 1.9);
      x += w + 0.45;
    }
  }
  const branch = (x, z, h, s) => { // H-tree: across, then along, then again at half size
    if (h < 6) return;
    const w = h > 20 ? 1 : h > 10 ? 0.75 : 0.5;
    [-1, 1].forEach((i) => {
      add(TREE, x + i * h / 2, 0, z, h, 0.6, w, 0, s, s + h, i > 0 ? 1 : -1);
      [-1, 1].forEach((j) => { add(TREE, x + i * h, 0, z + j * h / 2, w, 0.6, h, 0, s + h, s + 2 * h, j > 0 ? 2 : -2); branch(x + i * h, z + j * h, h / 2, s + 2 * h); });
    });
  };
  branch(0, 0, 25, 0);
  [[1, 110, 2.6, 0.55, 30], [2, 100, 3.2, 0.65, 34], [3, 48, 6, 1.1, 52], [4, 6, 16, 1.7, 100]].forEach(([L, n, pitch, w, max]) => {
    const tracks = Math.floor(100 / pitch), used = {};
    for (let i = 0; i < n; i++) { // alternate layers run at right angles, like real routing
      const k = L * 1000 + i, tr = L === 4 ? i % tracks : Math.floor(rnd(k) * tracks), len = L === 4 ? 100 : max * (0.35 + 0.65 * rnd(k + 0.3));
      const c = L === 4 ? 0 : -50 + len / 2 + rnd(k + 0.6) * (100 - len), q = (tr - (tracks - 1) / 2) * pitch;
      if ((used[tr] ||= []).some(([m, l]) => Math.abs(m - c) < (l + len) / 2 + 1)) continue;
      used[tr].push([c, len]);
      const x = L % 2 ? c : q, z = L % 2 ? q : c, th = L > 2 ? 0.9 : 0.55, dir = (rnd(k + 0.9) > 0.5 ? 1 : -1) * (L % 2 ? 1 : 2);
      add(METAL, x, 0, z, L % 2 ? len : w, th, L % 2 ? w : len, L, 0, len, dir);
      if (L < 4) [-1, 1].forEach((e) => add(VIA, L % 2 ? c + e * (len / 2 - 0.6) : q, -1.2, L % 2 ? q : c + e * (len / 2 - 0.6), 0.5, 1.9, 0.5, L));
    }
  });
  const g = new InstancedBufferGeometry(), box = new BoxGeometry(1, 1, 1);
  g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
  [["iPos", pos, 3], ["iSize", size, 3], ["iA", a, 4], ["iB", b, 2]].forEach(([n, d, k]) => g.setAttribute(n, new InstancedBufferAttribute(new Float32Array(d), k)));
  g.instanceCount = pos.length / 3;
  return g;
}

const VERT = `
  attribute vec3 iPos, iSize; attribute vec4 iA; attribute vec2 iB;
  uniform float uT, uCloud, uLayer[5], uHotA[2]; uniform vec4 uHot[2];
  varying vec3 vN, vL, vS, vW; varying vec4 vA; varying float vRun, vIn, vHot;
  float io(float k){ k = clamp(k, 0.0, 1.0); return k * k * (3.0 - 2.0 * k); }
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void main(){
    float kind = iA.x, seed = iA.y; int L = int(iA.z + 0.5);
    vec3 p = position * iSize, o = iPos, n = normal; vRun = 0.0; vIn = 1.0;
    if (kind < 1.5) {                                                 // cells and macros: cloud, then their row
      float far = length(iPos.xz) / 70.0, big = kind;
      float k = clamp((uT - ${FLY.toFixed(2)} - (big > 0.5 ? 0.0 : 0.12 + far * 0.55 + seed * 0.12)) / (0.75 + 0.2 * big), 0.0, 1.0);
      float th = h1(seed) * 6.2832, cz = h1(seed + 0.31) * 2.0 - 1.0, r = 27.0 * pow(h1(seed + 0.67), 0.45) * uCloud;
      vec3 c = vec3(sqrt(1.0 - cz * cz) * cos(th), cz, sqrt(1.0 - cz * cz) * sin(th)) * r;
      c.xz = rot(uT * 0.7 + r * 0.02) * c.xz; c.y += 30.0 + sin(uT * 1.6 + seed * 20.0) * 0.8;
      float a = io(k), fall = k * k * k, land = uT - ${FLY.toFixed(2)} - 0.12 - far * 0.55 - seed * 0.12 - 0.75;
      o.xz = mix(c.xz, iPos.xz, a);
      o.y = mix(c.y, iPos.y, fall) + sin(k * 3.1416) * 7.0 * (1.0 - big);
      if (land > 0.0) o.y += 0.7 * exp(-land * 7.0) * abs(sin(land * 11.0));    // a small bounce, then still
      p *= mix(big > 0.5 ? 0.0 : 0.62, 1.0, a);
      float w = (1.0 - a) * (seed * 12.0 + uT * 1.4); p.xz = rot(w) * p.xz; p.xy = rot(w * 0.7) * p.xy; n.xz = rot(w) * n.xz; n.xy = rot(w * 0.7) * n.xy;
      vIn = a;
    } else if (kind < 4.5) {                                          // tree, metal, vias: drawn along their length
      o.y += uLayer[L];
      float d = iA.w, len = iB.y - iB.x, g;
      if (kind < 2.5) g = clamp(((uT - ${WIRE.toFixed(2)}) * 95.0 - iB.x) / max(len, 0.01), 0.0, 1.0);
      else g = io((uT - ${WIRE.toFixed(2)} - 0.12 - iA.z * 0.14 - seed * 0.35) / 0.55);
      if (kind > 3.5) p *= g;
      else {
        float s = sign(d), q = abs(d) < 1.5 ? position.x : position.z, u = (q * s + 0.5) * g;   // 0 at the driven end
        float at = (u - 0.5) * s * len; if (abs(d) < 1.5) p.x = at; else p.z = at;
        vRun = iB.x + u * len;
      }
      vIn = step(0.002, g); if (vIn < 0.5) p *= 0.0;
    }
    vHot = 0.0;                                                       // the part being pointed at
    for (int i = 0; i < 2; i++) {
      float k = kind > 3.5 && kind < 4.5 ? 3.0 : kind, same = step(abs(k - uHot[i].x), 0.1);
      if (k > 0.5 && k < 1.5) same *= step(distance(iPos.xz, uHot[i].zw), 0.1);
      if (k > 2.5 && k < 3.5) same *= step(abs(iA.z - uHot[i].y), 0.1);
      vHot += same * uHotA[i];
    }
    if (kind > 0.5 && kind < 1.5) o.y += ${LIFT.toFixed(1)} * vHot;
    vec4 w4 = vec4(o + p, 1.0); vW = w4.xyz; vN = n; vL = position; vS = iSize; vA = iA;
    gl_Position = projectionMatrix * modelViewMatrix * w4;
  }`;

const FRAG = `
  uniform float uT, uFlow, uAge, uCycle, uDim, uLight, uFirst, uRest; uniform vec3 uBlue, uViolet, uGold, uEye;
  varying vec3 vN, vL, vS, vW; varying vec4 vA; varying float vRun, vIn, vHot;
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  void main(){
    float kind = vA.x, seed = vA.y; vec3 n = normalize(vN), v = normalize(uEye - vW);
    float key = max(dot(n, normalize(vec3(-0.45, 0.8, 0.35))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float spec = pow(max(dot(reflect(-normalize(vec3(0.5, 0.75, -0.55)), n), v), 0.0), 26.0);
    vec3 e3 = (0.5 - abs(vL)) * vS; float top = step(0.5, abs(n.y));
    float edge = top > 0.5 ? min(e3.x, e3.z) : min(e3.y, max(e3.x, e3.z));
    /* the leaves of the tree are on a 12.5 grid; light spreads from each when the edge arrives */
    float leaf = length(vW.xz - (floor(vW.xz / 12.5) + 0.5) * 12.5);
    float fire = uAge < 0.0 ? 0.0 : exp(-uAge * 1.9) * exp(-pow(max(leaf - uAge * 9.0, 0.0) / 2.6, 2.0)) * mix(0.75, 1.5, uFirst);
    vec3 c, glow = vec3(0.0);
    if (kind > 5.5) {
      c = vec3(0.050, 0.058, 0.082) * (0.55 + 0.6 * key) + uBlue * 0.05 * rim;
      if (top > 0.5) { float row = smoothstep(0.42, 0.5, abs(fract((vW.z + 48.0) / 2.6) - 0.5)) * step(max(abs(vW.x), abs(vW.z)), 50.0); c += uBlue * 0.05 * row; glow = uGold * fire * 0.16 * step(max(abs(vW.x), abs(vW.z)), 50.0); }
      c += uBlue * smoothstep(0.45, 0.0, edge) * 0.3;
    } else if (kind > 4.5) { c = uGold * (0.16 + 0.34 * key) + spec * uGold * 0.6;
    } else if (kind > 3.5) { c = uBlue * (0.12 + 0.2 * key);
    } else if (kind > 2.5) {                                          // metal, with data launched by each clock edge
      float hi = vA.z / 4.0, len = max(vS.x, vS.z);
      c = mix(uBlue * vec3(0.55, 0.62, 0.8), uBlue, hi) * (0.1 + 0.34 * key + 0.10 * hi) + spec * uBlue * 0.55 + uBlue * rim * 0.10;
      float live = step(h1(seed + uCycle * 0.137), vA.z > 3.5 ? 0.0 : 0.5), x = (uAge - 0.12 - seed * 0.5) / 1.25 * (len + 16.0) - vRun;
      glow = (h1(seed + 0.5) < 0.3 ? uViolet : uBlue) * live * step(0.0, uAge) * uFlow * smoothstep(0.0, 0.8, x) * exp(-max(x, 0.0) / 6.0) * 1.35;
    } else if (kind > 1.5) {                                          // clock tree: the brightest thing in the picture
      c = uGold * (0.13 + 0.2 * key) + spec * uGold * 0.3;
      float f = uFlow, d = uT < ${EDGE.toFixed(2)} ? -1.0 : mod(uT - ${EDGE.toFixed(2)}, ${PERIOD.toFixed(2)}) / ${TRAVEL.toFixed(2)} * 87.5 - vRun;
      glow = uGold * step(0.0, d) * (0.35 + 1.3 * exp(-d / 16.0)) * exp(-max(d - 87.5, 0.0) / 62.0) * mix(0.8, 1.25, uFirst);
      float draw = (uT - ${WIRE.toFixed(2)}) * 95.0 - vRun; glow += uGold * 0.7 * exp(-max(draw, 0.0) / 9.0);
    } else {
      bool core = kind > 0.5 && dot(vS, vec3(1.0)) > 52.0;
      vec3 tone = kind > 0.5 ? (core ? uViolet : uBlue) * 0.23 : mix(uBlue, uViolet, step(0.82, h1(seed + 0.2))) * (0.16 + 0.3 * h1(seed + 0.9));
      c = tone * (0.35 + 0.9 * key) + (core ? uViolet : uBlue) * (smoothstep(0.35, 0.0, edge) * (kind > 0.5 ? 0.42 : 0.10) + rim * 0.1);
      c += mix(uBlue, uViolet, 0.35) * 0.55 * (1.0 - vIn) * (0.45 + 0.55 * h1(seed + 0.4)) * (0.6 + 0.6 * key);   // the loose cloud is lit from inside
      vec3 h = vW - vec3(0.0, 30.0, 0.0);                             // and has one warm spark at its heart
      glow = uGold * (1.0 - vIn) * exp(-dot(h, h) / 110.0) * (0.3 + 0.3 * smoothstep(0.5, 1.1, uT)) * (0.35 + key);
      c *= 1.0 - 0.75 * (1.0 - vIn) * exp(-dot(h, h) / 150.0);
      if (kind < 0.5) c *= 1.0 - 0.9 * clamp(fire * 1.6, 0.0, 1.0);   // gold replaces the blue, so it never fades through grey
      glow += uGold * fire * (kind > 0.5 ? 0.22 : 0.95);
    }
    c *= uDim;
    c += uLight * uBlue * (kind > 2.5 && kind < 3.5 ? 0.22 : 0.05) * (0.4 + key);
    /* pointed at: this part lights up along its edges, the rest steps back */
    float rest = uRest * (1.0 - min(vHot, 1.0)); c *= 1.0 - (0.55 - 0.25 * uLight) * rest; glow *= 1.0 - 0.65 * rest;
    bool block = kind > 0.5 && kind < 1.5; vec3 tone = kind > 4.5 || (kind > 1.5 && kind < 2.5) ? uGold : block && dot(vS, vec3(1.0)) > 52.0 ? uViolet : uBlue;
    c *= 1.0 + (kind < 0.5 ? 0.6 : 0.9) * vHot; glow += tone * vHot * (block ? 0.10 + 0.95 * smoothstep(0.7, 0.0, edge) : kind < 0.5 ? 0.05 : 0.38);
    gl_FragColor = vec4(c + glow, 1.0);
  }`;

const text = (str, w, px, color) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = 64;
  const c = cv.getContext("2d"); c.font = `600 ${px}px 'Google Sans Code','Roboto Mono',ui-monospace,monospace`; c.fillStyle = color; c.textBaseline = "middle"; c.textAlign = w === 512 ? "left" : "center";
  c.fillText(str, w === 512 ? 4 : w / 2, 34);
  return new CanvasTexture(cv);
};

export function createChip(canvas) {
  const small = window.innerWidth < 700; // phones: no layer names, they would be too small to read
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace; // colours below are already display values
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5); renderer.setPixelRatio(ratio);
  const rgb = (r, g, b) => new Color().setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace);
  const u = {
    uT: { value: 0 }, uCloud: { value: 1 }, uLayer: { value: [0, 0, 0, 0, 0] }, uFlow: { value: 0 }, uAge: { value: -1 }, uCycle: { value: 0 }, uDim: { value: 1 }, uFirst: { value: 1 }, uLight: { value: 0 },
    uHot: { value: [new Vector4(-9, 0, 0, 0), new Vector4(-9, 0, 0, 0)] }, uHotA: { value: [0, 0] }, uRest: { value: 0 },
    uBlue: { value: rgb(138, 180, 248) }, uViolet: { value: rgb(197, 138, 249) }, uGold: { value: rgb(253, 205, 105) }, uEye: { value: new Vector3() },
  };
  const scene = new Scene(); scene.background = rgb(19, 19, 20);
  const body = new Mesh(parts(), new ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG })); body.frustumCulled = false;
  const names = MACROS.map(([s, x, z, w, , h]) => {
    const g = new PlaneGeometry(w * 0.86, w * 0.86 / 4); g.rotateX(-Math.PI / 2);
    const m = new Mesh(g, new MeshBasicMaterial({ map: text(s, 256, 44, "#DCE7FD"), transparent: true, depthWrite: false, opacity: 0 })); m.position.set(x, h + 0.08, z); return m;
  });
  const tags = ["CLOCK TREE", "METAL 1", "METAL 2", "METAL 3", "METAL 4"].map((s) => { const m = new Sprite(new SpriteMaterial({ map: text(s, 512, 40, "#FFFFFF"), transparent: true, depthTest: false, opacity: 0 })); m.center.set(0, 0.5); return m; });
  const floor = new Mesh(new PlaneGeometry(330, 330), new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, // contact shadow (light theme), faint light (dark theme)
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uLight, uAge; uniform vec3 uBlue; varying vec2 vP;
      void main(){ vec2 q = max(abs(vP) - 48.0, 0.0); float a = exp(-dot(q, q) / mix(900.0, 260.0, uLight)); gl_FragColor = mix(vec4(uBlue, a * 0.10), vec4(0.08, 0.14, 0.32, a * 0.34), uLight); }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -9;
  scene.add(floor, body, ...names, ...tags);
  const camera = new PerspectiveCamera(27, 1, 10, 900), look = new Vector3();
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new Vector2(256, 256), 0.55, 0.55, 0.5);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom);

  let mx = 0, my = 0, light = false, W = 1, H = 1; const at = new Vector3(), dir = new Vector3(); let hot = [];
  const px = (x, y, z) => { at.set(x, y, z).project(camera); return [(at.x + 1) / 2 * W, (1 - at.y) / 2 * H]; };
  return {
    ready: EDGE + TRAVEL + 0.4, // parts can be pointed at once the opening is over
    /* hot: up to two [key, amount], the part being pointed at and the one just left */
    glow(list) {
      hot = list; let max = 0;
      [0, 1].forEach((i) => { const [key, a] = list[i] || [null, 0]; if (key) u.uHot.value[i].set(...which(key)); u.uHotA.value[i] = a; max = Math.max(max, a); });
      u.uRest.value = max;
    },
    /* which part is at this canvas pixel, and the point the arrow should touch. Blocks win
       over the wires above them: they are what people point at, and the wires are thin. */
    pick(x, y) {
      for (let L = 4; L >= 0; L--) { // the layer names, while the layers are apart
        const s = tags[L]; if (s.material.opacity < 0.4) continue;
        const [a, b] = px(s.position.x, s.position.y, s.position.z), k = s.scale.x * H / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(s.position));
        const wide = k * (L ? 0.34 : 0.48); if (x > a - 6 && x < a + wide && Math.abs(y - b) < k / 18 + 3) return { key: L ? "M" + L : "TREE", px: [a + wide / 2, b - k / 22] };
      }
      const o = camera.position; dir.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(camera).sub(o).normalize();
      let best = null, near = 1e9;
      for (const [key, mx, mz, w, d, h] of MACROS) {
        let a = -1e9, b = 1e9; [[o.x - mx, dir.x, w / 2 + 0.5], [o.y - h / 2, dir.y, h / 2], [o.z - mz, dir.z, d / 2 + 0.5]].forEach(([q, v, r]) => { const s = (-r - q) / v, e = (r - q) / v; a = Math.max(a, Math.min(s, e)); b = Math.min(b, Math.max(s, e)); });
        if (a < b && a > 0 && a < near) { near = a; best = { key, box: [mx, mz, w / 2, d / 2, h] }; }
      }
      if (best) return best;
      const on = (h) => { const s = (h - o.y) / dir.y; return [o.x + dir.x * s, h, o.z + dir.z * s]; };
      let q = on(0.7), far = Math.max(Math.abs(q[0]), Math.abs(q[2])); if (far > 51 && far < 56) return { key: "PADS", at: q };
      q = on(u.uLayer.value[4]); if (Math.abs(q[2]) < 50 && [8, 24, 40].some((c) => Math.abs(Math.abs(q[0]) - c) < 1.5)) return { key: "M4", at: q };
      q = on(u.uLayer.value[0]); if (TRUNK.some(([a, b, w, d]) => Math.abs(q[0] - a) < w + 1.5 && Math.abs(q[2] - b) < d + 1.5)) return { key: "TREE", at: q };
      q = on(1); return Math.max(Math.abs(q[0]), Math.abs(q[2])) < 51 ? { key: "CELLS", at: q } : null;
    },
    /* where the arrow touches, in canvas pixels: the far edge of a block, or the spot itself */
    tip(hit) {
      if (hit.px) return hit.px; if (hit.at) return px(...hit.at);
      const [x, z, w, d, h] = hit.box, c = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => px(x + i * w, h + LIFT, z + j * d));
      return [px(x, h + LIFT, z)[0], Math.min(...c.map((p) => p[1])) + 4];
    },
    hush: HUSH, edge: EDGE, top: () => u.uLayer.value[4] + 1,
    /* the ellipse around the resting chip that the background keeps out of, in canvas pixels */
    zone() { const s = H / (2 * Math.tan(camera.fov * Math.PI / 360) * 322 * Math.max(1, 1.1 / camera.aspect)); return { x: W / 2, y: H / 2 + 5 * s, rx: 88 * s, ry: 62 * s }; },
    project: px, // world to canvas pixels
    resize(w, h) { W = w; H = h; renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    pointer(x, y) { mx += (x - mx) * 0.05; my += (y - my) * 0.05; },
    theme(l) { light = l; u.uLight.value = l ? 1 : 0; scene.background = l ? rgb(255, 255, 255) : rgb(19, 19, 20); tags.forEach((s) => s.material.color.copy(l ? rgb(60, 80, 120) : rgb(190, 205, 235))); },
    draw(t, p = 0) {
      const open = io(p * 2.2), since = t - EDGE - TRAVEL, n = Math.floor(since / PERIOD);
      u.uT.value = t;
      u.uCloud.value = (0.7 + 0.3 * io(t / 0.6)) * (1 + 0.03 * Math.sin(t * 2)) * (1 - 0.34 * io((t - 0.6) / 0.4)); // breathes, then tightens
      u.uAge.value = since < 0 ? -1 : since - n * PERIOD; u.uCycle.value = Math.max(0, n); u.uFirst.value = n <= 0 ? 1 : 0;
      u.uFlow.value = io((since + 0.1) / 0.3);
      u.uDim.value = lerp(1, 0.42, io((t - HUSH + 0.1) / 0.4)) + 0.58 * io((since + 0.05) / 0.5);
      /* layers hover while they are drawn, lift a touch, then press down one after the other */
      for (let L = 0; L < 5; L++) {
        const s = t - CLOSE - L * 0.07, k = cl(s / 0.42), press = k * k * k, after = Math.max(0, s - 0.42);
        const apart = lerp(1 + 0.1 * Math.sin(Math.PI * cl((s + 0.35) / 0.35)), 0.2, press) + (after > 0 ? 0.05 * Math.exp(-after * 6) * Math.sin(after * 20) : 0);
        const gap = apart + open * 1.15;
        u.uLayer.value[L] = 4 + L * 1.5 + (L + 0.6) * 8.4 * gap + 0.25 * Math.sin(t * 0.9 + L * 0.8) * gap + hot.reduce((s, [k, a]) => s + (k === (L ? "M" + L : "TREE") ? a * LIFT * 0.7 : 0), 0);
        const s1 = tags[L]; s1.position.set(54, u.uLayer.value[L], -50); s1.material.opacity = small ? 0 : 0.9 * cl((gap - 0.45) / 0.35) * io((t - WIRE - L * 0.14) / 0.5);
      }
      names.forEach((m, i) => { const a = hot.reduce((s, [k, v]) => s + (k === MACROS[i][0] ? v : 0), 0); m.position.y = MACROS[i][5] + 0.08 + LIFT * a; m.material.opacity = 0.75 * io((t - FLY - 1 - i * 0.05) / 0.5) * lerp(0.75, 1, open) * (1 - 0.5 * u.uRest.value * (1 - a)) + 0.4 * a; });
      /* camera: low on the cloud, climbs as the chip is made, leans in for the hush, pulls back on the edge, then drifts */
      const rise = io((t - 0.7) / 2.6), lean = io((t - CLOSE - 0.3) / 0.9) * (1 - io((t - EDGE - 0.15) / 1.1)), hold = io((t - 5.2) / 3);
      const a = lerp(0.28, 0.86, rise) + 0.2 * Math.sin((t - 5.2) * 0.16) * hold - open * 0.42 + mx * 0.09;
      const tilt = lerp(0.2, 0.66, rise) + 0.03 * Math.sin(t * 0.21) * hold + open * -0.16 - my * 0.05;
      const wide = Math.max(open, io((t - 1.9) / 0.7) * (1 - io((t - CLOSE) / 0.8)));  // room for the layer names while the layers are apart
      const r = (lerp(300, 322, rise) - 14 * lean + 26 * wide) * Math.max(1, 1.1 / camera.aspect);
      const side = small ? 0 : 11 * wide;
      look.set(side * Math.cos(a), lerp(24, 7, rise) + open * 22 + 7 * Math.sin(Math.PI * cl((t - 1.4) / 2.2)), -side * Math.sin(a));
      camera.position.set(look.x + Math.sin(a) * Math.cos(tilt) * r, look.y + Math.sin(tilt) * r, look.z + Math.cos(a) * Math.cos(tilt) * r); camera.lookAt(look);
      u.uEye.value.copy(camera.position);
      const k = r * 0.1; tags.forEach((s) => s.scale.set(k, k / 8, 1));
      if (light) renderer.render(scene, camera); else composer.render(); // glow needs a dark page
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      bloom.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
