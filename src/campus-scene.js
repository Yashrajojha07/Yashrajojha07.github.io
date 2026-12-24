/* ============================================================
   CAMPUS SCENE - IIIT Delhi, behind the opened college card
   Loaded only when the card opens (three.js lives in this chunk).
   The picture is a pure function of (t, p): seconds since opening and scroll
   progress through the project list, so any frame can be redrawn exactly.
     0.2  gold root lights at the academic block    1.0  hush
     1.4  pulse: buildings rise as it passes (peak ~2.6)
     5.5  whole campus awake, slow orbit from here on
   ============================================================ */
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, Float32BufferAttribute, ShaderMaterial, Mesh, PlaneGeometry,
  ShapeUtils, Vector2, Vector3, Color, DoubleSide, BackSide, AdditiveBlending, SphereGeometry, InstancedMesh, IcosahedronGeometry, Matrix4,
  Sprite, SpriteMaterial, CanvasTexture, LinearSRGBColorSpace,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { campus, city, roads, pitches, parks } from "./campus-data.js";

const FLOOR = 3.6, PULSE = 1.4, AWAKE = 7;
const cl = (x) => Math.min(1, Math.max(0, x));
const io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- geometry from outlines ---------- */
const pairs = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new Vector2(a[i], a[i + 1])); return o; };
const middle = (pts) => { let x = 0, y = 0; pts.forEach((p) => { x += p.x; y += p.y; }); return [x / pts.length, y / pts.length]; };

function buildingMesh(uniforms) {
  const pos = [], nor = [], info = [], wall = []; // info: distance, height, campus?, seed   wall: metres along the wall
  const add = (pts, h, main, seed) => {
    if (ShapeUtils.isClockWise(pts)) pts.reverse();
    const [cx, cz] = middle(pts), d = Math.hypot(cx, cz);
    const v = (x, y, z, nx, ny, nz, u) => { pos.push(x, y, z); nor.push(nx, ny, nz); info.push(d, h, main, seed); wall.push(u); };
    let run = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], len = a.distanceTo(b) || 1, nx = (b.y - a.y) / len, nz = -(b.x - a.x) / len;
      const q = [[a, 0, run], [b, 0, run + len], [b, h, run + len], [a, 0, run], [b, h, run + len], [a, h, run]];
      q.forEach(([p, y, u]) => v(p.x, y, p.y, nx, 0, nz, u));
      run += len;
    });
    ShapeUtils.triangulateShape(pts, []).flat().forEach((i) => v(pts[i].x, h, pts[i].y, 0, 1, 0, 0));
  };
  campus.forEach(([f, , o], i) => add(pairs(o), f * FLOOR, 1, rnd(i + 1)));
  city.forEach(([f, o], i) => add(pairs(o), (f || 2 + Math.floor(rnd(i) * 3)) * FLOOR, 0, rnd(i + 50)));
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("aInfo", new Float32BufferAttribute(info, 4)); g.setAttribute("aWall", new Float32BufferAttribute(wall, 1));
  return new Mesh(g, new ShaderMaterial({ uniforms, side: DoubleSide, vertexShader: `
    attribute vec4 aInfo; attribute float aWall; uniform float uR;
    varying vec4 vInfo; varying vec3 vN; varying float vU, vY, vTop, vZ, vOn;
    void main(){
      vInfo = aInfo; vN = normal; vU = aWall;
      float k = clamp((uR - aInfo.x) / (90.0 + 60.0 * aInfo.w), 0.0, 1.0);
      float s = k - 1.0, g = 1.0 + 2.2 * s * s * s + 1.2 * s * s;   // rises, overshoots a little, settles
      vOn = clamp((uR - aInfo.x - 70.0) / 160.0, 0.0, 1.0);          // lights come on after the walls
      vec3 p = position; p.y *= max(g, 0.0); vY = p.y; vTop = aInfo.y * g;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv;
    }`, fragmentShader: `
    uniform float uT, uFog; uniform vec3 uHaze, uBlue, uViolet, uWarm;
    varying vec4 vInfo; varying vec3 vN; varying float vU, vY, vTop, vZ, vOn;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      if (vTop < 0.05) discard;
      float main1 = vInfo.z; vec3 c = mix(vec3(0.035, 0.043, 0.066), vec3(0.07, 0.092, 0.15), main1);
      if (abs(vN.y) < 0.5) {
        c *= 0.65 + 0.5 * abs(vN.x);
        vec2 g = vec2(vU / 3.4, vY / ${FLOOR.toFixed(1)}), id = floor(g), f = fract(g);
        float far = 1.0 - smoothstep(0.385, 0.88, vZ * uFog);              // fade the pattern before it can shimmer
        float win = smoothstep(0.2, 0.26, f.x) * smoothstep(0.8, 0.74, f.x) * smoothstep(0.28, 0.34, f.y) * smoothstep(0.82, 0.76, f.y);
        float r = hash(id + vInfo.w * 91.0), r2 = hash(id + vInfo.w * 37.0 + 5.0);
        float lit = step(r, mix(0.2, 0.5, main1)) * smoothstep(r2 * 0.8, r2 * 0.8 + 0.2, vOn);
        lit *= 0.82 + 0.18 * sin(uT * (0.4 + r2) + r2 * 40.0);
        vec3 lamp = r2 < 0.55 ? uWarm : (r2 < 0.85 ? uBlue : uViolet);
        c = mix(c, c * 0.45, win * main1);
        c += lamp * win * lit * mix(0.5, 1.1, main1) * mix(0.35, 1.0, far);
        c += uBlue * smoothstep(0.7, 0.0, vTop - vY) * mix(0.22, 1.25, main1);
        c += uBlue * 0.16 * main1 * exp(-vY / 5.0);                  // light spilling up from the ground
      } else c += uBlue * 0.05 * main1;
      float fog = exp(-uFog * uFog * vZ * vZ);
      gl_FragColor = vec4(mix(uHaze, c, fog), 1.0);
    }` }));
}

/* flat strips along each line; packets of light run along them */
function stripMesh(lines, uniforms) {
  const pos = [], info = [], kind = [];
  lines.forEach(([pts, width, type, closed], n) => {
    const p = closed ? [...pts, pts[0]] : pts;
    let run = rnd(n) * 400;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], len = a.distanceTo(b); if (len < 0.1) continue;
      const ox = (-(b.y - a.y) / len) * width / 2, oz = ((b.x - a.x) / len) * width / 2;
      [[a, 1, 0], [b, 1, len], [b, -1, len], [a, 1, 0], [b, -1, len], [a, -1, 0]].forEach(([q, s, l]) => {
        pos.push(q.x + ox * s, type === 2 ? 0.25 : 0.15, q.y + oz * s); info.push(run + l, s, rnd(n + 9)); kind.push(type);
      });
      run += len;
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("aInfo", new Float32BufferAttribute(info, 3)); g.setAttribute("aKind", new Float32BufferAttribute(kind, 1));
  return new Mesh(g, new ShaderMaterial({ uniforms, side: DoubleSide, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: `
    attribute vec3 aInfo; attribute float aKind; varying vec3 vI; varying float vK, vZ, vD;
    void main(){ vI = aInfo; vK = aKind; vD = length(position.xz); vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`, fragmentShader: `
    uniform float uT, uR, uFog; uniform vec3 uBlue, uViolet, uGold, uGreen; varying vec3 vI; varying float vK, vZ, vD;
    void main(){
      float on = smoothstep(0.0, 40.0, uR - vD); if (on <= 0.0) discard;
      vec3 c;
      if (vK > 1.5) c = uGreen * 0.75;                                // sports courts
      else {
        float dir = vI.z < 0.5 ? 1.0 : -1.0, x = fract(dir * vI.x / 130.0 - uT * (0.13 + 0.07 * vI.z));
        float head = smoothstep(0.86, 0.99, x) * step(x, 0.995);     // tail, then a bright front
        c = uBlue * mix(0.24, 0.34, vK) + (vI.z < 0.35 ? uGold : (vI.z < 0.75 ? uBlue : uViolet)) * head * 1.5;
      }
      gl_FragColor = vec4(c * on * exp(-uFog * uFog * vZ * vZ) * smoothstep(620.0, 420.0, vD), 1.0);
    }` }));
}

function ground(uniforms) {
  const g = new PlaneGeometry(3600, 3600); g.rotateX(-Math.PI / 2);
  return new Mesh(g, new ShaderMaterial({ uniforms, vertexShader: `
    varying vec3 vP; varying float vZ; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`, fragmentShader: `
    uniform float uT, uR, uFog, uRoot; uniform vec3 uBg, uHaze, uBlue, uGold; varying vec3 vP; varying float vZ;
    float line(vec2 p, float s){ vec2 g = abs(fract(p / s - 0.5) - 0.5) * s; vec2 w = fwidth(p) * 1.2; vec2 l = 1.0 - smoothstep(vec2(0.0), w + 0.12, g); return max(l.x, l.y); }
    void main(){
      float d = length(vP.xz), on = smoothstep(0.0, 60.0, uR - d);
      vec3 c = uBg + uBlue * line(vP.xz, 24.0) * 0.11 * on * smoothstep(620.0, 100.0, d);
      float ring = exp(-pow((uR - d) / 9.0, 2.0)) + 0.35 * exp(-max(uR - d, 0.0) / 45.0) * step(d, uR);
      c += uGold * ring * 0.8 * smoothstep(620.0, 60.0, uR) * step(1.0, uR);
      c += uGold * uRoot * (0.55 * exp(-d / 16.0) + 0.5 * exp(-pow((d - 26.0) / 1.2, 2.0)));
      gl_FragColor = vec4(mix(uHaze, c, exp(-uFog * uFog * vZ * vZ) * smoothstep(1300.0, 500.0, d)), 1.0);
    }` }));
}

function sky(uniforms) {
  const m = new Mesh(new SphereGeometry(1900, 24, 16), new ShaderMaterial({ uniforms, side: BackSide, depthWrite: false, vertexShader: `
    varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `
    uniform vec3 uBg, uHaze; varying vec3 vP;
    void main(){ float y = max(normalize(vP).y, 0.0); gl_FragColor = vec4(mix(uBg, uHaze, exp(-y * 9.0)), 1.0); }` }));
  m.renderOrder = -1;
  return m;
}

function trees(uniforms) {
  const inside = (x, y, o) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i].y > y) !== (o[j].y > y) && x < ((o[j].x - o[i].x) * (y - o[i].y)) / (o[j].y - o[i].y) + o[i].x) c = !c; return c; };
  const solid = [...campus.map((b) => pairs(b[2])), ...pitches.map(pairs)], at = [];
  const tryAt = (x, y) => { if (!solid.some((o) => inside(x, y, o))) at.push([x, y]); };
  campus.forEach(([, , o], b) => { const p = pairs(o), [cx, cy] = middle(p); p.forEach((q, i) => { const k = 9 + rnd(b * 40 + i) * 9, l = Math.hypot(q.x - cx, q.y - cy) || 1; tryAt(q.x + ((q.x - cx) / l) * k, q.y + ((q.y - cy) / l) * k); }); });
  parks.forEach((o, b) => { const p = pairs(o), [cx, cy] = middle(p); p.forEach((q, i) => tryAt(lerp(cx, q.x, 0.4 + 0.5 * rnd(b * 90 + i)), lerp(cy, q.y, 0.4 + 0.5 * rnd(b * 70 + i)))); });
  const m = new InstancedMesh(new IcosahedronGeometry(1, 1), new ShaderMaterial({ uniforms, vertexShader: `
    uniform float uR; varying vec3 vN; varying float vZ;
    void main(){ vN = normal; vec4 o = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = smoothstep(0.0, 70.0, uR - length(o.xz) - 30.0);
      vec4 mv = modelViewMatrix * vec4(o.xyz * vec3(1.0, k, 1.0) + mat3(instanceMatrix) * position * k, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`, fragmentShader: `
    uniform float uFog; uniform vec3 uHaze, uGreen; varying vec3 vN; varying float vZ;
    void main(){ gl_FragColor = vec4(mix(uHaze, uGreen * (0.08 + 0.2 * max(0.0, vN.y * 0.7 + 0.3)), exp(-uFog * uFog * vZ * vZ)), 1.0); }` }), at.length);
  const M = new Matrix4();
  at.forEach(([x, z], i) => { const s = 2.6 + rnd(i) * 2; M.makeScale(s, s, s); M.setPosition(x, s * 1.25, z); m.setMatrixAt(i, M); });
  m.frustumCulled = false;
  return m;
}

function signs(small) {
  const keep = small ? ["ACADEMIC BLOCK", "LIBRARY", "NEW BOYS HOSTEL"] : ["ACADEMIC BLOCK", "LIBRARY", "R&D BLOCK", "STUDENT CENTRE", "SPORTS BLOCK", "NEW BOYS HOSTEL"];
  return campus.filter((b) => keep.includes(b[1])).map(([f, text, o]) => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64;
    const c = cv.getContext("2d"); c.font = "600 34px 'Roboto Mono', ui-monospace, monospace"; c.fillStyle = "#C9DBFB"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 256, 34);
    const [x, z] = middle(pairs(o)), s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(cv), transparent: true, depthTest: false, opacity: 0 }));
    s.position.set(x, f * FLOOR + 15, z); s.userData.d = Math.hypot(x, z);
    return s;
  });
}

/* ---------- the scene ----------
   cover (0..1): how much a project card hides the campus; building names fade so they never sit behind text */
export function createCampus(canvas) {
  const small = canvas.clientWidth < 700;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = LinearSRGBColorSpace; // colours below are already display values
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25));
  const col = (r, g, b) => ({ value: new Color().setRGB(r / 255, g / 255, b / 255, LinearSRGBColorSpace) });
  const u = {
    uT: { value: 0 }, uR: { value: 0 }, uRoot: { value: 0 }, uFog: { value: small ? 0.0007 : 0.0011 }, uBg: col(8, 10, 15), uHaze: col(23, 29, 48),
    uBlue: col(138, 180, 248), uViolet: col(197, 138, 249), uGold: col(253, 200, 90), uWarm: col(255, 186, 104), uGreen: col(129, 201, 149),
  };
  const scene = new Scene(); scene.background = u.uBg.value;
  const labels = signs(small);
  scene.add(sky(u), ground(u), buildingMesh(u), trees(u),
    stripMesh([...roads.map(([k, o]) => [pairs(o), k ? 3 : 1.7, k]), ...pitches.map((o) => [pairs(o), 0.9, 2, true])], u), ...labels);
  const camera = new PerspectiveCamera(36, 1, 5, 2400), look = new Vector3();
  const composer = new EffectComposer(renderer), bloom = new UnrealBloomPass(new Vector2(256, 256), 0.5, 0.5, 0.55);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom);

  let mx = 0, my = 0;
  return {
    resize(w, h) { renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 50 : 36; camera.updateProjectionMatrix(); },
    pointer(x, y) { mx += (x - mx) * 0.06; my += (y - my) * 0.06; },
    draw(t, p = 0, cover = 0) {
      const k = cl((t - PULSE) / 5.2);
      u.uT.value = t; u.uR.value = t < PULSE ? 0 : 900 * k * (0.55 + 0.45 * k);
      /* root: lights, dims for the hush, flares with the pulse, then breathes */
      u.uRoot.value = io((t - 0.2) / 0.6) * (1 - 0.75 * io((t - 0.9) / 0.35)) + 1.3 * io((t - PULSE) / 0.12) * Math.exp(-Math.max(0, t - PULSE) * 1.1) + 0.12 * io((t - 4) / 2) * (1 + 0.4 * Math.sin(t * 1.3));
      /* camera: close and low, pulls back with the pulse, then orbits; scrolling carries it round and up */
      const back = io((t - 0.9) / 5.2), P = io(p), tall = camera.aspect < 0.9, fit = tall ? 1 : Math.min(1.35, Math.max(1, 1.3 / camera.aspect)); // step back until the campus fits
      const a = lerp(2.2, tall ? 2.05 : 2.72, back) + Math.max(0, t - AWAKE + 2) * 0.012 * io((t - 5) / 3) + P * 1.3 + mx * 0.05;
      const r = lerp(150, tall ? 470 : 455 * fit, back) * (1 - 0.12 * P), y = lerp(46, tall ? 300 : 165 * fit, back) * (1 + 0.5 * P) - my * 12;
      look.set(lerp(0, 15, back), lerp(10, tall ? 0 : -14, back), lerp(0, tall ? 10 : -128, back));
      camera.position.set(look.x + Math.cos(a) * r, y, look.z + Math.sin(a) * r); camera.lookAt(look);
      labels.forEach((s) => { s.material.opacity = 0.85 * (1 - cover) * cl((u.uR.value - s.userData.d - 150) / 120); const k = s.position.distanceTo(camera.position) * (tall ? 0.25 : 0.17); s.scale.set(k, k / 8, 1); });
      composer.render();
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      bloom.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
