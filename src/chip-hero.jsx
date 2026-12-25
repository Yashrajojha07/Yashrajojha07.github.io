import React, { useEffect, useRef, useState } from "react";

/* Runs the 3D opening (chip-scene.js) in the hero. The text never waits for it: the
   3D code is fetched once the page is idle. `children` is the plain CSS chip, shown
   without JavaScript, without WebGL, with data saver on, or if the download fails. */
export default function ChipHero({ light, children }) {
  const box = useRef(null), ref = useRef(null), sig = useRef(null), tipBox = useRef(null), place = useRef(null), api = useRef(null), theme = useRef(light);
  const [state, setState] = useState(""), [part, setPart] = useState(null);
  useEffect(() => { place.current?.(); }, [part]); // the box has its new size only now
  useEffect(() => { theme.current = light; api.current?.(); }, [light]);
  useEffect(() => {
    if (navigator.connection?.saveData) { setState("off"); return; }
    const cv = ref.current, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hero = box.current.closest(".hero");
    let scene, signals, rest = 0, dead = false, raf = 0, last = 0, t = 0, s = 0, p = 0, inView = false, seen = false, px = 0, py = 0;
    /* pointing at parts: `cursor` is where, `hit` the part shown, `lit` how bright it and the last one are */
    let parts, cursor = null, tapped = false, hit = null, next = null, since = 0, lit = [], spot = null;
    const point = (dt) => {
      const C = cv.getBoundingClientRect(), found = tapped ? hit : cursor && (still || t > scene.ready) ? scene.pick(cursor[0] - C.left, cursor[1] - C.top) : null;
      if (found?.key !== next) { next = found?.key; since = 0; } else since += dt;
      if (next === hit?.key) hit = found || null;
      else if (still || since > (!next ? 0.16 : hit ? 0.09 : 0.05)) show(found); // a short wait, so crossing a thin wire does not flicker
      const ease = still ? 1 : 1 - Math.exp(-dt * 11);
      lit = lit.map(([k, a]) => [k, a + ((k === hit?.key ? 1 : 0) - a) * ease]).filter(([k, a]) => a > 0.01 || k === hit?.key);
      scene.glow(lit);
      if (!hit) return;
      /* above the part, or below it when there is no room; the arrow stays on the part */
      const to = scene.tip(hit), H = hero.getBoundingClientRect(), G = tipBox.current.offsetParent.getBoundingClientRect(), e = tipBox.current, w = e.offsetWidth, h = e.offsetHeight, k = still || !spot ? 1 : 1 - Math.exp(-dt * 16);
      spot = spot ? [spot[0] + (to[0] - spot[0]) * k, spot[1] + (to[1] - spot[1]) * k] : to;
      const x = C.left + spot[0], y = C.top + spot[1], below = y - h - 14 < 66, left = Math.min(Math.max(x - w / 2, H.left + 8), H.right - w - (H.width > 940 ? 48 : 8));
      e.classList.toggle("below", below); e.style.setProperty("--ax", `${Math.min(Math.max(x - left, 16), w - 16)}px`);
      e.style.left = `${left - G.left}px`; e.style.top = `${(below ? y + (hit.px ? 26 : 14) : y - h - 14) - G.top}px`;
    };
    const show = (found) => {
      if (!hit) spot = null;
      hit = found; setPart(found ? parts[found.key] : null);
      if (found) lit = [[found.key, lit.find(([k]) => k === found.key)?.[1] || 0], ...lit.filter(([k]) => k !== found.key)].slice(0, 2);
    };
    const settle = () => { if (scene && still) { point(1); redraw(); } }; // no loop runs for reduced motion
    const away = () => { const r = box.current.getBoundingClientRect(), h = window.innerHeight; return Math.min(1, Math.max(0, (h * 0.5 - r.top - r.height / 2) / (h * 0.5))); };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (seen || t < 0.5) t += dt; // below the first screen it waits as a cloud until half of it is visible
      s += dt; // the background never waits
      p += (away() - p) * (1 - Math.exp(-dt * 7)); // the layers follow the scroll, a little late
      scene.pointer(px, py); point(dt); scene.draw(t, p); signals.pointer(px, py); signals.draw(s, t); raf = requestAnimationFrame(tick);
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
    const over = (e) => e.target.closest?.(".hero") === hero && !e.target.closest("a,button");
    const move = (e) => { if (e.pointerType === "mouse") { tapped = false; cursor = over(e) ? [e.clientX, e.clientY] : null; settle(); px = (e.clientX / window.innerWidth) * 2 - 1; py = (e.clientY / window.innerHeight) * 2 - 1; } };
    const leave = () => { if (!tapped) { cursor = null; settle(); } };
    const tap = (e) => { // touch: tap a part to read it, tap anywhere else to close it
      if (!scene || e.pointerType === "mouse") return;
      const C = cv.getBoundingClientRect(), found = over(e) && (still || t > scene.ready) ? scene.pick(e.clientX - C.left, e.clientY - C.top) : null;
      tapped = !!found; cursor = null; show(found); next = found?.key; settle();
    };
    const outside = (e) => { if (!hero.contains(e.target)) tap(e); }; // iPhones only report taps to the hero if it listens itself
    const ro = new ResizeObserver(size), io = new IntersectionObserver((es) => { const e = es[es.length - 1]; inView = e.isIntersecting; seen ||= e.intersectionRatio >= 0.5; update(); }, { threshold: [0.05, 0.5] });
    const load = () => import("./chip-scene.js").then(({ createChip, createSignals, PARTS, STILL }) => {
      if (dead) return;
      scene = createChip(cv); signals = createSignals(sig.current, scene); rest = STILL; parts = PARTS; place.current = settle; api.current = redraw;
      size(); setState("on"); ro.observe(cv); ro.observe(hero); ro.observe(box.current.querySelector(".chip-note")); io.observe(cv);
      document.fonts?.ready.then(() => { if (!dead) size(); });
    }).catch(() => { if (!dead) setState("off"); });
    const idle = window.requestIdleCallback ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300);
    addEventListener("pointermove", move, { passive: true }); hero.addEventListener("click", tap); addEventListener("click", outside); document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", update);
    return () => {
      dead = true; (window.cancelIdleCallback || clearTimeout)(idle); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); api.current = place.current = null;
      removeEventListener("pointermove", move); hero.removeEventListener("click", tap); removeEventListener("click", outside); document.documentElement.removeEventListener("pointerleave", leave); document.removeEventListener("visibilitychange", update);
      scene?.dispose();
    };
  }, []);

  const text = useRef(null); if (part) text.current = part; // keeps the words while it fades out
  const [name, full, what, mine] = text.current || [];
  return (<>
    <div className={`die-scene ${state}`} ref={box}>
      <div className="chip3d" aria-hidden="true"><canvas ref={ref} /></div>
      <canvas className="hero-signals" ref={sig} aria-hidden="true" />
      {children}
      <p className="chip-note">Illustrative chip. Clock slowed a billion times: 2.55 ns becomes 2.55 s.<span className="on-mouse">Point at any part to see what it is.</span><span className="on-touch">Tap any part to see what it is.</span></p>
    </div>
    <div className={`chip-tip ${part ? "show" : ""}`} ref={tipBox} aria-hidden="true">
      <b>{name}</b><strong>{full}</strong><span>{what}</span>{mine && <em>{mine}</em>}
    </div>
  </>);
}
