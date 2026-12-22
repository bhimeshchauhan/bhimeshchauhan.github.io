import React, { useEffect, useRef, useState } from "react";
import styled, { createGlobalStyle } from "styled-components";
import { motion, useMotionValue, useSpring } from "framer-motion";

// The finishing layer for every hub page: film grain, a soft light that follows the cursor, a small gold star trailing it,
// magnetic buttons, image shimmer while loading, and an arrival scene (her heart as a constellation, then velvet doors part).
// Everything pointer-driven only runs on devices with a real mouse, and all of it is skipped for reduced motion.

const grainSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .8  0 0 0 .55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`
);
// quick, tactile press feedback on anything tappable inside the hub; nothing that waits or loads
const Press = createGlobalStyle`
  .hub a, .hub button, .hub summary, .hub [role="tab"] { transition: transform .12s ease, background-color .2s, color .2s, opacity .2s, box-shadow .2s; }
  .hub a:active, .hub button:not(:disabled):active, .hub summary:active, .hub [role="tab"]:active { transform: scale(.97); }
  @media (prefers-reduced-motion: reduce) { .hub a:active, .hub button:active { transform: none; } }
`;
const Grain = styled.div`
  background-image: url("data:image/svg+xml,${grainSvg}");
  inset: 0; mix-blend-mode: soft-light; opacity: 0.35; pointer-events: none; position: fixed; z-index: 45;
`;

const Light = styled.div`
  background: radial-gradient(520px circle at var(--mx, 50%) var(--my, 30%), rgba(246, 227, 166, 0.11), transparent 62%);
  inset: 0; opacity: 0; pointer-events: none; position: fixed; transition: opacity 0.6s; z-index: 1;
  &[data-on="true"] { opacity: 1; }
`;

const Star = styled(motion.svg)`
  filter: drop-shadow(0 0 6px rgba(246, 227, 166, 0.8)); height: 22px; left: -11px; pointer-events: none; position: fixed; top: -11px; width: 22px; z-index: 90;
`;

// The arrival: a night-sky velvet that holds her heart drawn as a constellation, her name rising letter by letter, then two doors
// that part to reveal the page. The full scene plays once per visit; moving between rooms is just a quick, quiet parting.
const fine = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const calm = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Polish() {
  const light = useRef(null);
  const x = useMotionValue(-100); const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 260, damping: 24, mass: 0.5 }); const sy = useSpring(y, { stiffness: 260, damping: 24, mass: 0.5 });
  const scale = useMotionValue(1); const ss = useSpring(scale, { stiffness: 300, damping: 18 });

  useEffect(() => {
    // images that have finished loading stop shimmering (the style is `img:not([data-ok])`)
    const ok = (e) => { if (e.target && e.target.tagName === "IMG") e.target.setAttribute("data-ok", ""); };
    window.addEventListener("load", ok, true);
    window.addEventListener("error", ok, true);
    document.querySelectorAll(".hub img").forEach((i) => { if (i.complete) i.setAttribute("data-ok", ""); });
    const mo = new MutationObserver(() => document.querySelectorAll(".hub img:not([data-ok])").forEach((i) => { if (i.complete) i.setAttribute("data-ok", ""); }));
    mo.observe(document.body, { childList: true, subtree: true });
    if (!fine() || calm()) return () => { window.removeEventListener("load", ok, true); window.removeEventListener("error", ok, true); mo.disconnect(); };

    let raf = 0; let mag = null;
    const move = (e) => {
      x.set(e.clientX); y.set(e.clientY);
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; const el = light.current; if (el) { el.style.setProperty("--mx", `${e.clientX}px`); el.style.setProperty("--my", `${e.clientY}px`); el.dataset.on = "true"; } });
      const t = e.target && e.target.closest ? e.target.closest("a, button, summary, [role='tab'], label") : null;
      scale.set(t ? 1.9 : 1);
      const m = e.target && e.target.closest ? e.target.closest("[data-magnetic]") : null;
      if (mag && mag !== m) mag.style.translate = "";
      mag = m;
      if (m) { const r = m.getBoundingClientRect(); m.style.translate = `${(e.clientX - (r.left + r.width / 2)) * 0.22}px ${(e.clientY - (r.top + r.height / 2)) * 0.3}px`; }
    };
    const leave = () => { if (light.current) light.current.dataset.on = "false"; if (mag) { mag.style.translate = ""; mag = null; } };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("load", ok, true); window.removeEventListener("error", ok, true); mo.disconnect(); if (raf) cancelAnimationFrame(raf);
    };
  }, [x, y, scale]);

  // decided after mount: the server has no mouse, so rendering this on the first client pass would not match the server HTML
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(fine() && !calm()); }, []);
  // in-page jumps (the jump bar, anchors) glide instead of snapping; native scrolling otherwise, so it stays light on phones
  useEffect(() => { if (calm()) return undefined; const h = document.documentElement, was = h.style.scrollBehavior; h.style.scrollBehavior = "smooth"; return () => { h.style.scrollBehavior = was; }; }, []);
  return (
    <>
      <Press />
      <Grain aria-hidden="true" />
      <Light ref={light} aria-hidden="true" />
      {show && (
        <Star viewBox="0 0 24 24" aria-hidden="true" style={{ x: sx, y: sy, scale: ss }}>
          <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" fill="#f6e3a6" />
        </Star>
      )}
    </>
  );
}
