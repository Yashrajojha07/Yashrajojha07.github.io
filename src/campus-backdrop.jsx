import React, { useEffect, useRef, useState } from "react";

/* Campus behind the opened college card. The 3D code is a separate chunk that is
   fetched only when `open` turns true; closing the card frees it again. */
export default function CampusBackdrop({ open }) {
  const ref = useRef(null);
  const [state, setState] = useState("");
  useEffect(() => {
    if (!open) return;
    const cv = ref.current, bg = cv.parentElement, list = bg.parentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene, dead = false, raf = 0, last = 0, t = 0, inView = false, px = 0, py = 0, p = 0, cover = 0;

    const progress = () => {
      const r = list.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    };
    /* 1 while a project card lies over the band of the screen where the names are */
    const covered = () => {
      const a = window.innerHeight * 0.2, b = window.innerHeight * 0.6;
      return [...list.querySelectorAll(".pcard")].some((c) => { const r = c.getBoundingClientRect(); return r.top < b && r.bottom > a; }) ? 1 : 0;
    };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      p += (progress() - p) * (1 - Math.exp(-dt * 5)); // the camera follows the scroll, a little late
      cover += (covered() - cover) * (1 - Math.exp(-dt * 7));
      scene.pointer(px, py); scene.draw(t, p, cover); raf = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(raf);
      if (scene && !still && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const size = () => { if (scene && cv.clientWidth) { scene.resize(cv.clientWidth, cv.clientHeight); scene.draw(still ? 9 : t, p, still ? 1 : cover); } };
    const move = (e) => { if (e.pointerType === "mouse") { px = (e.clientX / window.innerWidth) * 2 - 1; py = (e.clientY / window.innerHeight) * 2 - 1; } };

    const ro = new ResizeObserver(size), io = new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; update(); }, { threshold: 0.15 });
    import("./campus-scene.js").then(({ createCampus }) => {
      if (dead) return;
      scene = createCampus(cv);
      size(); setState("on"); ro.observe(cv); io.observe(bg);
    }).catch(() => { if (!dead) setState("off"); }); // no WebGL or no network: the card works without it
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", update);
    return () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", update);
      scene?.dispose(); setState("");
    };
  }, [open]);

  return (
    <>
      <div className={`campus-bg ${state}`} aria-hidden="true">{open && <canvas ref={ref} />}</div>
      <div className={`campus-stage ${state}`}>
        <p><b>IIIT Delhi campus</b> Okhla, New Delhi</p>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">Map data © OpenStreetMap contributors</a>
      </div>
    </>
  );
}
