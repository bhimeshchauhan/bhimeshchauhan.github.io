import React, { useEffect, useState } from "react";
import { Link } from "gatsby";
import { Helmet } from "react-helmet";
import styled, { createGlobalStyle } from "styled-components";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import { motion, MotionConfig, AnimatePresence } from "framer-motion";
import { ScrollBar } from "./motion";
import Polish from "./polish";
import Ambient from "./Ambient";
import { byId } from "./artworks";
import Heart from "./Heart";
import HeartLine from "./HeartLine";
import { HUB, hubPath, rooms, groups } from "./config";
import { sans, display, hand, Wrap, Icon } from "./ui";

// Scoped to the hub: these only exist while a hub page is on screen.
const HubStyle = createGlobalStyle`
  html { color-scheme: dark; scroll-behavior: smooth; background: #090c20; }
  body { background: #090c20; margin: 0; }
  /* Chrome's "automatically darken web content" only backs off a page once it sees the page
     actually respond to prefers-color-scheme: dark itself — the meta tag alone isn't enough
     for every Chrome version, so restate the same dark background here too. */
  @media (prefers-color-scheme: dark) {
    html, body { background: #090c20; }
  }
  .hub {
    --gold: #e8c26b; --gold2: #f6e3a6; --cream: #f6efdc; --muted: #dfe3f6; --rose: #f0aec3; --teal: #7ccdd3; --night: #070b1f;
    color: var(--cream); font-family: ${sans}; min-height: 100vh; position: relative;
    background: radial-gradient(1200px 600px at 85% -10%, rgba(232, 194, 107, 0.09), transparent 60%), radial-gradient(900px 500px at -10% 30%, rgba(80, 110, 220, 0.12), transparent 60%), #090c20;
    -webkit-font-smoothing: antialiased; overflow-x: clip;
  }
  .hub-dim { background: linear-gradient(180deg, rgba(4, 7, 26, 0.32), rgba(4, 7, 26, 0.2) 45%, rgba(4, 7, 26, 0.4)); inset: 0; pointer-events: none; position: fixed; z-index: 0; }
  .hub-scrim { position: relative; z-index: 0; }
  .hub-scrim::before { background: radial-gradient(closest-side, rgba(4, 7, 26, 0.74), rgba(4, 7, 26, 0.45) 62%, transparent); content: ""; filter: blur(5px); inset: -2.5rem -3.5rem; position: absolute; z-index: -1; }
  @media (max-width: 700px) { .hub-scrim::before { inset: -2rem -0.4rem; } }
  .hub *, .hub *::before, .hub *::after { box-sizing: border-box; }
  .hub a { color: inherit; }
  @keyframes hubshimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  .hub img:not([data-ok]) { animation: hubshimmer 1.6s linear infinite; background: linear-gradient(100deg, #10173f 30%, #1d2766 50%, #10173f 70%) 0 0 / 200% 100%; }
  @media (prefers-reduced-motion: reduce) { .hub img:not([data-ok]) { animation: none; } }
  .hub ::selection { background: rgba(232, 194, 107, 0.4); color: #fff; }
  .hub :focus-visible { outline: 2px solid var(--gold2); outline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

const Top = styled.header`
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  background: linear-gradient(180deg, rgba(7, 11, 31, 0.82), rgba(7, 11, 31, 0.55));
  border-bottom: 1px solid rgba(232, 194, 107, 0.18);
  position: sticky;
  top: 0;
  z-index: 20;
  .hub-bar { align-items: center; display: flex; gap: 2rem; min-height: 84px; transition: min-height 0.35s cubic-bezier(.22,1,.36,1); }
  &[data-small="true"] .hub-bar { min-height: 64px; }
  &[data-small="true"] .brand { font-size: 1.2rem; }
  .brand { transition: font-size 0.35s cubic-bezier(.22,1,.36,1); }
  .burger { background: none; border: 1px solid rgba(232, 194, 107, 0.4); border-radius: 999px; color: var(--gold2); cursor: pointer; display: none; font: inherit; font-size: 0.85rem; font-weight: 600; letter-spacing: 0.14em; margin-left: auto; min-height: 42px; padding: 0 1.1rem; text-transform: uppercase; }
  .brand {
    align-items: center; color: var(--gold2); display: inline-flex; flex: none; font-family: ${display}; font-size: 1.5rem; font-weight: 600; letter-spacing: 0.04em; text-decoration: none; white-space: nowrap;
    span { color: var(--rose); font-family: ${hand}; font-size: 1.3em; margin-left: 0.2rem; }
  }
  nav {
    align-items: center; background: rgba(255, 255, 255, 0.045); border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); border-radius: 999px; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05); display: flex; flex: none; gap: 0.2rem; margin-left: auto; padding: 0.22rem;
    > a, .grp > button {
      background: none; border: 0; border-radius: 999px; color: var(--muted); cursor: pointer; font: inherit; font-size: 0.95rem; font-weight: 500; letter-spacing: 0.01em; padding: 0.5rem 1.15rem; position: relative; text-decoration: none; transition: color 0.2s, background 0.2s; white-space: nowrap;
      &:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
      &[aria-current="page"], &[data-on="true"] { color: var(--gold2); }
      i { background: color-mix(in srgb, var(--gold) 20%, transparent); border-radius: 999px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 35%, transparent); inset: 0; position: absolute; }
      span { position: relative; }
      .car { display: inline-block; font-size: 0.7em; margin-left: 0.45em; opacity: 0.7; transition: transform 0.25s; }
    }
    .grp { position: relative; }
    .grp > button[aria-expanded="true"] .car { transform: rotate(180deg); }
  }
  .drop {
    background: linear-gradient(180deg, rgba(10, 15, 46, 0.97), rgba(7, 11, 31, 0.97)); border: 1px solid rgba(232, 194, 107, 0.3); border-radius: 16px; box-shadow: 0 30px 70px rgba(0, 0, 8, 0.65); min-width: 300px; padding: 0.5rem; position: absolute; right: 0; top: calc(100% + 6px); z-index: 30;
    a { align-items: baseline; border-radius: 10px; color: var(--cream); display: grid; gap: 0.1rem; grid-template-columns: 1fr; padding: 0.65rem 0.9rem; text-decoration: none; transition: background 0.2s; }
    a:hover, a:focus-visible { background: rgba(232, 194, 107, 0.12); }
    a[aria-current="page"] b { color: var(--gold2); font-style: italic; }
    b { font-family: ${display}; font-size: 1.25rem; font-weight: 600; }
    small { color: var(--muted); font-size: 0.82rem; line-height: 1.35; }
  }
  @media (max-width: 860px) { nav { display: none; } .burger { display: inline-flex; align-items: center; } .hub-bar { min-height: 64px; } }
`;


// Full-screen menu for small screens: big serif links over the painting of whichever room you touch.
const Overlay = styled(motion.div)`
  background: #070b1f; inset: 0; overflow-y: auto; position: fixed; z-index: 60;
  .bg { background-position: center; background-size: cover; inset: 0; opacity: 0.38; position: fixed; transition: background-image 0.4s; }
  .shade { background: linear-gradient(180deg, rgba(7, 11, 31, 0.6), rgba(7, 11, 31, 0.92)); inset: 0; position: fixed; }
  .in { padding: 1.4rem clamp(18px, 6vw, 40px) 3rem; position: relative; }
  .top { align-items: center; display: flex; justify-content: space-between; margin-bottom: 2rem; }
  .top button { background: none; border: 1px solid rgba(232, 194, 107, 0.4); border-radius: 999px; color: var(--gold2); cursor: pointer; font: inherit; font-size: 0.85rem; font-weight: 600; letter-spacing: 0.14em; min-height: 42px; padding: 0 1.1rem; text-transform: uppercase; }
  a.big { align-items: baseline; border-bottom: 1px solid rgba(232, 194, 107, 0.15); color: var(--cream); display: flex; font-family: ${display}; font-size: clamp(2rem, 9vw, 3.4rem); font-weight: 600; gap: 1rem; letter-spacing: -0.02em; line-height: 1.15; padding: 0.55rem 0; text-decoration: none; }
  a.big small { color: var(--gold); font-family: ${sans}; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.2em; min-width: 2.2rem; }
  a.big[aria-current="page"] { color: var(--gold2); font-style: italic; }
`;
function Menu({ current, onClose }) {
  const [hover, setHover] = useState(current && byId[(rooms.find((r) => r.key === current) || {}).art] ? (rooms.find((r) => r.key === current)).art : "starry");
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; };
  }, [onClose]);
  const all = [{ key: "home", path: "/", title: "Today", art: "starry" }, ...rooms];
  return (
    <Overlay initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }} role="dialog" aria-modal="true" aria-label="Menu">
      <div className="bg" style={{ backgroundImage: `url(${byId[hover].src})` }} /><div className="shade" />
      <div className="in">
        <div className="top"><span className="brand" style={{ color: "var(--gold2)", fontFamily: display, fontSize: "1.3rem", fontWeight: 600 }}>Ash, my star</span><button type="button" onClick={onClose}>Close</button></div>
        {all.map((r, i) => (
          <motion.div key={r.key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 + i * 0.02, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <Link className="big" to={hubPath(r.path)} aria-current={current === r.key ? "page" : undefined} onClick={onClose} onMouseEnter={() => setHover(r.art)} onFocus={() => setHover(r.art)}>
              <small>{String(i).padStart(2, "0")}</small>{r.title}
            </Link>
          </motion.div>
        ))}
      </div>
    </Overlay>
  );
}

// One group in the top bar: a button that opens a small panel of rooms (hover with a mouse, tap or press Enter otherwise).
function Group({ g, current }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);
  const list = g.rooms.map((k) => rooms.find((r) => r.key === k)).filter(Boolean);
  const on = list.some((r) => r.key === current);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away); window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc); };
  }, [open]);
  const fine = () => window.matchMedia && window.matchMedia("(hover: hover)").matches;
  return (
    <div className="grp" ref={ref} onMouseEnter={() => fine() && setOpen(true)} onMouseLeave={() => fine() && setOpen(false)}>
      <button type="button" data-on={on} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        {on && <motion.i layoutId="navpill" />}<span>{g.title}<span className="car" aria-hidden="true">▾</span></span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="drop" initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
            {list.map((r) => <Link key={r.key} to={hubPath(r.path)} aria-current={current === r.key ? "page" : undefined} onClick={() => setOpen(false)}><b>{r.title}</b><small>{r.blurb}</small></Link>)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const Main = styled.main`
  position: relative;
  z-index: 2;
`;

// Monet at the bottom: soft pads of colour floating like water lilies.
const Pond = styled.footer`
  margin-top: clamp(3rem, 8vw, 6rem);
  overflow: hidden;
  padding: clamp(3rem, 8vw, 5rem) 0 2.4rem;
  position: relative;
  text-align: center;
  z-index: 1;
  .lily { animation: bob 9s ease-in-out infinite; border-radius: 50%; filter: blur(34px); opacity: 0.5; position: absolute; }
  .l1 { background: #3f8fa0; height: 190px; left: -40px; top: 10px; width: 260px; }
  .l2 { animation-delay: -3s; background: #c58bb4; height: 150px; left: 38%; top: 40px; width: 220px; }
  .l3 { animation-delay: -6s; background: #6f78c8; height: 200px; right: -30px; top: 0; width: 280px; }
  @keyframes bob { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-12px) scale(1.06); } }
  @media (prefers-reduced-motion: reduce) { .lily { animation: none; } }
  .in { position: relative; }
  strong { color: var(--gold2); display: block; font-family: ${display}; font-size: 1.5rem; font-weight: 500; }
  p { color: var(--muted); font-size: 0.9rem; margin: 0.5rem auto 0; max-width: 34rem; }
  .paw { color: var(--rose); display: inline-block; margin-top: 0.8rem; opacity: 0.8; }
`;

export default function HubLayout({ title, description = "A little sky, just for you.", children, current, theme }) {
  const [small, setSmall] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const f = () => setSmall(window.scrollY > 40);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <MotionConfig reducedMotion="user"><div className="hub" style={theme ? { "--gold": theme.gold, "--gold2": theme.gold2, "--card": theme.card } : undefined}>
      <HubStyle />
      <Helmet htmlAttributes={{ lang: "en" }}>
        <title>{title ? `${title} · Ash, my star` : "Ash, my star"}</title>
        <meta name="description" content={description} />
        {/* This place is for one person: ask search engines and archives to stay away, and send no referrer from its links. */}
        <meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex" />
        <meta name="googlebot" content="noindex, nofollow, noarchive" />
        <meta name="referrer" content="no-referrer" />
        <meta name="theme-color" content="#070b1f" />
        {/* This page already designs for dark: without this, Chrome's "darken web content" can repaint the lighter
            paper/parchment elements and invert the ink, which is the opposite of what we built. */}
        <meta name="color-scheme" content="dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..600&family=Caveat:wght@500;700&family=Dancing+Script:wght@500;600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=DM+Sans:opsz,wght@9..40,400..700&family=Literata:ital,opsz,wght@0,7..72,400..600;1,7..72,400..600&family=Mrs+Saint+Delafield&family=Tangerine:wght@400;700&family=Marck+Script&family=Beau+Rivage&display=swap"
        />
      </Helmet>
      <ScrollBar />
      <Polish />
      {theme && theme.ambient ? <Ambient preset={theme.ambient} /> : null}
      <AnimatePresence>{menu && <Menu current={current} onClose={() => setMenu(false)} />}</AnimatePresence>
      <Top data-small={small}>
        <HeartLine />
        <Wrap style={{ maxWidth: 1600, padding: "0 clamp(18px, 4vw, 56px)" }}>
          <div className="hub-bar">
            <Link className="brand" to={hubPath("/")}>
              Ash, my star
            </Link>
            <nav aria-label="Rooms">
              <Link to={hubPath("/")} aria-current={current === "home" ? "page" : undefined}>{current === "home" && <motion.i layoutId="navpill" />}<span>Today</span></Link>
              <Link to={hubPath("/travel/")} aria-current={current === "travel" ? "page" : undefined}>{current === "travel" && <motion.i layoutId="navpill" />}<span>Travel</span></Link>
              {groups.map((g) => <Group key={g.key} g={g} current={current} />)}
            </nav>
            <button type="button" className="burger" aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)}>Menu</button>
          </div>
        </Wrap>
      </Top>
      <Main as={motion.main} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16, ease: "easeOut" }}>{children}</Main>
      <Pond>
        <span className="lily l1" /><span className="lily l2" /><span className="lily l3" />
        <div className="in">
          <strong>Made for you, Ash. With love</strong>
          <div style={{ margin: "0.7rem 0 0.2rem" }}><Heart size={44} /></div>
          <p>This little sky is just for you. It isn't listed anywhere, but anyone with the link can open it, so keep it between us.</p>
          <span className="paw"><Icon name="paw" size={22} /></span>
        </div>
      </Pond>
    </div></MotionConfig>
  );
}
