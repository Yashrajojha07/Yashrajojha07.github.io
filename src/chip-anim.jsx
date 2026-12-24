import { cl, pr, lerp, ease, settle, rnd, mix, css, label, glow, BLUE, GREEN } from "./sensor-anim.jsx";

/* ============================================================
   CHIP ANIMATIONS (IIIT Delhi card + its projects)
   Same rules as sensor-anim.jsx: draw(ctx, w, h, t), a pure function of
   time on a 9 s loop, finished pose at 7.3 s.
     drawDie       2x2 NoC: floorplan, placement, clock tree, routing, GDSII
     drawTiming    one register-to-register path inside a 2.55 ns period
     drawMesh      3x3 mesh, wormhole packets routed X first, then Y
     drawClassify  convolution over an image, ten class scores
   ============================================================ */

const GOLD = [253, 214, 99], VIOLET = [197, 138, 249], GREY = [44, 47, 52], WHITE = [240, 246, 255];
const FOOT = 24, PAD = 12;

/* ---------- 1. the die ----------
   0.4 floorplan   1.5 placement   3.6 quiet   3.9 clock tree   4.7 routing   6.3 clean (peak) */
let die = { key: "" };
function layout(w, h) {
  const key = `${w}x${h}`;
  if (die.key === key) return die;
  const x0 = PAD, y0 = PAD, dw = w - PAD * 2, dh = h - PAD - FOOT;
  const mw = Math.min(dw * 0.17, dh * 0.42), mh = dh * 0.22;
  const macros = [[0.25, 0.27], [0.75, 0.27], [0.25, 0.73], [0.75, 0.73]].map(([u, v]) => ({ x: x0 + u * dw, y: y0 + v * dh }));
  const cells = [], pitch = 7;
  let i = 0;
  for (let y = y0 + 5; y + pitch < y0 + dh - 3; y += pitch) {
    for (let x = x0 + 5; x < x0 + dw - 8;) {
      const cw = Math.min(4 + rnd(i) * 9, x0 + dw - 5 - x), cx = x + cw / 2, cy = y + pitch / 2;
      const inMacro = macros.some((m) => Math.abs(cx - m.x) < mw / 2 + cw / 2 + 3 && Math.abs(cy - m.y) < mh / 2 + 5);
      if (!inMacro && rnd(i + 5000) > 0.14) {
        const near = Math.min(...macros.map((m) => Math.hypot(cx - m.x, cy - m.y))) / dh;
        cells.push({ x, y, cw, at: 1.5 + cl(near, 0, 1.2) * 1.5 + rnd(i + 900) * 0.3, tone: rnd(i + 70), mid: Math.hypot(cx - x0 - dw / 2, cy - y0 - dh / 2) });
      }
      x += cw + 1.5; i++;
    }
  }
  const wires = Array.from({ length: Math.round(dw / 9) }, (_, k) => {
    const a = cells[Math.floor(rnd(k + 300) * cells.length)], b = cells[Math.floor(rnd(k + 600) * cells.length)];
    return { ax: a.x + a.cw / 2, ay: a.y + 3, bx: b.x + b.cw / 2, by: b.y + 3, at: 4.7 + rnd(k + 40) * 0.9, c: k % 3 ? BLUE : VIOLET };
  });
  die = { key, x0, y0, dw, dh, mw, mh, macros, cells, wires };
  return die;
}
/* draws the first k (0..1) of a polyline */
function trace(ctx, pts, k) {
  if (k <= 0) return;
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = len.reduce((a, b) => a + b, 0) * k;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < len.length && left > 0; i++) {
    const f = len[i] ? Math.min(1, left / len[i]) : 1;
    ctx.lineTo(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f));
    left -= len[i];
  }
  ctx.stroke();
}
export function drawDie(ctx, w, h, t) {
  const { x0, y0, dw, dh, mw, mh, macros, cells, wires } = layout(w, h);
  const fade = ease(pr(t, 8.3, 0.7)), live = 1 - fade, PEAK = 6.3;
  const mx = x0 + dw / 2, my = y0 + dh / 2, far = Math.hypot(dw, dh) / 2;
  const front = pr(t, PEAK, 1.1) * (far + 60); // light leaves the clock root once
  const wave = (d) => (t < PEAK ? 0 : Math.exp(-(((d - front) / 26) ** 2)));
  const lit = ease(pr(t, PEAK, 0.9));

  ctx.lineWidth = 1; ctx.strokeStyle = css(BLUE, 0.22 + 0.3 * lit * live);
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, dw - 1, dh - 1);

  /* standard cells drop into their rows, nearest the routers first */
  for (const c of cells) {
    const k = ease(pr(t, c.at, 0.4));
    if (k <= 0) continue;
    const dy = -16 * (1 - k) + settle(t - c.at - 0.4, 1.4, 14, 9);
    let col = mix([22, 30, 46], [74, 108, 168], c.tone * 0.8 + 0.1);
    col = mix(mix(col, BLUE, 0.22 * lit), WHITE, 0.75 * wave(c.mid));
    ctx.fillStyle = css(col, k * live);
    ctx.fillRect(c.x, c.y + dy, c.cw, 5.2);
  }

  /* routing: thin nets first, then the four mesh links */
  ctx.lineWidth = 1;
  for (const r of wires) {
    ctx.strokeStyle = css(r.c, (0.4 + 0.2 * lit) * live);
    trace(ctx, [[r.ax, r.ay], [r.bx, r.ay], [r.bx, r.by]], ease(pr(t, r.at, 0.5)));
  }
  [[0, 1], [2, 3], [0, 2], [1, 3]].forEach(([a, b], n) => {
    const A = macros[a], B = macros[b], k = ease(pr(t, 5 + n * 0.12, 0.6)), flat = n < 2;
    ctx.strokeStyle = css(VIOLET, 0.9 * live); ctx.lineWidth = 1.4;
    [-3, 0, 3].forEach((o) => trace(ctx, flat ? [[A.x + mw / 2, A.y + o], [B.x - mw / 2, B.y + o]] : [[A.x + o, A.y + mh / 2], [B.x + o, B.y - mh / 2]], k));
  });

  /* clock tree: an H from the centre, each level waits for the one before */
  ctx.strokeStyle = css(GOLD, 0.95 * live); ctx.lineWidth = 1.6;
  const k1 = ease(pr(t, 3.9, 0.3)), k2 = ease(pr(t, 4.18, 0.3)), k3 = ease(pr(t, 4.46, 0.25));
  macros.forEach((m) => {
    trace(ctx, [[mx, my], [m.x, my]], k1);
    const edge = m.y + (m.y < my ? mh / 2 : -mh / 2);
    trace(ctx, [[m.x, my], [m.x, edge]], k2);
    [-1, 1].forEach((s) => trace(ctx, [[m.x, edge], [m.x + s * mw * 0.75, edge], [m.x + s * mw * 0.75, m.y]], k3));
  });
  const root = pr(t, 3.75, 0.2) * live;
  glow(ctx, mx, my, 26, GOLD, 0.45 * root * (0.75 + 0.25 * Math.sin(t * 5)));
  ctx.fillStyle = css(GOLD, root); ctx.fillRect(mx - 3, my - 3, 6, 6);

  /* router macros */
  macros.forEach((m, n) => {
    const at = 0.4 + n * 0.17, k = ease(pr(t, at, 0.4));
    if (k <= 0) return;
    const s = 0.7 + 0.3 * k + settle(t - at - 0.4, 0.1, 11, 6), W = mw * s, H = mh * s;
    ctx.fillStyle = css(mix([26, 29, 36], [58, 52, 84], 0.5 + 0.5 * lit), k * live);
    ctx.fillRect(m.x - W / 2, m.y - H / 2, W, H);
    ctx.strokeStyle = css(mix(VIOLET, WHITE, 0.7 * wave(Math.hypot(m.x - mx, m.y - my))), 0.85 * k * live); ctx.lineWidth = 1.2;
    ctx.strokeRect(m.x - W / 2, m.y - H / 2, W, H);
    ctx.globalAlpha = k * live; label(ctx, `R${n >> 1}${n & 1}`, m.x, m.y + 0.5, "center", "#D9C2FA"); ctx.globalAlpha = 1;
  });

  const fy = h - FOOT / 2 + 1;
  const stage = t < 0.4 || t > 8.4 ? "2×2 NOC" : t < 1.5 ? "FLOORPLAN" : t < 3.9 ? "PLACEMENT" : t < 4.7 ? "CLOCK TREE" : t < PEAK ? "ROUTING" : "GDSII CLEAN";
  label(ctx, stage, x0, fy, "left", stage === "GDSII CLEAN" ? "#81C995" : undefined);
  label(ctx, "90 NM", x0 + dw, fy, "right");
}

/* ---------- 2. timing path ----------
   The axis is one real clock period. Data arrives 814 ps before the capture edge. */
export function drawTiming(ctx, w, h, t) {
  const T = 2.55, SLACK = 0.814, xl = PAD + 16, xr = w - PAD - 16, span = xr - xl;
  const arrive = 1 - SLACK / T, T0 = 1, DUR = 4.8, PEAK = T0 + DUR;
  const fade = ease(pr(t, 8.2, 0.8)), live = 1 - fade, now = pr(t, T0, DUR);
  const top = PAD + 6, mid = h * 0.54, X = (f) => xl + f * span;

  /* clock: launch edge at 0, capture edge at 2.55 ns */
  const lo = top + 16, wavePts = [[xl - 12, lo], [xl, lo], [xl, top], [X(0.5), top], [X(0.5), lo], [xr, lo], [xr, top], [xr + 12, top]];
  ctx.lineWidth = 1.4; ctx.strokeStyle = css(GOLD, 0.22); trace(ctx, wavePts, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, t < T0 - 0.2 ? 0 : t >= PEAK ? w : X(now), h); ctx.clip();
  ctx.strokeStyle = css(GOLD, 0.95 * live); trace(ctx, wavePts, 1); ctx.restore();

  /* slack window */
  const s = pr(now, arrive, 1 - arrive);
  if (s > 0) {
    ctx.fillStyle = css(GREEN, 0.2 * live); ctx.fillRect(X(arrive), mid - 15, (X(1) - X(arrive)) * s, 30);
  }

  /* logic between the registers: each gate wakes as the data reaches it */
  const n = w > 560 ? 9 : 6;
  ctx.strokeStyle = css(BLUE, 0.18); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(xl, mid); ctx.lineTo(xr, mid); ctx.stroke();
  ctx.strokeStyle = css(BLUE, 0.9 * live);
  if (now > 0) { ctx.beginPath(); ctx.moveTo(xl, mid); ctx.lineTo(X(Math.min(now, arrive)), mid); ctx.stroke(); }
  for (let i = 0; i < n; i++) {
    const f = ((i + 0.85) / (n + 0.5)) * arrive, at = T0 + f * DUR, on = ease(pr(t, at, 0.18)) * live;
    const z = 9 * (1 + settle(t - at, 0.3, 12, 6)), x = X(f);
    ctx.fillStyle = css(mix([28, 32, 40], [66, 98, 156], on)); ctx.strokeStyle = css(mix([70, 78, 92], BLUE, on)); ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (i % 3 === 1) { ctx.moveTo(x - z, mid - z); ctx.lineTo(x + z, mid); ctx.lineTo(x - z, mid + z); }
    else { ctx.moveTo(x - z, mid - z); ctx.lineTo(x, mid - z); ctx.arc(x, mid, z, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x - z, mid + z); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  /* launch and capture registers */
  [[xl, T0], [xr, PEAK]].forEach(([x, at]) => {
    const on = ease(pr(t, at, 0.15)) * live, z = 1 + settle(t - at, 0.22, 11, 5);
    glow(ctx, x, mid, 34, x === xr ? GREEN : GOLD, 0.5 * on * Math.exp(-1.4 * Math.max(0, t - at)) + 0.1 * on);
    ctx.fillStyle = css(mix([28, 32, 40], x === xr ? [44, 84, 58] : [84, 74, 40], on));
    ctx.strokeStyle = css(mix([92, 98, 108], x === xr ? GREEN : GOLD, on)); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.rect(x - 10 * z, mid - 17 * z, 20 * z, 34 * z); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5, mid + 17 * z); ctx.lineTo(x, mid + 17 * z - 6); ctx.lineTo(x + 5, mid + 17 * z); ctx.stroke();
  });

  /* the data itself, then the lone time cursor crossing the slack */
  if (now > 0 && now < 1) {
    const d = X(Math.min(now, arrive));
    glow(ctx, d, mid, 16, WHITE, 0.7); ctx.fillStyle = css(WHITE); ctx.fillRect(d - 2, mid - 2, 4, 4);
    ctx.strokeStyle = css(GOLD, 0.5); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X(now), top); ctx.lineTo(X(now), mid + 24); ctx.stroke();
  }
  ctx.globalAlpha = ease(pr(t, PEAK - 0.5, 0.4)) * live;
  label(ctx, "+814 PS SLACK", X(arrive + (1 - arrive) / 2) - 4, mid + 27, "center", "#81C995"); ctx.globalAlpha = 1;

  const fy = h - 11;
  label(ctx, "0 NS", xl - 10, fy, "left");
  label(ctx, t < T0 ? "LAUNCH" : now < arrive ? "DATA PATH" : now < 1 ? "DATA READY" : "TIMING MET", w / 2, fy, "center", now >= 1 && t < 8.4 ? "#81C995" : undefined);
  label(ctx, "2.55 NS", xr + 10, fy, "right");
}

/* ---------- 3. 3x3 mesh ---------- */
const PACKETS = [ // from [col,row], to [col,row], start
  [[0, 0], [2, 2], 0.7], [[2, 0], [0, 1], 1.4], [[0, 2], [2, 1], 2.3], [[1, 0], [1, 2], 3.1], [[2, 2], [0, 0], 3.7],
];
const FLITS = [[GOLD, "HF"], [BLUE, "BF"], [BLUE, "BF"], [VIOLET, "TF"]];
const HOP = 0.5, LAG = 0.13;
const route = ([sx, sy], [dx, dy]) => { // X first, then Y
  const p = [[sx, sy]]; let x = sx, y = sy;
  while (x !== dx) { x += Math.sign(dx - x); p.push([x, y]); }
  while (y !== dy) { y += Math.sign(dy - y); p.push([x, y]); }
  return p;
};
export function drawMesh(ctx, w, h, t) {
  const gx = Math.min((w - PAD * 2 - 40) / 2, 300), gy = (h - PAD - FOOT - 26) / 2, PEAK = 6.6;
  const X = (c) => w / 2 + (c - 1) * gx, Y = (r) => PAD + 13 + r * gy;
  const fade = ease(pr(t, 8.2, 0.8)), done = ease(pr(t, PEAK, 0.3)) * (1 - fade);

  ctx.lineWidth = 1.2; ctx.strokeStyle = css(mix([70, 82, 104], GREEN, 0.6 * done), 0.55);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { ctx.moveTo(X(0), Y(i)); ctx.lineTo(X(2), Y(i)); ctx.moveTo(X(i), Y(0)); ctx.lineTo(X(i), Y(2)); }
  ctx.stroke();

  /* a flit waits in the router (arbitration), then crosses the link */
  const heat = Array(9).fill(0), flits = [];
  PACKETS.forEach(([a, b, start]) => {
    const p = route(a, b), last = p.length - 1;
    p.forEach(([c, r], i) => { const q = t - start - i * HOP; if (q > -0.08) heat[r * 3 + c] = Math.max(heat[r * 3 + c], ease(pr(q, -0.08, 0.12)) * Math.exp(-2 * Math.max(0, q - 0.35))); });
    FLITS.forEach(([col], f) => {
      const q = (t - start - f * LAG) / HOP;
      if (q < 0 || q > last) return;
      const i = Math.min(last - 1, Math.floor(q)), k = ease(pr(q - i, 0.22, 0.78));
      flits.push([lerp(X(p[i][0]), X(p[i + 1][0]), k), lerp(Y(p[i][1]), Y(p[i + 1][1]), k), col, f === 0]);
    });
  });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const k = heat[r * 3 + c] * (1 - fade), z = 11 * (1 + 0.14 * k + settle(t - PEAK - Math.hypot(c - 1, r - 1) * 0.09, 0.16, 9, 4));
    glow(ctx, X(c), Y(r), 28, done > 0.01 ? GREEN : BLUE, 0.35 * Math.max(k, done * 0.5));
    ctx.fillStyle = css(mix(mix([25, 28, 34], [56, 80, 128], k), [40, 78, 54], done));
    ctx.strokeStyle = css(mix(mix([90, 98, 112], BLUE, k), GREEN, done)); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.rect(X(c) - z, Y(r) - z, z * 2, z * 2); ctx.fill(); ctx.stroke();
  }
  for (const [x, y, c, head] of flits) {
    const s = head ? 7 : 5.5;
    glow(ctx, x, y, 11, c, 0.4); ctx.fillStyle = css(c); ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }

  const fy = h - FOOT / 2 + 1;
  label(ctx, w < 420 ? "XY ROUTING" : "3×3 MESH · XY ROUTING", PAD, fy, "left");
  if (done > 0.5) label(ctx, "ALL DELIVERED", w - PAD, fy, "right", "#81C995");
  else [["TF", "#C58AF9"], ["BF", "#8AB4F8"], ["HF", "#FDD663"]].forEach(([s, c], i) => label(ctx, s, w - PAD - i * 20, fy, "right", c));
}

/* ---------- 4. classifier ---------- */
const patch = (u, v) => { // an abstract spot, not a medical image
  const d = Math.hypot((u - 0.54) * 1.05, v - 0.48) + 0.025 * Math.sin(Math.atan2(v - 0.48, u - 0.54) * 3 + 1);
  return cl(1 - pr(d, 0.16, 0.16)) * 0.9 + 0.08 * Math.sin(u * 23 + v * 17);
};
/* the leader stays near the real best accuracy (68%), not a perfect score */
const SCORE = [0.14, 0.24, 0.1, 0.31, 0.18, 0.68, 0.13, 0.27, 0.08, 0.16];
export function drawClassify(ctx, w, h, t) {
  const th = Math.min(h - PAD - FOOT, w * 0.3), y0 = PAD + (h - PAD - FOOT - th) / 2, N = 16, cell = th / N;
  const fade = ease(pr(t, 8.2, 0.8)), live = 1 - fade, S0 = 0.8, SD = 2.6, PEAK = 6.2;

  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const col = mix([198, 146, 122], [96, 50, 50], cl(patch((c + 0.5) / N, (r + 0.5) / N)));
    ctx.fillStyle = css(mix([0, 0, 0], col, 0.8)); ctx.fillRect(PAD + c * cell + 0.4, y0 + r * cell + 0.4, cell - 0.8, cell - 0.8);
  }
  /* the kernel steps across in 4 passes */
  const scan = pr(t, S0, SD), on = pr(t, S0 - 0.3, 0.25) * (1 - pr(t, S0 + SD, 0.25));
  const pass = Math.min(3, Math.floor(scan * 4)), kx = PAD + ease(cl(scan * 4 - pass)) * (th - cell * 4), ky = y0 + pass * cell * 4;
  if (on > 0) {
    ctx.fillStyle = css(WHITE, 0.16 * on); ctx.fillRect(kx, ky, cell * 4, cell * 4);
    ctx.strokeStyle = css(WHITE, 0.95 * on); ctx.lineWidth = 1.5; ctx.strokeRect(kx, ky, cell * 4, cell * 4);
  }

  /* feature maps: 8x8, 4x4, 2x2, each filled a little after the one before */
  const barX = w - PAD - w * 0.26, from = PAD + th, room = barX - from;
  const fit = Math.min(1, room / (th * 1.9)); // shrink the maps when space is tight
  [[8, 0.24], [4, 0.53], [2, 0.77]].forEach(([n, f], L) => {
    const z = th * fit * [0.62, 0.42, 0.26][L], cx = from + room * f, x = cx - z / 2, y = y0 + th / 2 - z / 2, q = z / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const at = S0 + 0.35 + L * 0.75 + ((r + c / n) / n) * SD, k = ease(pr(t, at, 0.25)) * live;
      const v = cl(0.25 + 0.75 * patch((c + 0.5) / n, (r + 0.5) / n) + 0.25 * rnd(L * 100 + r * n + c), 0, 1);
      ctx.fillStyle = css(mix(GREY, mix([42, 58, 92], BLUE, v), k)); ctx.fillRect(x + c * q + 0.6, y + r * q + 0.6, q - 1.2, q - 1.2);
    }
    const nx = L < 2 ? from + room * [0.53, 0.77][L] - (th * fit * [0.42, 0.26][L]) / 2 : barX - 6;
    ctx.strokeStyle = css(BLUE, 0.2); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + z + 4, y0 + th / 2); ctx.lineTo(nx - 4, y0 + th / 2); ctx.stroke();
  });

  /* ten scores rise together, one pulls ahead */
  const bh = th / 10, W = w - PAD - barX;
  SCORE.forEach((v, i) => {
    const at = 4.5 + rnd(i + 3) * 0.25, k = ease(pr(t, at, 0.9)), win = i === 5, p = ease(pr(t, PEAK, 0.35));
    let len = lerp(0.22 + 0.1 * Math.sin(t * 7 + i * 2.1), v, ease(pr(t, 5.1, 0.7))) * k;
    if (win) len += settle(t - PEAK, 0.08, 10, 4);
    ctx.fillStyle = css(GREY, 0.6); ctx.fillRect(barX, y0 + i * bh + 1.5, W, bh - 3);
    if (win) glow(ctx, barX + W * len * 0.8, y0 + (i + 0.5) * bh, 44, GREEN, 0.4 * p * live);
    ctx.fillStyle = css(win ? mix(BLUE, GREEN, p) : mix(BLUE, [72, 88, 118], p), live); ctx.fillRect(barX, y0 + i * bh + 1.5, Math.max(0, W * cl(len) * live), bh - 3);
  });

  const fy = h - FOOT / 2 + 1;
  label(ctx, w < 420 ? "IMAGE" : "224×224 IMAGE", PAD, fy, "left");
  label(ctx, w < 420 ? "CNN" : "FEATURE MAPS", from + room * 0.5, fy, "center", "#8AB4F8");
  label(ctx, "10 CLASSES", w - PAD, fy, "right");
}
