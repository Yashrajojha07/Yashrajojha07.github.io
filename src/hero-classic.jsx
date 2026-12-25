import React, { useEffect, useRef } from "react";

/* The original opening, kept so it can come back at any time: set HERO to "classic" in
   hero-config.js. It is two parts: the moving traces behind the text (below) and the CSS
   chip, whose markup sits in App.jsx because the 3D opening also uses it as its fallback. */
export function PcbCanvas({ light }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgb = light ? "26,115,232" : "138,180,248";
    const traceA = light ? 0.12 : 0.15, nodeA = light ? 0.35 : 0.5, pulseA = light ? 0.75 : 0.9;
    let w, h, dpr, nodes = [], traces = [], raf = 0, t = 0, running = false, inView = true;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const p = cv.parentElement;
      w = cv.width = p.clientWidth * dpr; h = cv.height = p.clientHeight * dpr;
      cv.style.width = p.clientWidth + "px"; cv.style.height = p.clientHeight + "px";
      const n = Math.min(54, Math.round((p.clientWidth * p.clientHeight) / 23000));
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h }));
      traces = [];
      nodes.forEach((a) => {
        let best = null, bd = Infinity;
        nodes.forEach((b) => {
          if (b === a) return;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < bd && d > 30 * dpr) { bd = d; best = b; }
        });
        if (best && bd < 320 * dpr) {
          const horizFirst = Math.random() > 0.5;
          const corner = horizFirst ? { x: best.x, y: a.y } : { x: a.x, y: best.y };
          traces.push({ a, corner, b: best, phase: Math.random(), speed: 0.002 + Math.random() * 0.004 });
        }
      });
    };
    resize(); addEventListener("resize", resize);
    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.1 * dpr;
      for (const tr of traces) {
        ctx.strokeStyle = `rgba(${rgb},${traceA})`;
        ctx.beginPath(); ctx.moveTo(tr.a.x, tr.a.y); ctx.lineTo(tr.corner.x, tr.corner.y); ctx.lineTo(tr.b.x, tr.b.y); ctx.stroke();
      }
      for (const nd of nodes) {
        ctx.fillStyle = `rgba(${rgb},${nodeA})`;
        ctx.beginPath(); ctx.arc(nd.x, nd.y, 2 * dpr, 0, 7); ctx.fill();
      }
    };
    if (reduce) { drawStatic(); return () => removeEventListener("resize", resize); }
    const draw = () => {
      if (!running) return;
      t += 1;
      drawStatic();
      for (const tr of traces) {
        tr.phase += tr.speed;
        if (tr.phase > 1.4) tr.phase = -Math.random() * 0.6;
        if (tr.phase < 0 || tr.phase > 1) continue;
        const seg1 = Math.abs(tr.a.x - tr.corner.x) + Math.abs(tr.a.y - tr.corner.y);
        const seg2 = Math.abs(tr.corner.x - tr.b.x) + Math.abs(tr.corner.y - tr.b.y);
        const total = seg1 + seg2 || 1;
        const dist = tr.phase * total;
        let px, py;
        if (dist <= seg1) { const r = seg1 ? dist / seg1 : 0; px = tr.a.x + (tr.corner.x - tr.a.x) * r; py = tr.a.y + (tr.corner.y - tr.a.y) * r; }
        else { const r = seg2 ? (dist - seg1) / seg2 : 0; px = tr.corner.x + (tr.b.x - tr.corner.x) * r; py = tr.corner.y + (tr.b.y - tr.corner.y) * r; }
        const g = ctx.createRadialGradient(px, py, 0, px, py, 6 * dpr);
        g.addColorStop(0, `rgba(${rgb},${pulseA})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 6 * dpr, 0, 7); ctx.fill();
      }
      for (let i = 0; i < nodes.length; i++) {
        const nd = nodes[i];
        const pulse = (Math.sin(t * 0.03 + i) + 1) / 2;
        const g = ctx.createRadialGradient(nd.x, nd.y, 0, nd.x, nd.y, (5 + pulse * 6) * dpr);
        g.addColorStop(0, `rgba(${rgb},${(light ? 0.09 : 0.12) + pulse * (light ? 0.11 : 0.14)})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nd.x, nd.y, (5 + pulse * 6) * dpr, 0, 7); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    const start = () => { if (!running && inView && !document.hidden) { running = true; raf = requestAnimationFrame(draw); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    /* pause the loop when the hero is scrolled away or the tab is hidden */
    const io = new IntersectionObserver((es) => { inView = es[0].isIntersecting; inView ? start() : stop(); });
    io.observe(cv);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => { stop(); io.disconnect(); document.removeEventListener("visibilitychange", onVis); removeEventListener("resize", resize); };
  }, [light]);
  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}

/* "off" is the class that shows the CSS chip instead of the 3D canvas */
export function ClassicHero({ children }) {
  return <div className="die-scene off">{children}</div>;
}
