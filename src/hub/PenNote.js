import React, { useEffect, useLayoutEffect, useRef } from "react";
import styled from "styled-components";

// A note written by a pen: Vara draws each letter of the Satisfy script as real strokes, in the order and direction a hand would.
// When the pen finishes, the finished handwriting is remembered (window.__penLast), so the next page shows that very same ink
// instantly with no redraw: the hand-off between pages is one continuous moment. (Satisfy draws a capital "I" like a "J", so
// the notes in config.js avoid it.) The font lives in static/ash/fonts.
const FONT = "/ash/fonts/SatisfySL.json";
// Vara sizes its drawing area to the lines of text, which clips the tall tops of capitals and ascenders (and the tails of g, y, p).
// Let the ink show past the box, and leave room above and below it.
const Box = styled.div`
  filter: drop-shadow(0 0 12px ${(p) => p.$c}77); margin: 0 auto; max-width: min(92vw, 1180px); min-height: 9rem; padding: 2.4rem 0 2rem; width: 100%;
  svg { overflow: visible !important; }
`;

export default function PenNote({ text, color = "#f6e3a6", ms = 3400, delay = 0, onDone }) {
  const box = useRef(null);
  const cached = useRef(false);
  const done = useRef(onDone); done.current = onDone;

  // If the previous page just finished writing this very note, show its finished ink straight away (before the first paint).
  useLayoutEffect(() => {
    const el = box.current; const c = typeof window !== "undefined" ? window.__penLast : null;
    if (el && c && c.text === text && c.html) { el.innerHTML = c.html; cached.current = true; if (done.current) setTimeout(() => done.current && done.current(true), 0); }
  }, []); // eslint-disable-line

  useEffect(() => {
    const el = box.current; if (!el || !text || cached.current) return undefined;
    let dead = false; let timer = 0; let fallback = 0;
    el.innerHTML = "";
    const id = `pen-${Math.random().toString(36).slice(2)}`; el.id = id;
    const finish = () => {
      if (dead) return; clearTimeout(fallback);
      try { window.__penLast = { text, html: el.innerHTML }; } catch (e) { /* ignore */ }
      if (done.current) done.current(false);
    };
    import("vara").then((m) => {
      if (dead) return;
      const Vara = m.default || m;
      const w = el.clientWidth || 600;
      const size = w < 480 ? 30 : w < 760 ? 42 : w < 1100 ? 54 : 64;
      timer = setTimeout(() => {
        if (dead) return;
        try {
          const v = new Vara(`#${id}`, FONT, [{ text, fontSize: size, strokeWidth: 2.4, color, duration: ms, textAlign: "center", lineHeight: size * 1.4, letterSpacing: -5 }], { fontSize: size });
          v.animationEnd(() => setTimeout(finish, 250));
          fallback = setTimeout(finish, ms + delay + 2500); // never leave the doors waiting on a pen that can't finish
        } catch (e) { finish(); }
      }, delay);
    }).catch(() => finish());
    return () => { dead = true; clearTimeout(timer); clearTimeout(fallback); el.innerHTML = ""; };
  }, [text, color, ms, delay]);
  return <Box ref={box} $c={color} aria-label={text} role="img" />;
}
