import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { hand, sans } from "../ui";

// An alternative backdrop to the map: slow, drifting pictures of the place with a caption for each. Two layers crossfade;
// each picture has a gentle zoom-and-pan. Only the current and the next picture are loaded. Respects reduced-motion.
const S = styled.div`
  background: #0b0d14; inset: 0; opacity: 0; overflow: hidden; pointer-events: none; position: fixed; transition: opacity .9s; z-index: -1;
  &.on { opacity: 1; }
  .layer { background-position: center; background-size: cover; inset: 0; opacity: 0; position: absolute; transition: opacity 1.6s ease; }
  .layer.show { opacity: 1; animation: drift 12s ease-out both; }
  .layer.show.alt { animation-name: drift2; }
  @keyframes drift { from { transform: scale(1.02) translate(0, 0); } to { transform: scale(1.14) translate(-1.5%, -1%); } }
  @keyframes drift2 { from { transform: scale(1.14) translate(1.5%, 1%); } to { transform: scale(1.02) translate(0, 0); } }
  @media (prefers-reduced-motion: reduce) { .layer { transition: none; } .layer.show { animation: none; } }
  .veil { background: linear-gradient(180deg, rgba(8,8,16,.45), rgba(8,8,16,.25) 40%, rgba(8,8,16,.6)); inset: 0; position: absolute; }
  .cap { bottom: 1.4rem; color: #fffdf8; left: clamp(1rem, 4vw, 3rem); max-width: max(0px, calc((100vw - 1060px) / 2 - 2.5rem)); overflow: hidden; position: absolute; text-shadow: 0 2px 18px rgba(0,0,0,.8); transition: opacity .8s; }
  .cap b { display: block; font-family: ${hand}; font-size: clamp(1.6rem, 3.4vw, 2.4rem); line-height: 1.1; }
  .cap span { font: .9rem ${sans}; opacity: .85; }
  .by { bottom: .5rem; color: rgba(255,255,255,.6); font: .65rem ${sans}; position: absolute; right: .8rem; }
`;

export default function Slides({ items, on }) {
  const [i, setI] = useState(0), [front, setFront] = useState(0), [layers, setLayers] = useState([items[0]?.src, null]), t = useRef();
  const n = items.length;
  useEffect(() => {
    if (!on || n < 2) return;
    const step = () => {
      if (document.hidden) return;
      setI((cur) => {
        const nx = (cur + 1) % n, back = 1 - front;
        setLayers((l) => { const c = [...l]; c[back] = items[nx].src; return c; });
        setFront(back);
        const pre = new Image(); pre.src = items[(nx + 1) % n].src; // load the one after, ahead of time
        return nx;
      });
    };
    t.current = setInterval(step, 8000);
    return () => clearInterval(t.current);
  }, [on, n, front]); // eslint-disable-line
  const cur = items[i];
  if (!cur) return null;
  return (
    <S className={on ? "on" : ""} aria-hidden="true">
      {[0, 1].map((k) => <div key={k} className={`layer ${front === k ? "show" : ""} ${i % 2 ? "alt" : ""}`} style={layers[k] ? { backgroundImage: `url(${layers[k]})` } : null} />)}
      <div className="veil" />
      <div className="cap" key={i}><b>{cur.title}</b>{cur.note ? <span>{cur.note}</span> : null}</div>
      {cur.credit ? <span className="by">{cur.credit}</span> : null}
    </S>
  );
}
