import React, { useEffect, useRef } from "react";

/* ============================================================
   IMAGE-SENSOR ANIMATIONS (OrVis Semi card + its projects)
   Every scene is a pure function of time, draw(ctx, w, h, t), in CSS
   pixels, so any frame can be reproduced exactly.
     drawSensor  photons charge a GRBG array, readout turns it into a picture
     drawCamera  Bayer pixels stream across one CDC and rebuild as video
     drawBlock   512 cells = 512 bytes: write, pause, read back, all match
   ============================================================ */

const LOOP = 9;    // seconds, shared by all scenes
const STILL = 7.3; // the finished pose, shown when reduced motion is on

export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const pr = (t, start, dur) => cl((t - start) / dur);
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => k * k * (3 - 2 * k);
export const settle = (t, amp, freq, damp) => (t < 0 ? 0 : amp * Math.exp(-damp * t) * Math.sin(freq * t));
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

const FILTER = { R: [255, 98, 84], G: [98, 214, 130], B: [98, 152, 255] };
const CH = { R: 0, G: 1, B: 2 };
const bayer = (c, r) => (r % 2 ? (c % 2 ? "G" : "B") : (c % 2 ? "R" : "G")); // GRBG
export const BLUE = [138, 180, 248], GREEN = [129, 201, 149];
const WARM = [255, 236, 196];
const MONO = "'Google Sans Code','Roboto Mono',monospace";

/* the scene the sensor is looking at: a low sun over hills */
const SUN = { u: 0.64, v: 0.46, r: 0.13 };
function scene(u, v, aspect) {
  const near = 0.8 + 0.05 * Math.sin(u * 4 + 2.4) + 0.015 * Math.sin(u * 17);
  const far = 0.64 + 0.06 * Math.sin(u * 5 + 0.6) + 0.02 * Math.sin(u * 13);
  if (v > near) return [20, 24, 48];
  if (v > far) return mix([92, 58, 112], [52, 42, 88], (v - far) / 0.2);
  const d = Math.hypot((u - SUN.u) * aspect, v - SUN.v);
  if (d < SUN.r) return [255, 238, 190];
  const k = cl(v / 0.66);
  const sky = k < 0.55 ? mix([30, 42, 104], [142, 74, 136], k / 0.55) : mix([142, 74, 136], [250, 146, 88], (k - 0.55) / 0.45);
  const g = Math.exp(-(d - SUN.r) * 6);
  return [cl(sky[0] + 130 * g, 0, 255), cl(sky[1] + 92 * g, 0, 255), cl(sky[2] + 28 * g, 0, 255)];
}

/* full-resolution version of the scene, rendered once per aspect ratio */
const pictures = new Map();
function picture(aspect) {
  const key = aspect.toFixed(2);
  if (!pictures.has(key)) {
    const W = 320, H = Math.round(W / aspect);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const cx = cv.getContext("2d"), im = cx.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = scene((x + 0.5) / W, (y + 0.5) / H, aspect);
      im.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
    }
    cx.putImageData(im, 0, 0);
    pictures.set(key, cv);
  }
  return pictures.get(key);
}

export function label(ctx, text, x, y, align, color = "#9AA0A6") {
  ctx.font = `500 9.5px ${MONO}`; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
export function glow(ctx, x, y, r, c, a) {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(c, a)); g.addColorStop(1, css(c, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/* the finished picture resolving over the pixels, with one soft bloom at the sun */
function develop(ctx, x, y, w, h, t, start, fade) {
  const a = ease(pr(t, start, 0.7)) * (1 - fade);
  if (a <= 0) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha = a; ctx.drawImage(picture(w / h), x, y, w, h); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "lighter";
  const swell = 0.26 + settle(t - start - 0.25, 0.3, 3.2, 1.8) + 0.03 * Math.sin(t * 2.1);
  glow(ctx, x + SUN.u * w, y + SUN.v * h, h * 0.62, [255, 176, 96], cl(swell, 0, 0.55) * a);
  ctx.restore();
}

/* ---------- 1. the sensor ----------
   0.0 dark   0.8 exposure   3.4 quiet   3.9 readout   6.1 picture (peak)   8.3 reset */
export function drawSensor(ctx, w, h, t) {
  const pad = 12, foot = 24, aw = w - pad * 2;
  const cols = even(aw / 11), cell = aw / cols, rows = Math.max(2, Math.floor((h - pad - foot) / cell / 2) * 2);
  const ah = rows * cell, x0 = pad, y0 = pad, aspect = aw / ah;
  const fade = ease(pr(t, 8.3, 0.7));
  const READ = 3.9, SWEEP = 1.8;
  const reach = (u, v) => 0.8 + Math.hypot((u - SUN.u) * aspect, v - SUN.v) * 0.75; // light spreads from the sun

  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, u = (c + 0.5) / cols, v = (r + 0.5) / rows;
    const f = bayer(c, r), rgb = scene(u, v, aspect), at = reach(u, v) + rnd(i) * 0.25;
    const q = ease(pr(t, at, 1.1)) + settle(t - at - 1.1, 0.07, 9, 4);
    const idle = 0.1 + 0.025 * Math.sin((t / LOOP) * Math.PI * 4 + rnd(i) * 6.28);
    const s = ease(pr(t, READ + (r / rows) * SWEEP + u * 0.14, 0.32));
    const dark = mix([0, 0, 0], FILTER[f], idle);
    let col = mix([0, 0, 0], FILTER[f], idle + 0.85 * (rgb[CH[f]] / 255) * q);
    col = mix(col, rgb, s);
    const hot = 4 * s * (1 - s) * 46;
    col = mix([cl(col[0] + hot, 0, 255), cl(col[1] + hot, 0, 255), cl(col[2] + hot, 0, 255)], dark, fade);
    const sz = cell * lerp(0.78, 1.03, s * (1 - fade)), o = (cell - sz) / 2;
    ctx.fillStyle = css(col);
    ctx.fillRect(x0 + c * cell + o, y0 + r * cell + o, sz, sz);
  }

  develop(ctx, x0, y0, aw, ah, t, 6.1, fade);

  /* photons: fall fast, land, leave a small ring */
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, y0 + ah + 2); ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const c = Math.floor(rnd(i + 1) * cols), r = Math.floor(rnd(i + 90) * rows);
    const tx = x0 + (c + 0.5) * cell, ty = y0 + (r + 0.5) * cell;
    const hit = reach((c + 0.5) / cols, (r + 0.5) / rows) + 0.1 + rnd(i + 200) * 0.7;
    const at = (k) => { const m = 1 - k * k; return [tx + m * h * 0.45, ty - m * h * 1.1]; };
    const k = pr(t, hit - 0.5, 0.5);
    if (k > 0 && k < 1) {
      const [ax, ay] = at(k), [bx, by] = at(Math.max(0, k - 0.1));
      ctx.strokeStyle = css(WARM, 0.75 * k); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ax, ay); ctx.stroke();
    }
    const p = pr(t, hit, 0.45);
    if (p > 0 && p < 1) {
      ctx.strokeStyle = css(WARM, 0.6 * (1 - p)); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(tx, ty, 1 + 8 * (1 - (1 - p) * (1 - p)), 0, 7); ctx.stroke();
    }
  }
  ctx.restore();

  /* readout line: lifts a touch, then sweeps */
  const on = pr(t, READ - 0.45, 0.25) * (1 - pr(t, READ + SWEEP + 0.1, 0.3));
  if (on > 0) {
    const ly = y0 + 5 * (1 - ease(pr(t, READ - 0.4, 0.35))) + pr(t, READ, SWEEP + 0.1) * ah;
    const g = ctx.createLinearGradient(0, ly - 12, 0, ly + 1);
    g.addColorStop(0, css(BLUE, 0)); g.addColorStop(1, css(BLUE, 0.35 * on));
    ctx.fillStyle = g; ctx.fillRect(x0, ly - 12, aw, 13);
    ctx.fillStyle = css([214, 228, 255], on); ctx.fillRect(x0 - 3, ly, aw + 6, 1.5);
  }

  /* footer: stage name, and the 12-bit word of the pixel being read */
  const fy = h - foot / 2 + 1;
  label(ctx, t < 0.8 || t > 8.4 ? "GRBG ARRAY" : t < READ - 0.4 ? "EXPOSURE" : t < 6.1 ? "READOUT + DEMOSAIC" : "IMAGE", x0, fy, "left");
  const row = Math.floor(pr(t, READ, SWEEP) * (rows - 1)), live = t >= READ && t < READ + SWEEP;
  const px = scene(0.5, (row + 0.5) / rows, aspect), code = Math.round((px[CH[bayer(cols / 2, row)]] / 255) * 4095);
  for (let b = 0; b < 12; b++) {
    const bit = live && (code >> (11 - b)) & 1;
    ctx.fillStyle = bit ? css(BLUE, 0.95) : css(BLUE, 0.16);
    ctx.fillRect(x0 + aw - (12 - b) * 7 + 2, fy - 2.5, 5, 5);
  }
}

/* ---------- 2. imaging pipeline ----------
   Same order as the RTL: Bayer pixels -> demosaic + YUV422 (one word per two
   pixels) -> the single CDC -> serializer (two bytes per word) -> video */
export function drawCamera(ctx, w, h, t) {
  const pad = 12, foot = 22, th = Math.min(h - pad - foot, (w * 0.32) / 1.333), tw = th * 1.333;
  const C = 16, R = 12, N = C * R, cell = tw / C, y0 = pad + (h - pad - foot - th) / 2;
  const xl = pad, xr = w - pad - tw, bus = y0 + th / 2;
  const gap = xr - xl - tw, dem = xl + tw + gap * 0.36, cdc = xl + tw + gap * 0.7;
  const START = 0.8, SPAN = 4.2, TRIP = 1.1, PEAK = 6.4, fade = ease(pr(t, 8.2, 0.8));
  const when = (i) => START + (i / N) * SPAN;

  /* the wire */
  ctx.strokeStyle = css(BLUE, 0.16); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(xl + tw + 4, bus); ctx.lineTo(xr - 4, bus); ctx.stroke();
  const busy = pr(t, START + 0.4, 0.4) * (1 - pr(t, START + SPAN + 0.6, 0.4));
  ctx.setLineDash([3, 4]); ctx.strokeStyle = css([253, 214, 99], 0.4 + 0.45 * busy);
  ctx.beginPath(); ctx.moveTo(cdc, y0 + 2); ctx.lineTo(cdc, y0 + th - 2); ctx.stroke(); ctx.setLineDash([]);
  glow(ctx, cdc, bus, 20, [253, 214, 99], 0.22 * busy);

  glow(ctx, dem, bus, 26, BLUE, 0.16 * busy);

  for (let i = 0; i < N; i++) {
    const c = i % C, r = Math.floor(i / C), rgb = scene((c + 0.5) / C, (r + 0.5) / R, 1.333), f = bayer(c, r), at = when(i);
    const raw = mix([0, 0, 0], FILTER[f], 0.12 + 0.82 * (rgb[CH[f]] / 255));
    const gone = ease(pr(t, at, 0.25)) * (1 - fade);
    ctx.fillStyle = css(mix(raw, [30, 32, 36], gone * 0.86));
    ctx.fillRect(xl + c * cell + 0.5, y0 + r * cell + 0.5, cell - 1, cell - 1);

    const land = pr(t, at + TRIP, 0.3), up = ease(land) * (1 - fade);
    const sz = cell * cl(0.7 + 0.33 * up + settle(t - at - TRIP, 0.22, 11, 6), 0.7, 1.3);
    ctx.fillStyle = css(mix([26, 28, 32], rgb, up));
    ctx.fillRect(xr + (c + 0.5) * cell - sz / 2, y0 + (r + 0.5) * cell - sz / 2, sz, sz);
  }
  develop(ctx, xr, y0, tw, th, t, PEAK, fade);

  for (let i = 0; i < N; i++) {
    const k = (t - when(i)) / TRIP;
    if (k <= 0 || k >= 1) continue;
    const c = i % C, r = Math.floor(i / C), rgb = scene((c + 0.5) / C, (r + 0.5) / R, 1.333), sy = y0 + (r + 0.5) * cell;
    const x = lerp(xl + (c + 0.5) * cell, xr + (c + 0.5) * cell, ease(k));
    const y = lerp(sy, bus, ease(pr(k, 0.02, 0.3)) * (1 - ease(pr(k, 0.7, 0.28))));
    const word = x > dem, bytes = x > cdc;
    if (word && !bytes && i % 2) continue;
    const s = word && !bytes ? 6 : 3;
    ctx.fillStyle = css(word ? mix(rgb, [255, 255, 255], 0.2) : FILTER[bayer(c, r)], 0.95);
    ctx.fillRect(x - s / 2, y - 1.5, s, 3);
  }
  /* demosaic block sits on top, so pixels go in raw and come out as colour */
  ctx.fillStyle = "#15171B"; ctx.strokeStyle = css(BLUE, 0.35 + 0.45 * busy); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.rect(dem - 9, bus - 13, 18, 26); ctx.fill(); ctx.stroke();
  [["G", -1, -1], ["R", 1, -1], ["B", -1, 1], ["G", 1, 1]].forEach(([k, dx, dy]) => {
    ctx.fillStyle = css(FILTER[k], 0.3 + 0.6 * busy); ctx.fillRect(dem + dx * 3 - 2, bus + dy * 3 - 2, 4, 4);
  });

  const fy = h - foot / 2 + 1;
  label(ctx, w < 420 ? "BAYER" : "12-BIT BAYER", xl, fy, "left");
  if (w >= 420) label(ctx, "DEMOSAIC", dem, fy, "center", "#8AB4F8");
  label(ctx, "CDC", cdc, fy, "center", "#FDD663");
  label(ctx, w < 420 ? "VIDEO" : "UVC VIDEO", xr + tw, fy, "right");
}

/* ---------- 3. SD block ---------- */
export function drawBlock(ctx, w, h, t) {
  const pad = 12, foot = 22, C = w > 560 ? 64 : 32, R = 512 / C;
  const cell = Math.min((w - pad * 2) / C, (h - pad - foot) / R), bw = C * cell, bh = R * cell;
  const x0 = (w - bw) / 2, y0 = pad + (h - pad - foot - bh) / 2;
  const W0 = 0.7, WD = 2.7, R0 = 4.2, RD = 2, PEAK = 6.5, fade = ease(pr(t, 8.2, 0.8));
  const swell = t < PEAK ? 0 : 0.5 * Math.exp(-2.2 * (t - PEAK)) * ease(pr(t, PEAK, 0.18));

  for (let i = 0; i < 512; i++) {
    const c = i % C, r = Math.floor(i / C), byte = 0.35 + 0.65 * rnd(i + 7);
    const a = W0 + (i / 512) * WD, b = R0 + (i / 512) * RD;
    const wr = ease(pr(t, a, 0.22)), rd = ease(pr(t, b, 0.22));
    let col = mix([32, 34, 38], mix([24, 34, 54], BLUE, byte), wr);
    col = mix(col, mix([22, 46, 32], GREEN, byte), rd);
    const hot = cl(4 * wr * (1 - wr) + 4 * rd * (1 - rd)) * 0.7 + swell;
    col = mix(mix(col, [240, 248, 255], cl(hot)), [32, 34, 38], fade);
    const sz = cell * cl(0.74 + settle(t - a, 0.22, 11, 6) + settle(t - b, 0.16, 11, 6), 0.5, 1);
    ctx.fillStyle = css(col);
    ctx.fillRect(x0 + (c + 0.5) * cell - sz / 2, y0 + (r + 0.5) * cell - sz / 2, sz, sz);
  }

  const fy = h - foot / 2 + 1, n = Math.floor(pr(t, R0, RD) * 512), calm = t < W0 || t > 8.4;
  label(ctx, "512-BYTE BLOCK", x0, fy, "left");
  label(ctx, calm ? "IDLE" : t < R0 - 0.3 ? "WRITE" : t < PEAK ? `READBACK ${n}/512` : "512/512 MATCH", x0 + bw, fy, "right",
    calm ? "#9AA0A6" : t < R0 - 0.3 ? "#8AB4F8" : "#81C995");
}

/* Runs a scene while it is on screen and the tab is visible.
   Decorative only: the same facts are in the card text. */
export function SceneCanvas({ draw, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, t = still ? STILL : 0, inView = false, w = 0, h = 0, dpr = 1;
    const paint = () => {
      if (!w || !h) return;
      /* clear in device pixels: w * dpr is rounded, so a CSS-pixel clear can miss an edge */
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, w, h, t);
    };
    const tick = (now) => {
      t = (t + Math.min(0.05, (now - last) / 1000)) % LOOP; last = now;
      paint(); raf = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(raf);
      if (!still && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      paint();
    };
    size();
    /* also fires when a closed <details> opens and the canvas first gets a size */
    const ro = new ResizeObserver(size); ro.observe(cv);
    const io = new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; update(); });
    io.observe(cv);
    document.addEventListener("visibilitychange", update);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, [draw]);
  return <canvas ref={ref} className={`scene ${className}`} aria-hidden="true" />;
}
