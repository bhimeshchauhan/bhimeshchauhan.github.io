import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { navigate } from "gatsby";
import { display, accent, sans } from "./ui";
import { rooms, themes, doorNotes } from "./config";
import PenNote from "./PenNote";

// The finishing layer for every hub page: film grain, a soft light that follows the cursor, a small gold star trailing it,
// magnetic buttons, image shimmer while loading, and an arrival scene (her heart as a constellation, then velvet doors part).
// Everything pointer-driven only runs on devices with a real mouse, and all of it is skipped for reduced motion.

const grainSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .8  0 0 0 .55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`
);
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
const Doors = styled(motion.div)`
  inset: 0; overflow: hidden; position: fixed; z-index: 100;
  .half { background: radial-gradient(ellipse at 50% 40%, #16205a, #0a0f2e 60%, #060919); height: 100%; position: absolute; top: 0; width: 50.2%; }
  .l { left: 0; } .r { right: 0; }
  .l::after, .r::after { background: linear-gradient(180deg, transparent, #f6e3a6 20%, #e8c26b 50%, #f6e3a6 80%, transparent); content: ""; height: 100%; opacity: 0.8; position: absolute; top: 0; width: 1px; }
  .l::after { right: 0; } .r::after { left: 0; }
  .stars { background: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 20%, #f6e3a6, transparent), radial-gradient(1.5px 1.5px at 40% 75%, #fff, transparent), radial-gradient(1px 1px at 85% 65%, #fff, transparent), radial-gradient(1px 1px at 10% 80%, #f6e3a6, transparent), radial-gradient(1.5px 1.5px at 58% 52%, #fff, transparent); background-size: 360px 360px; inset: 0; opacity: 0.8; position: absolute; }
  .scene { align-items: center; color: #f6efdc; cursor: pointer; display: flex; flex-direction: column; inset: 0; justify-content: center; position: absolute; text-align: center; }
  .scene { cursor: default; }
  .heart { filter: drop-shadow(0 0 14px rgba(246, 227, 166, 0.45)); height: auto; touch-action: none; width: min(78vw, 340px); }
  .sky { height: 100%; inset: 0; position: absolute; width: 100%; }
  .tw { animation: tw 3s ease-in-out infinite; fill: #fff; }
  @keyframes tw { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
  .ping { animation: ping 2.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes ping { from { opacity: 0.8; transform: scale(0.6); } to { opacity: 0; transform: scale(3.2); } }
  .hint { color: #f6e3a6; font-family: ${accent}; font-size: clamp(1.1rem, 3vw, 1.5rem); font-style: italic; letter-spacing: 0.02em; margin: 0 0 0.4rem; position: relative; }
  .card { align-items: center; display: flex; flex-direction: column; gap: 1rem; inset: 0; justify-content: center; padding: 0 8vw; pointer-events: none; position: absolute; text-align: center; z-index: 3; }
  .card small { background: rgba(7, 11, 31, 0.94); border: 1px solid var(--tl); border-radius: 999px; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5); color: var(--tg); font-family: ${sans}; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.34em; padding: 0.5rem 1.2rem 0.5rem 1.5rem; position: relative; text-transform: uppercase; z-index: 6; }
  .card .note { color: var(--tg); font-family: "Dancing Script", "Caveat", "Segoe Script", cursive; font-size: clamp(2.2rem, 6.4vw, 4.4rem); font-weight: 500; line-height: 1.25; margin: 0; max-width: 17em; text-shadow: 0 0 26px color-mix(in srgb, var(--tl) 45%, transparent); }
  .card .load { background: color-mix(in srgb, var(--tl) 25%, transparent); height: 2px; margin-top: 0.6rem; overflow: hidden; width: min(52vw, 300px); }
  .card .load i { background: linear-gradient(90deg, transparent, var(--tl), var(--tg)); display: block; height: 100%; transform-origin: 0 50%; }
  .rib { background: linear-gradient(90deg, rgba(0, 0, 0, 0.35), var(--rb1, #e8c26b) 18%, var(--rb2, #f6e3a6) 50%, var(--rb1, #e8c26b) 82%, rgba(0, 0, 0, 0.35)); bottom: 0; box-shadow: 0 0 18px rgba(0, 0, 0, 0.5); opacity: 0.9; position: absolute; top: 0; width: 13px; z-index: 2; }
  .rib::before { background: repeating-linear-gradient(180deg, rgba(255, 255, 255, 0.0) 0 22px, rgba(255, 255, 255, 0.14) 22px 24px); content: ""; inset: 0; position: absolute; }
  .l .rib { right: 0; } .r .rib { left: 0; }
  .bow { height: auto; left: 50%; margin-left: -92px; pointer-events: none; position: absolute; top: 15%; width: 184px; z-index: 4; filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.55)); }
  .skip { background: none; border: 0; bottom: 1.4rem; color: rgba(246, 239, 220, 0.55); cursor: pointer; font: inherit; font-size: 0.72rem; letter-spacing: 0.24em; padding: 0.6rem 1rem; position: absolute; right: 1.2rem; text-transform: uppercase; }
  .skip:hover { color: #f6e3a6; }
  .name { min-height: 1.3em; font-family: ${display}; font-size: clamp(1.9rem, 6vw, 3.1rem); font-weight: 500; letter-spacing: 0.06em; margin: 1.1rem 0 0.2rem; }
  .name span { display: inline-block; }
  .shoot { background: linear-gradient(90deg, transparent, #fff6d6); border-radius: 2px; height: 2px; left: 50%; position: absolute; top: 38%; transform: rotate(24deg); width: 110px; }
  .ridge { bottom: 14%; height: auto; opacity: 0.9; position: absolute; width: min(70vw, 420px); }
  .sub { color: #f0aec3; font-family: ${accent}; font-size: clamp(1.05rem, 2.6vw, 1.4rem); font-style: italic; margin: 0; }
`;
const HEART = "M100 172 C 40 124 14 86 40 52 C 62 26 92 38 100 66 C 108 38 138 26 160 52 C 186 86 160 124 100 172 Z";
// Eight stars that make her heart. She connects them by touch or hover; if she waits, they light themselves.
const PTS = [[100, 172], [52, 128], [30, 84], [52, 46], [100, 66], [148, 46], [170, 84], [148, 128]];
const SKY = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97.3) % 100, y: (i * 61.7) % 100, r: 0.7 + (((i * 13) % 10) / 10) * 1.4, d: (i % 7) * 0.45 }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const spark = (x, y, k = 8) => `M${x} ${y - k} L${x + k / 4} ${y - k / 4} L${x + k} ${y} L${x + k / 4} ${y + k / 4} L${x} ${y + k} L${x - k / 4} ${y + k / 4} L${x - k} ${y} L${x - k / 4} ${y - k / 4}Z`;

// A satin bow tied across the seam. It unties and lifts away as the doors open, and ties itself again as they close.
function Bow({ open, tie }) {
  const loop = "M92 56 C62 8 6 4 8 42 C10 76 62 72 92 56Z";
  return (
    <motion.svg className="bow" viewBox="0 0 184 150" aria-hidden="true"
      initial={{ scale: tie ? 0 : 1, rotate: tie ? -35 : 0, opacity: tie ? 0 : 1 }}
      animate={open ? { scale: [1, 1.12, 0.2], rotate: [0, -6, 34], y: [0, -8, -90], opacity: [1, 1, 0] } : { scale: 1, rotate: 0, y: 0, opacity: 1 }}
      transition={open ? { duration: 1.5, ease: [0.4, 0, 0.2, 1], times: [0, 0.3, 1] } : { type: "spring", stiffness: 120, damping: 11, delay: tie ? 1.2 : 0 }}>
      <defs>
        <linearGradient id="bw1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--rb2, #f6e3a6)" /><stop offset="0.55" stopColor="var(--rb1, #e8c26b)" /><stop offset="1" stopColor="#a8782a" /></linearGradient>
      </defs>
      <path d="M92 62 L58 140 L82 128 L96 148 L108 74Z" fill="url(#bw1)" opacity="0.95" />
      <path d="M92 62 L126 142 L102 130 L88 148 L76 74Z" fill="url(#bw1)" opacity="0.85" />
      <path d={loop} fill="url(#bw1)" stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
      <path d={loop} fill="url(#bw1)" stroke="rgba(0,0,0,0.25)" strokeWidth="1" transform="translate(184 0) scale(-1 1)" />
      <path d="M22 40 C40 22 66 22 84 46" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinecap="round" />
      <path d="M162 40 C144 22 118 22 100 46" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="92" cy="60" rx="15" ry="17" fill="url(#bw1)" stroke="rgba(0,0,0,0.3)" strokeWidth="1" />
      <path d="M86 50 C90 46 96 46 98 52" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeLinecap="round" />
    </motion.svg>
  );
}

function Arrival() {
  const handoff = typeof window !== "undefined" ? window.__ashHandoff : null; // set by the page we just left, so the doors stay shut and the note stays on screen
  const arrived = useRef(!!handoff);
  const [mode, setMode] = useState(handoff ? "quick" : "boot"); // boot (just the shut doors, until we know) | full | quick | gone
  const [penDone, setPenDone] = useState("");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(null); // { href, key } while the doors shut before leaving a page
  const [label, setLabel] = useState(handoff ? handoff.key : ""); // the room key we have arrived in
  const [lit, setLit] = useState([]);
  const svg = useRef(null);
  const idle = useRef(0);
  const done = lit.length === PTS.length;
  const light = (i) => setLit((l) => (l.includes(i) ? l : [...l, i]));

  useEffect(() => {
    let seen = false;
    try { seen = window.sessionStorage.getItem("ash-hub-intro") === "1"; window.sessionStorage.setItem("ash-hub-intro", "1"); } catch (e) { /* ignore */ }
    if (calm()) { setMode("gone"); return undefined; }
    idle.current = Date.now();
    if (!seen) { setMode("full"); return undefined; }
    let dead = false;
    setMode("quick");
    const slug = window.location.pathname.replace(/^\/ash\/?/, "").replace(/\/$/, "");
    const room = rooms.find((r) => r.path.replace(/\//g, "") === slug);
    setLabel(room ? room.key : "home");
    window.__ashHandoff = null;
    return () => { dead = true; };
  }, []);

  // If she waits, the stars light themselves in order (so it works on any device, and doubles as a hint).
  useEffect(() => {
    if (mode !== "full" || open) return undefined;
    const t = setInterval(() => {
      if (Date.now() - idle.current < 2200) return;
      setLit((l) => { const n = PTS.findIndex((_, i) => !l.includes(i)); return n < 0 ? l : [...l, n]; });
    }, 420);
    return () => clearInterval(t);
  }, [mode, open]);

  // Once the heart is whole, let it breathe for a moment, then open the doors.
  useEffect(() => {
    if (!done || mode !== "full") return undefined;
    const t = setTimeout(() => setOpen(true), 3200);
    return () => clearTimeout(t);
  }, [done, mode]);
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => setMode("gone"), mode === "full" ? 2700 : 2400);
    return () => clearTimeout(t);
  }, [open, mode]);

  // Leaving a page: the doors close first, slowly, with the name of where she is going, and only then does the page change.
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      let u; try { u = new URL(a.href, window.location.href); } catch (err) { return; }
      if (u.origin !== window.location.origin || !/^\/ash(\/|$)/.test(u.pathname) || u.pathname === window.location.pathname) return;
      if (calm()) return;
      e.preventDefault(); e.stopPropagation(); // capture phase: we get the click before Gatsby's own Link does
      const slug = u.pathname.replace(/^\/ash\/?/, "").replace(/\/$/, "");
      const room = rooms.find((r) => r.path.replace(/\//g, "") === slug);
      setClosing({ href: u.pathname + u.search + u.hash, key: room ? room.key : "home" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  const penKey = `${closing ? closing.key : label}-${closing ? "w" : "a"}`;
  const penDone2 = penDone === penKey;
  // Leaving: once the pen has really finished, hold a moment, hand the finished ink to the next page, then go.
  useEffect(() => {
    if (!closing) return undefined;
    const go = () => { window.__ashHandoff = { key: closing.key }; navigate(closing.href); };
    const tm = setTimeout(go, penDone2 ? 1100 : 9000);
    return () => clearTimeout(tm);
  }, [closing, penDone2]);
  // Arriving: once the note is on screen (or has been written, on a fresh load), hold a moment and open the doors.
  useEffect(() => {
    if (mode !== "quick" || closing || !penDone2) return undefined;
    const tm = setTimeout(() => setOpen(true), arrived.current ? 1100 : 900);
    return () => clearTimeout(tm);
  }, [mode, closing, penDone2]);

  const touch = (e) => {
    if (!svg.current || done) return;
    const r = svg.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 200; const y = ((e.clientY - r.top) / r.height) * 200;
    idle.current = Date.now();
    PTS.forEach(([px, py], i) => { if (Math.hypot(px - x, py - y) < 17) light(i); });
  };

  if (mode === "gone" && !closing) return null;
  const ease = [0.65, 0, 0.35, 1];
  const t = { duration: closing ? 1.3 : mode === "full" ? 2.3 : 1.9, ease };
  const shut = !!closing; // closing from an open page: start parted, slide together
  const cardKey = closing ? closing.key : label;
  const theme = themes[cardKey] || { gold: "#e8c26b", gold2: "#f6e3a6" };
  const room = rooms.find((r) => r.key === cardKey);
  const note = doorNotes[cardKey] || "";
  const name = "Ash, my star".split("");
  const chain = lit.map((i) => PTS[i].join(",")).join(" ");
  return (
    <Doors style={{ pointerEvents: open ? "none" : "auto", "--rb1": theme.gold, "--rb2": theme.gold2 }}>
      <motion.div className="half l" initial={{ x: shut ? "-101%" : 0 }} animate={{ x: open && !closing ? "-101%" : 0 }} transition={t}><div className="stars" /><i className="rib" /></motion.div>
      <motion.div className="half r" initial={{ x: shut ? "101%" : 0 }} animate={{ x: open && !closing ? "101%" : 0 }} transition={t}><div className="stars" /><i className="rib" /></motion.div>
      <Bow open={open && !closing} tie={!!closing} />
      {(mode === "quick" || closing) && note ? (
        <motion.div className="card" style={{ "--tg": theme.gold2, "--tl": theme.gold }} initial={{ opacity: arrived.current && !closing ? 1 : 0 }} animate={{ opacity: open && !closing ? 0 : 1, scale: open && !closing ? 1.05 : 1 }} transition={{ duration: open && !closing ? 1 : 0.7, delay: open && !closing ? 0 : closing ? 0.45 : 0.15 }}>
          <small>{room ? `${room.title}` : "Today"}</small>
          <PenNote key={penKey} text={note} color={theme.gold2} delay={closing ? 900 : 300} ms={3400} onDone={() => setPenDone(penKey)} />
          <span className="load"><motion.i initial={{ scaleX: closing ? 0 : 1 }} animate={{ scaleX: closing && !penDone2 ? 0.9 : 1 }} transition={{ duration: !closing ? 0.01 : penDone2 ? 0.4 : 4.4, delay: closing && !penDone2 ? 0.8 : 0, ease: "linear" }} /></span>
        </motion.div>
      ) : null}
      {mode === "full" && (
        <motion.div className="scene" animate={{ opacity: open ? 0 : 1, scale: open ? 1.08 : 1 }} transition={{ duration: 0.6 }}>
          <svg className="sky" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {SKY.map((p, i) => <circle key={i} className="tw" cx={p.x} cy={p.y} r={p.r * 0.18} style={{ animationDelay: `${p.d}s` }} />)}
          </svg>
          <motion.p className="hint" initial={{ opacity: 0 }} animate={{ opacity: done ? 0 : 1 }} transition={{ delay: done ? 0 : 0.5, duration: 0.6 }}>Touch the stars to draw her heart</motion.p>
          <svg ref={svg} className="heart" viewBox="0 0 200 200" fill="none" onPointerDown={touch} onPointerMove={touch} role="img" aria-label="Eight stars that join into a heart">
            {lit.length > 1 && <polyline points={chain} stroke="#f6e3a6" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" strokeOpacity="0.85" />}
            {done && <motion.path d={HEART} stroke="#f6e3a6" strokeWidth="1.8" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeInOut" }} />}
            {done && <motion.path d={HEART} fill="rgba(240,174,195,0.2)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.8 }} />}
            {PTS.map(([x, y], i) => {
              const on = lit.includes(i);
              return (
                <g key={i}>
                  {!on && <circle className="ping" cx={x} cy={y} r="5" stroke="#f6e3a6" strokeWidth="0.8" style={{ animationDelay: `${i * 0.25}s` }} />}
                  <motion.path d={spark(x, y, on ? 9 : 5)} fill={on ? "#fff6d6" : "#c9b27a"} animate={{ scale: on ? [1, 1.7, 1] : 1, opacity: on ? 1 : 0.75 }} transition={{ duration: 0.6 }} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
                  <circle cx={x} cy={y} r="14" fill="transparent" style={{ cursor: "pointer" }} />
                </g>
              );
            })}
            {done && (
              <motion.g initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.0, duration: 0.7 }}>
                <g fill="#f0aec3">
                  <ellipse cx="136" cy="31" rx="11" ry="7.5" /><circle cx="147" cy="22" r="6.2" />
                  <path d="M142.2 18.6 L143 11.5 L147 16.2Z M147.4 16.2 L151.6 11.5 L152 18.6Z" />
                  <motion.path d="M125 33 C 112 36, 112 24, 120 22" stroke="#f0aec3" strokeWidth="3" strokeLinecap="round" fill="none" animate={{ d: ["M125 33 C 112 36, 112 24, 120 22", "M125 33 C 114 30, 114 22, 122 24", "M125 33 C 112 36, 112 24, 120 22"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 1.8 }} />
                </g>
                <circle cx="145" cy="21" r="0.9" fill="#1a1330" /><circle cx="149.4" cy="21" r="0.9" fill="#1a1330" />
              </motion.g>
            )}
          </svg>
          {done && <motion.span className="shoot" initial={{ x: "-30vw", y: "-12vh", opacity: 0 }} animate={{ x: "30vw", y: "14vh", opacity: [0, 1, 0] }} transition={{ duration: 1.1, ease: "easeIn" }} />}
          <div className="name" aria-hidden="true">{done && name.map((c, i) => <motion.span key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>{c === " " ? "\u00a0" : c}</motion.span>)}</div>
          {done && <motion.p className="sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 0.6 }}>for my psych baby</motion.p>}
          {done && <svg className="ridge" viewBox="0 0 400 50" fill="none"><motion.path d="M0 46 L52 26 L84 38 L140 8 L190 36 L226 22 L280 42 L330 16 L400 44" stroke="#e8c26b" strokeWidth="1.2" strokeLinejoin="round" strokeOpacity="0.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6, duration: 1.2, ease: "easeInOut" }} /></svg>}
          <button type="button" className="skip" onClick={() => setOpen(true)}>Skip</button>
        </motion.div>
      )}
    </Doors>
  );
}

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
  return (
    <>
      <Grain aria-hidden="true" />
      <Light ref={light} aria-hidden="true" />
      {show && (
        <Star viewBox="0 0 24 24" aria-hidden="true" style={{ x: sx, y: sy, scale: ss }}>
          <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" fill="#f6e3a6" />
        </Star>
      )}
      <Arrival />
    </>
  );
}
