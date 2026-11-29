import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { motion } from "framer-motion";
import Room from "../../hub/Room";
import Books from "../../hub/rooms/Books";
import { Rule } from "../../hub/ui";
import AfterDark, { films } from "../../hub/rooms/AfterDark";
import useLocal from "../../hub/useLocal";
import { Card, Button, H3, Hand } from "../../hub/ui";

// Tonight's pick is a slot-machine reel: the titles flicker past, slow down, and the dark chooses.
const Reel = styled.div`
  align-items: center; background: linear-gradient(180deg, #05060f, #0d0f24 50%, #05060f); border: 2px solid #e8c26b; border-radius: 12px; box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.9), 0 0 30px rgba(232, 194, 107, 0.18); display: flex; justify-content: center; margin: 0.8rem auto 1.1rem; max-width: 460px; min-height: 92px; overflow: hidden; padding: 0.6rem 1rem; position: relative;
  &::before, &::after { content: ""; height: 30%; left: 0; pointer-events: none; position: absolute; right: 0; z-index: 2; }
  &::before { background: linear-gradient(180deg, rgba(5, 6, 15, 0.95), transparent); top: 0; }
  &::after { background: linear-gradient(0deg, rgba(5, 6, 15, 0.95), transparent); bottom: 0; }
  .t { color: #f6e3a6; font-family: "Bodoni Moda", Georgia, serif; font-size: clamp(1.4rem, 5vw, 2.1rem); font-weight: 600; line-height: 1.1; text-align: center; }
  .t.spin { filter: blur(1.2px); }
`;
function Tonight() {
  const [items] = useLocal("ash-hub-films-v1", films.map(([t, y]) => ({ t, y, done: false })));
  const [shown, setShown] = useState(null);
  const [spin, setSpin] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const roll = () => {
    const pool = items.filter((i) => !i.done);
    if (!pool.length) { setShown({ t: "Everything's watched. Add something terrifying." }); return; }
    const final = pool[Math.floor(Math.random() * pool.length)];
    setSpin(true);
    let n = 0; const total = 20;
    const step = () => {
      n += 1;
      if (n >= total) { setShown(final); setSpin(false); return; }
      setShown(pool[Math.floor(Math.random() * pool.length)]);
      timer.current = setTimeout(step, 55 + (n / total) ** 2.4 * 360);
    };
    step();
  };
  return (
    <Card style={{ marginBottom: "1.4rem", textAlign: "center" }}>
      <H3>Tonight's pick</H3>
      <p>Can't decide? Let the dark choose. <Hand>No take-backs.</Hand></p>
      <Reel aria-live="polite"><motion.div key={shown ? shown.t + String(spin) : "x"} className={`t${spin ? " spin" : ""}`} initial={{ y: spin ? -16 : 10, opacity: spin ? 0.6 : 0, scale: spin ? 1 : 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ duration: spin ? 0.08 : 0.5, type: spin ? "tween" : "spring", stiffness: 260, damping: 16 }}>{shown ? shown.t : "· · ·"}</motion.div></Reel>
      <Button type="button" onClick={roll} disabled={spin}>{spin ? "Choosing…" : shown ? "Pick again 🎲" : "Pick for me 🎲"}</Button>
    </Card>
  );
}

export default function WatchRead() {
  return (
    <Room roomKey="watch" art="nightmare" kicker="Watch & Read" title="Scary movies, good books" lede="Your lists, and a pick for tonight. Lights out is one button away.">
      <Tonight />
      <Books />
      <Rule />
      <AfterDark />
    </Room>
  );
}
