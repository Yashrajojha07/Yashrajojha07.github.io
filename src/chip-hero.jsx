import React, { useEffect, useRef, useState } from "react";

/* Runs the 3D opening (chip-scene.js) in the hero. The text never waits for it: the
   3D code is fetched once the page is idle. `children` is the plain CSS chip, shown
   without JavaScript, without WebGL, with data saver on, or if the download fails. */
export default function ChipHero({ light, children }) {
  const box = useRef(null), ref = useRef(null), sig = useRef(null), api = useRef(null), theme = useRef(light);
  const [state, setState] = useState("");
  useEffect(() => { theme.current = light; api.current?.(); }, [light]);
  useEffect(() => {
    if (navigator.connection?.saveData) { setState("off"); return; }
    const cv = ref.current, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hero = box.current.closest(".hero");
    let scene, signals, rest = 0, dead = false, raf = 0, last = 0, t = 0, s = 0, p = 0, inView = false, seen = false, px = 0, py = 0;
    const away = () => { const r = box.current.getBoundingClientRect(), h = window.innerHeight; return Math.min(1, Math.max(0, (h * 0.5 - r.top - r.height / 2) / (h * 0.5))); };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (seen || t < 0.5) t += dt; // below the first screen it waits as a cloud until half of it is visible
      s += dt; // the background never waits
      p += (away() - p) * (1 - Math.exp(-dt * 7)); // the layers follow the scroll, a little late
      scene.pointer(px, py); scene.draw(t, p); signals.pointer(px, py); signals.draw(s, t); raf = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(raf);
      if (scene && !still && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const redraw = () => { if (scene) { const at = still ? rest : t; scene.theme(theme.current); signals.theme(theme.current); scene.draw(at, p); signals.draw(still ? rest : s, at); } };
    const size = () => { if (scene && cv.clientWidth) { scene.resize(cv.clientWidth, cv.clientHeight); spread(); redraw(); } };
    /* the signals cover the whole hero, so they need to know where the chip and the text are */
    const spread = () => {
      const H = hero.getBoundingClientRect(), C = cv.getBoundingClientRect(), B = box.current.getBoundingClientRect(), s = sig.current, text = document.createRange();
      Object.assign(s.style, { left: `${H.left - B.left}px`, top: `${H.top - B.top}px`, width: `${H.width}px`, height: `${H.height}px` });
      const boxes = [...hero.querySelectorAll(".hero-avatar,.btn")].map((e) => e.getBoundingClientRect());
      hero.querySelectorAll(".hero-name,.kicker,.hero-state,.subhead,.bio,.hp,.chip-note").forEach((e) => { text.selectNodeContents(e); boxes.push(...text.getClientRects()); });
      signals.resize(H.width, H.height, C.left - H.left, C.top - H.top, [
        ...boxes.map((r) => [r.left - H.left, r.top - H.top, r.width, r.height]),
        ...[...document.querySelectorAll(".nav a, .nav button")].map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.top, r.width, r.height]), // the bar is fixed: over the hero's top when not scrolled
      ]);
    };
    const move = (e) => { if (e.pointerType === "mouse") { px = (e.clientX / window.innerWidth) * 2 - 1; py = (e.clientY / window.innerHeight) * 2 - 1; } };
    const ro = new ResizeObserver(size), io = new IntersectionObserver((es) => { const e = es[es.length - 1]; inView = e.isIntersecting; seen ||= e.intersectionRatio >= 0.5; update(); }, { threshold: [0.05, 0.5] });
    const load = () => import("./chip-scene.js").then(({ createChip, createSignals, STILL }) => {
      if (dead) return;
      scene = createChip(cv); signals = createSignals(sig.current, scene); rest = STILL; api.current = redraw;
      size(); setState("on"); ro.observe(cv); ro.observe(hero); ro.observe(box.current.querySelector(".chip-note")); io.observe(cv);
      document.fonts?.ready.then(() => { if (!dead) size(); });
    }).catch(() => { if (!dead) setState("off"); });
    const idle = window.requestIdleCallback ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300);
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", update);
    return () => {
      dead = true; (window.cancelIdleCallback || clearTimeout)(idle); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); api.current = null;
      removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", update);
      scene?.dispose();
    };
  }, []);

  return (
    <div className={`die-scene ${state}`} ref={box}>
      <div className="chip3d" aria-hidden="true"><canvas ref={ref} /></div>
      <canvas className="hero-signals" ref={sig} aria-hidden="true" />
      {children}
      <p className="chip-note">Illustrative chip. Clock slowed a billion times: 2.55 ns becomes 2.55 s.</p>
    </div>
  );
}
