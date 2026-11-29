import React, { useRef, useState } from "react";
import styled from "styled-components";
import { motion, useDragControls, useMotionValue, AnimatePresence } from "framer-motion";
import useLocal from "./useLocal";
import { artworks } from "./artworks";
import { PhotoInput, uid } from "./edit";
import { GhostButton, hand, display } from "./ui";

// A pinboard that is entirely hers: drag notes, photos, paintings and stickers anywhere, write on them, turn them, remove them.
// It remembers the arrangement on this device. Photos she adds are shrunk and stored here too, never uploaded.
const NOTE_COLORS = ["#f6e3a6", "#f4b6c8", "#bfe3e6", "#f1ead6"];
const STICKERS = ["♥", "★", "☾", "✿", "🐈", "🥾", "🎻", "🥊", "🎨", "📖", "⛰️", "🕯️"];
const STICK_COLOR = { "♥": "#ff7fa6", "★": "#ffd76a", "☾": "#f6efdc", "✿": "#ffb0c8" };
const seed = [
  { id: "s1", type: "note", x: 40, y: 40, rot: -4, z: 1, color: "#f6e3a6", text: "This board is yours. Drag me. Pin anything." },
  { id: "s2", type: "art", x: 300, y: 70, rot: 3, z: 2, src: "/ash/art/starry.jpg", text: "The Starry Night" },
  { id: "s3", type: "sticker", x: 560, y: 40, rot: 8, z: 3, text: "♥" }
];

const Board = styled.div`
  background:
    radial-gradient(circle, rgba(232, 194, 107, 0.16) 1px, transparent 1.5px) 0 0 / 28px 28px,
    radial-gradient(ellipse at 30% 0%, rgba(60, 70, 150, 0.35), transparent 60%),
    linear-gradient(180deg, rgba(10, 14, 40, 0.8), rgba(7, 10, 30, 0.85));
  border: 1px solid rgba(232, 194, 107, 0.3); border-radius: 14px; box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.55), 0 30px 80px rgba(0, 0, 8, 0.5);
  height: clamp(560px, 78vh, 900px); overflow: hidden; position: relative; touch-action: pan-y;
  .empty { color: rgba(246, 239, 220, 0.5); font-family: ${hand}; font-size: 1.8rem; inset: 0; margin: 0; padding-top: 22%; pointer-events: none; position: absolute; text-align: center; }
`;
const Bar = styled.div`
  align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem;
  .stk { background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(232, 194, 107, 0.3); border-radius: 999px; color: var(--cream); cursor: pointer; font-size: 1.1rem; height: 42px; width: 42px; }
  .stk:hover { background: rgba(232, 194, 107, 0.2); }
  .sep { background: rgba(232, 194, 107, 0.3); height: 28px; width: 1px; }
`;
const Pop = styled(motion.div)`
  background: rgba(8, 11, 32, 0.96); border: 1px solid rgba(232, 194, 107, 0.4); border-radius: 14px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6); display: grid; gap: 0.5rem; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); margin-bottom: 1rem; padding: 0.7rem;
  button { background: none; border: 0; cursor: pointer; padding: 0; }
  img { aspect-ratio: 1; border: 2px solid transparent; border-radius: 8px; display: block; object-fit: cover; width: 100%; }
  button:hover img { border-color: var(--gold); }
`;

const Item = styled(motion.div)`
  cursor: grab; left: 0; position: absolute; top: 0; touch-action: none; user-select: none;
  &:active { cursor: grabbing; }
  .tools { display: flex; gap: 4px; opacity: 0; position: absolute; right: -6px; top: -14px; transition: opacity 0.2s; z-index: 5; }
  &:hover .tools, &:focus-within .tools { opacity: 1; }
  @media (hover: none) { .tools { opacity: 1; } }
  .tools button { background: rgba(8, 11, 32, 0.9); border: 1px solid rgba(232, 194, 107, 0.5); border-radius: 999px; color: var(--gold2); cursor: pointer; font-size: 0.8rem; height: 26px; line-height: 1; width: 26px; }
  .tools button:hover { background: rgba(176, 38, 46, 0.9); color: #fff; }
  .note { box-shadow: 0 14px 28px rgba(0, 0, 0, 0.5); color: #2a2218; padding: 1.4rem 0.9rem 0.8rem; position: relative; width: 190px; }
  .note::before { background: rgba(255, 255, 255, 0.45); content: ""; height: 18px; left: 50%; margin-left: -28px; position: absolute; top: -8px; transform: rotate(-2deg); width: 56px; }
  .note textarea { background: none; border: 0; color: inherit; cursor: text; font-family: ${hand}; font-size: 1.45rem; line-height: 1.1; min-height: 120px; outline: none; resize: none; width: 100%; }
  .dots { display: flex; gap: 5px; margin-top: 0.3rem; }
  .dots i { border: 1px solid rgba(0, 0, 0, 0.3); border-radius: 50%; cursor: pointer; height: 14px; width: 14px; }
  .pol { background: #fbf7ee; box-shadow: 0 14px 28px rgba(0, 0, 0, 0.55); color: #2a2218; padding: 0.55rem 0.55rem 0.3rem; width: 190px; }
  .pol img { aspect-ratio: 1; display: block; filter: sepia(0.15); object-fit: cover; pointer-events: none; width: 100%; }
  .pol input { background: none; border: 0; color: inherit; cursor: text; font-family: ${hand}; font-size: 1.3rem; outline: none; padding: 0.35rem 0.1rem; text-align: center; width: 100%; }
  .frame { background: linear-gradient(135deg, #f6e3a6, #a8782a 45%, #f3d98c 70%, #9a6d22); box-shadow: 0 14px 28px rgba(0, 0, 0, 0.6); padding: 6px; width: 200px; }
  .frame img { border: 8px solid #efe6d0; display: block; pointer-events: none; width: 100%; }
  .stick { filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.5)); font-size: 4.4rem; line-height: 1; }
`;

function Pin({ it, bounds, front, patch, remove }) {
  const x = useMotionValue(it.x); const y = useMotionValue(it.y);
  const controls = useDragControls();
  return (
    <Item
      style={{ x, y, zIndex: it.z }} initial={{ opacity: 0, scale: 0.7, rotate: it.rot }} animate={{ opacity: 1, scale: 1, rotate: it.rot }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}
      drag dragListener={false} dragControls={controls} dragConstraints={bounds} dragElastic={0.05} dragMomentum={false}
      whileDrag={{ scale: 1.05, boxShadow: "0 30px 50px rgba(0,0,0,.5)" }}
      onPointerDown={(e) => { if (e.target.closest("textarea, input, button, .dots")) return; front(it.id); controls.start(e); }}
      onDragEnd={() => patch(it.id, { x: x.get(), y: y.get() })}
    >
      <div className="tools">
        <button type="button" aria-label="Turn it" onClick={() => patch(it.id, { rot: it.rot + 8 })}>↻</button>
        <button type="button" aria-label="Remove it" onClick={() => remove(it.id)}>✕</button>
      </div>
      {it.type === "note" && (
        <div className="note" style={{ background: it.color }}>
          <textarea aria-label="Note" value={it.text} placeholder="Write something…" onChange={(e) => patch(it.id, { text: e.target.value })} />
          <div className="dots">{NOTE_COLORS.map((c) => <i key={c} role="button" aria-label="Change colour" tabIndex={0} style={{ background: c }} onClick={() => patch(it.id, { color: c })} onKeyDown={(e) => e.key === "Enter" && patch(it.id, { color: c })} />)}</div>
        </div>
      )}
      {it.type === "photo" && <div className="pol"><img src={it.src} alt={it.text || "A photo"} /><input aria-label="Caption" value={it.text} placeholder="caption" onChange={(e) => patch(it.id, { text: e.target.value })} /></div>}
      {it.type === "art" && <div className="frame"><img src={it.src} alt={it.text} /></div>}
      {it.type === "sticker" && <div className="stick" aria-hidden="true" style={{ color: STICK_COLOR[it.text] }}>{it.text}</div>}
    </Item>
  );
}

export default function Studio() {
  const [items, setItems] = useLocal("ash-hub-studio-v1", seed);
  const [pick, setPick] = useState(false);
  const bounds = useRef(null);
  const topZ = () => items.reduce((m, i) => Math.max(m, i.z || 0), 0) + 1;
  const spot = () => ({ x: 30 + Math.round(Math.random() * 260), y: 30 + Math.round(Math.random() * 220), rot: Math.round(Math.random() * 14 - 7), z: topZ() });
  const add = (o) => setItems((l) => [...l, { id: uid(), ...spot(), ...o }]);
  const patch = (id, o) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...o } : i)));
  const remove = (id) => setItems((l) => l.filter((i) => i.id !== id));
  const front = (id) => setItems((l) => { const z = l.reduce((m, i) => Math.max(m, i.z || 0), 0) + 1; return l.map((i) => (i.id === id ? { ...i, z } : i)); });
  return (
    <>
      <Bar>
        <GhostButton type="button" onClick={() => add({ type: "note", color: NOTE_COLORS[Math.floor(Math.random() * 4)], text: "" })}>+ Note</GhostButton>
        <PhotoInput label="+ Photo" onPhoto={(src) => add({ type: "photo", src, text: "" })} />
        <GhostButton type="button" aria-expanded={pick} onClick={() => setPick((p) => !p)}>+ Painting</GhostButton>
        <span className="sep" aria-hidden="true" />
        {STICKERS.map((s) => <button key={s} type="button" className="stk" aria-label={`Add ${s}`} onClick={() => add({ type: "sticker", text: s })}>{s}</button>)}
        <span className="sep" aria-hidden="true" />
        <GhostButton type="button" onClick={() => setItems((l) => l.map((i) => ({ ...i, ...spot(), z: i.z })))}>Shuffle</GhostButton>
        <GhostButton type="button" disabled={!items.length} onClick={() => { if (window.confirm("Clear the whole board?")) setItems([]); }}>Clear</GhostButton>
      </Bar>
      <AnimatePresence>
        {pick && (
          <Pop initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {artworks.map((a) => <button key={a.id} type="button" title={a.title} onClick={() => { add({ type: "art", src: a.src, text: a.title }); setPick(false); }}><img src={a.src} alt={a.title} /></button>)}
          </Pop>
        )}
      </AnimatePresence>
      <Board ref={bounds}>
        {!items.length && <p className="empty">An empty board. Pin something.</p>}
        <AnimatePresence>{items.map((it) => <Pin key={it.id} it={it} bounds={bounds} front={front} patch={patch} remove={remove} />)}</AnimatePresence>
      </Board>
      <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: "0.8rem" }}>Drag anything. Hover to turn or remove it. Saved on this device only. <span style={{ fontFamily: display }} /></p>
    </>
  );
}
