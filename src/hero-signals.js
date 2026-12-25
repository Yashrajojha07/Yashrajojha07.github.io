/* ============================================================
   HERO SIGNALS - the background of the 3D hero
   The idea of the original hero (hero-classic.jsx): points scattered over the page,
   right-angle traces between them, lights moving here and there. They have nothing to
   do with the chip: no trace comes near it. What is new: the points are spread evenly, on
   a near and a far layer; a light gathers at a point, dashes along a trace, eases into the next point, wakes it up and picks another way on. The page goes
   quiet with the chip just before its first clock edge.
   Everything is a function of t (and the pointer), so any frame can be redrawn exactly.
   ============================================================ */
const cl = (x) => Math.min(1, Math.max(0, x));
const io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const rnd = (i) => { const s = Math.sin(i * 91.3 + 4.1) * 43758.5453; return s - Math.floor(s); };
const LAYERS = [ // cell size, copper, light, line width, point size, shift with the pointer, points per light
  { cell: 165, copper: 0.15, glow: 0.6, line: 0.9, dot: 1.4, shift: 5, per: 5 },
  { cell: 195, copper: 0.29, glow: 1, line: 1.2, dot: 2.1, shift: 14, per: 1.5 },
];
const HOPS = 24, TAIL = 0.62;

/* one layer: points on a jittered grid, each joined to one or two neighbours by an L */
function network(L, w, h, seed, near) {
  const nx = Math.max(2, Math.round(w / L.cell)), ny = Math.max(2, Math.round(h / L.cell)), cx = w / nx, cy = h / ny, nodes = [], edges = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = seed + j * 57 + i;
    nodes.push({ x: (i + 0.5 + (rnd(k) - 0.5) * 0.78) * cx, y: (j + 0.5 + (rnd(k + 0.4) - 0.5) * 0.78) * cy, k, out: [] });
    nodes[nodes.length - 1].off = near(nodes[nodes.length - 1].x, nodes[nodes.length - 1].y);
  }
  const join = (a, b) => {
    const across = rnd(a.k * 3.1 + b.k) > 0.5, c = across ? [b.x, a.y] : [a.x, b.y], l1 = Math.abs(c[0] - a.x) + Math.abs(c[1] - a.y), len = l1 + Math.abs(b.x - c[0]) + Math.abs(b.y - c[1]);
    const e = { a, b, c, l1, len }; for (let s = 0; s <= len; s += 12) if (near(...point(e, s))) return; // would touch the chip
    edges.push(e); a.out.push([e, 1]); b.out.push([e, -1]);
  };
  nodes.forEach((a, n) => {
    const i = n % nx, j = (n / nx) | 0, r = rnd(a.k + 0.7);
    if (i < nx - 1 && r < 0.62) join(a, nodes[n + 1]);
    if (j < ny - 1 && r > 0.42) join(a, nodes[n + nx + (r > 0.8 && i < nx - 1 ? 1 : 0)]);
  });
  /* each light has its own long walk, worked out once; it fades out at the end and starts again */
  const lights = nodes.filter((n) => n.out.length).filter((n, i, all) => i % L.per < 1 && all.length).map((start, i) => {
    const hops = []; let at = start, from = null, t = 0;
    for (let n = 0; n < HOPS; n++) {
      const ways = at.out.filter(([e]) => e !== from), pick = ways.length ? ways[Math.floor(rnd(seed + i * 13.7 + n * 5.3) * ways.length)] : at.out[0];
      const [e, dir] = pick, rest = 0.16 + 0.5 * rnd(seed + i * 7.9 + n), go = 0.42 + e.len / 260;
      hops.push({ e, dir, t, rest, go, to: dir > 0 ? e.b : e.a }); t += rest + go; at = dir > 0 ? e.b : e.a; from = e;
    }
    return { hops, total: t, offset: rnd(seed + i * 2.3) * t, violet: rnd(seed + i + 0.2) < 0.28 };
  });
  return { ...L, nodes: nodes.filter((n) => !n.off), edges, lights };
}
const point = (e, s) => (s <= e.l1 ? [e.a.x + (e.c[0] - e.a.x) * (s / (e.l1 || 1)), e.a.y + (e.c[1] - e.a.y) * (s / (e.l1 || 1))] : [e.c[0] + (e.b.x - e.c[0]) * ((s - e.l1) / (e.len - e.l1 || 1)), e.c[1] + (e.b.y - e.c[1]) * ((s - e.l1) / (e.len - e.l1 || 1))]);
const hopAt = (l, t) => { let i = l.hops.length - 1; while (i > 0 && l.hops[i].t > t) i--; return l.hops[i]; };
const place = (l, t) => { // where a light is: waits, dashes, eases in
  const h = hopAt(l, Math.max(0, t)), k = cl((t - h.t - h.rest) / h.go), q = 1 - (1 - k) ** 2.6, s = io(k) * 0.45 + q * io(k * 4) * 0.55;
  return point(h.e, (h.dir > 0 ? s : 1 - s) * h.e.len);
};

export function createSignals(canvas, chip) {
  const ctx = canvas.getContext("2d"), mask = document.createElement("canvas"), ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, ox = 0, oy = 0, light = false, nets = [], mx = 0, my = 0;
  const tint = (violet) => (light ? (violet ? "147,52,230" : "26,115,232") : violet ? "197,138,249" : "138,180,248");
  const halo = {}; // soft round glow, drawn once per colour
  const glow = (x, y, r, violet, alpha) => {
    const rgb = tint(violet);
    if (!halo[rgb]) { const c = halo[rgb] = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [0.18, 0.55], [0.45, 0.16], [1, 0]].forEach(([k, a]) => f.addColorStop(k, `rgba(${rgb},${a})`)); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }
    ctx.globalAlpha = cl(alpha); ctx.drawImage(halo[rgb], x - r, y - r, r * 2, r * 2);
  };
  return {
    theme(l) { light = l; },
    pointer(x, y) { mx += (x - mx) * 0.04; my += (y - my) * 0.04; },
    /* hero size, where the chip's canvas sits in it, and the boxes of text to stay faint behind */
    resize(W, H, x, y, boxes) {
      if (W !== w || H !== h || x !== ox || y !== oy) {
        w = W; h = H; ox = x; oy = y; const c = chip.zone(), near = (a, b) => ((a - x - c.x) / c.rx) ** 2 + ((b - y - c.y) / c.ry) ** 2 < 1;
        nets = LAYERS.map((L, i) => network(L, w, h, 11 + i * 1000, near));
        nets.forEach((n) => { // the traces never change, so they are one path; corners slightly rounded
          n.path = new Path2D(); n.edges.forEach(({ a, b, c, l1, len }) => { n.path.moveTo(a.x, a.y); n.path.arcTo(c[0], c[1], b.x, b.y, Math.min(9, l1 / 2, (len - l1) / 2)); n.path.lineTo(b.x, b.y); });
        });
      }
      canvas.width = mask.width = Math.round(w * ratio); canvas.height = mask.height = Math.round(h * ratio);
      const m = mask.getContext("2d"); m.scale(ratio, ratio);
      m.shadowColor = "rgba(0,0,0,.96)"; m.shadowBlur = 20 * ratio; m.shadowOffsetX = 9000 * ratio; // only the soft shadow lands on the mask
      boxes.forEach(([a, b, c, d]) => m.fillRect(a - 9000 - 15, b - 12, c + 30, d + 24));
      m.shadowColor = "transparent";
      const g = m.createLinearGradient(0, h, 0, h - 110); g.addColorStop(0, "#000"); g.addColorStop(1, "transparent"); m.fillStyle = g; m.fillRect(0, h - 110, w, 110);
    },
    /* t: its own clock, which runs from the start. at: the chip's clock, for the hush */
    draw(t, at) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w, h);
      const hush = io((at - chip.hush + 0.4) / 0.6) * (1 - io((at - chip.edge - 0.5) / 1.2)), level = io(t / 1.4) * (1 - 0.7 * hush);
      ctx.lineCap = "butt";
      for (const n of nets) {
        ctx.setTransform(ratio, 0, 0, ratio, -mx * n.shift * ratio, -my * n.shift * 0.6 * ratio);
        ctx.globalAlpha = level; ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = `rgba(${tint(false)},${n.copper * (light ? 0.78 : 1)})`; ctx.lineWidth = n.line; ctx.stroke(n.path);
        ctx.fillStyle = `rgba(${tint(false)},${light ? 0.45 : 0.55})`;
        for (const p of n.nodes) { // points breathe, each in its own time
          const b = 0.5 + 0.5 * Math.sin(t * (0.9 + rnd(p.k + 0.1) * 0.7) + p.k * 2.4);
          glow(p.x, p.y, n.dot * (4.5 + 2.5 * b), false, level * n.glow * (0.1 + 0.2 * b));
          ctx.globalAlpha = level * n.glow * (0.65 + 0.35 * b); ctx.beginPath(); ctx.arc(p.x, p.y, n.dot, 0, 7); ctx.fill();
        }
        if (!light) ctx.globalCompositeOperation = "lighter";
        for (const l of n.lights) {
          const u = (t + l.offset) % l.total, life = level * n.glow * io(u / 0.6) * io((l.total - u) / 0.6), hop = hopAt(l, u), run = (u - hop.t - hop.rest) / hop.go, rgb = tint(l.violet);
          const head = place(l, u); let a = head; ctx.strokeStyle = `rgb(${rgb})`;
          for (let i = 1; i <= 16; i++) { // the tail is where the light was a moment ago: long in the dash, gathered at a stop
            const b = place(l, u - TAIL * i / 16), q = 1 - (i - 1) / 16;
            if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 0.2) { ctx.globalAlpha = life * 0.9 * q * q; ctx.lineWidth = n.line * (0.8 + 1.2 * q); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
            a = b;
          }
          const wind = run < 0 ? io(1 + run * hop.go / 0.3) : 0; // swells a little before it leaves
          glow(head[0], head[1], n.dot * (5 + 2 * wind), l.violet, life * 0.95);
          /* the point it has just reached lights up and sends out one soft ring */
          const age = u - hop.t; if (hop !== l.hops[0] && age < 0.9) {
            const p = hop.dir > 0 ? hop.e.a : hop.e.b, k = age / 0.9;
            glow(p.x, p.y, n.dot * 11, l.violet, life * 0.75 * Math.exp(-age * 4));
            ctx.globalAlpha = life * 0.55 * (1 - k) ** 2; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, n.dot * (1.5 + 6 * (1 - (1 - k) ** 3)), 0, 7); ctx.stroke();
          }
        }
      }
      /* scrolling lifts the layers of the chip out of its clear zone: they stand in front */
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
      const pts = []; [[56, -4.4], [56, 0.7], [50, chip.top()]].forEach(([r, y]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j]) => { const q = chip.project(i * r, y, j * r); pts.push([q[0] + ox, q[1] + oy]); }));
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const half = (list) => { const o = []; for (const q of list) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
      ctx.beginPath(); [...half(pts), ...half(pts.reverse())].forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.fill();
      ctx.drawImage(mask, 0, 0, w, h);
    },
  };
}
