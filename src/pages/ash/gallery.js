import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { motion, AnimatePresence } from "framer-motion";
import Room from "../../hub/Room";
import { Tabs, Swap } from "../../hub/motion";
import { artworks } from "../../hub/artworks";
import { art as mine } from "../../hub/data/art";
import { display, Hand, Card, H3, Button } from "../../hub/ui";
import useLocal from "../../hub/useLocal";
import { Form, Disclose, Remove, PhotoInput, uid } from "../../hub/edit";

const Chips = styled.div`display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0 0 1.2rem; button { background: transparent; border: 1px solid rgba(232,194,107,.4); border-radius: 999px; color: var(--gold2); cursor: pointer; font: inherit; font-size: .88rem; font-weight: 600; min-height: 40px; padding: 0 1rem; } button[aria-pressed="true"] { background: var(--gold); color: #14122a; }`;
// A museum wall: warm plaster, a spotlight over each gilded frame, and a small wall label underneath.
const Wall = styled.div`
  background: radial-gradient(ellipse at 50% 0%, rgba(60, 46, 36, 0.55), transparent 70%), linear-gradient(180deg, rgba(26, 20, 24, 0.82), rgba(16, 13, 22, 0.88));
  border-radius: 6px; box-shadow: inset 0 0 120px rgba(0, 0, 0, 0.55), 0 30px 80px rgba(0, 0, 0, 0.5); padding: clamp(1.6rem, 5vw, 3.4rem) clamp(1rem, 4vw, 3rem) clamp(1rem, 3vw, 2rem);
  position: relative;
  &::after { background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.5)); bottom: 0; content: ""; height: 14px; left: 0; pointer-events: none; position: absolute; right: 0; }
`;
const Tile = styled(motion.figure)`
  cursor: zoom-in; margin: 0; position: relative;
  &::before { background: radial-gradient(ellipse at 50% 0%, rgba(255, 236, 190, 0.3), transparent 68%); content: ""; height: 150px; left: -12%; opacity: 0.5; pointer-events: none; position: absolute; right: -12%; top: -70px; transition: opacity 0.5s; z-index: 0; }
  &:hover::before { opacity: 1; }
  .frame { background: linear-gradient(135deg, #f6e3a6, #a8782a 45%, #f3d98c 70%, #9a6d22); box-shadow: 0 18px 38px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(255, 240, 190, 0.5); padding: 9px; position: relative; z-index: 1; }
  .frame img { background-color: #10173f; border: clamp(8px, 1.6vw, 14px) solid #efe6d0; box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.35); display: block; width: 100%; }
  figcaption { background: #efe8d6; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45); color: #2a2218; margin: 1rem auto 0; max-width: 88%; padding: 0.7rem 0.9rem 0.8rem; position: relative; z-index: 1; }
  span { color: #8a6d2c; font-size: 0.62rem; font-weight: 700; letter-spacing: 0.18em; }
  b { display: block; font-family: ${display}; font-size: 1.05rem; font-style: italic; font-weight: 500; line-height: 1.2; margin-top: 0.15rem; }
  p { color: #5a4c33; font-size: 0.78rem; line-height: 1.45; margin: 0.4rem 0 0; }
`;
const Cols = styled.div`columns: 3 260px; column-gap: clamp(1.4rem, 3vw, 2.4rem); > * { break-inside: avoid; margin-bottom: clamp(1.8rem, 4vw, 3rem); }`;
const Box = styled(motion.div)`align-items: center; background: rgba(3,5,18,.94); display: flex; inset: 0; justify-content: center; padding: 1rem; position: fixed; z-index: 60; figure { margin: 0; max-width: min(94vw, 980px); text-align: center; } img { border-radius: 10px; max-height: 76vh; max-width: 100%; } figcaption { color: var(--cream); margin-top: .8rem; line-height: 1.5; } a { color: var(--gold2); }`;

const groups = [["all", "All"], ["Vincent van Gogh", "Van Gogh"], ["Claude Monet", "Monet"], ["Gustav Klimt", "Klimt"], ["other", "More"]];

export default function Gallery() {
  const [tab, setTab] = useState("love");
  const [f, setF] = useState("all");
  const [open, setOpen] = useState(null);
  const [hers, setHers] = useLocal("ash-hub-my-art-v1", []);
  const [nf, setNf] = useState({ title: "", note: "", src: "" });
  const save = (close) => (e) => { e.preventDefault(); if (!nf.src) return; setHers((l) => [{ id: uid(), ...nf, title: nf.title.trim() || "Untitled" }, ...l]); setNf({ title: "", note: "", src: "" }); close(); };
  useEffect(() => { if (!open) return undefined; const k = (e) => e.key === "Escape" && setOpen(null); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const known = groups.map((g) => g[0]);
  const shown = artworks.filter((a) => f === "all" || a.artist === f || (f === "other" && !known.includes(a.artist)));
  return (
    <Room roomKey="gallery" art="starry" kicker="Gallery" title="Art for Ash" lede="Free to look at, and each one picked with her in mind.">
      <Tabs tabs={[["love", "Chosen for her"], ["made", "Made for her"], ["hers", "Hers"]]} value={tab} onChange={setTab} id="gal" />
      <Swap k={tab}>
        {tab === "love" ? (
          <>
            <Chips>{groups.map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</Chips>
            <Wall><Cols>
              <AnimatePresence mode="popLayout">
                {shown.map((a) => (
                  <Tile key={a.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} onClick={() => setOpen(a)}>
                    <div className="frame"><motion.img layoutId={`img-${a.id}`} src={a.src} alt={`${a.title} by ${a.artist}`} loading="lazy" /></div>
                    <figcaption><span>{a.artist.toUpperCase()} · {a.year}</span><b>{a.title}</b><p>{a.why}</p></figcaption>
                  </Tile>
                ))}
              </AnimatePresence>
            </Cols></Wall>
          </>
        ) : mine.length ? (
          <Wall><Cols>{mine.map((a) => <Tile key={a.src} whileHover={{ y: -4 }}><div className="frame"><img src={a.src} alt={a.title} loading="lazy" onError={(e) => { const f = e.currentTarget.closest("figure"); if (f) f.style.display = "none"; }} /></div><figcaption><b>{a.title}</b><p>{a.note}{a.year ? ` · ${a.year}` : ""}</p></figcaption></Tile>)}</Cols></Wall>
        ) : (
          <Card><H3>Coming soon</H3><p>Real paintings and drawings, made just for her, will hang here. <Hand>Work in progress.</Hand></p></Card>
        )}
        {tab === "hers" && (
          <>
            {hers.length ? (
              <Wall><Cols>{hers.map((a) => <Tile key={a.id} whileHover={{ y: -4 }}><div className="frame"><img src={a.src} alt={a.title} /></div><figcaption><b>{a.title}</b>{a.note ? <p>{a.note}</p> : null}<p><Remove type="button" aria-label={`Remove ${a.title}`} onClick={() => setHers((l) => l.filter((x) => x.id !== a.id))}>✕</Remove></p></figcaption></Tile>)}</Cols></Wall>
            ) : <Card><H3>Your wall</H3><p>Photos of your own paintings and drawings hang here, framed. <Hand>Add the first one.</Hand></p></Card>}
            <Disclose label="Hang something">
              {(close) => (
                <Form onSubmit={save(close)}>
                  {nf.src ? <img src={nf.src} alt="Preview" style={{ borderRadius: 10, maxHeight: 180, objectFit: "cover", width: "auto" }} /> : null}
                  <PhotoInput label={nf.src ? "Change photo" : "Choose a photo"} onPhoto={(src) => setNf((x) => ({ ...x, src }))} />
                  <input aria-label="Title" placeholder="Title" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
                  <input aria-label="A note" placeholder="A note (optional)" value={nf.note} onChange={(e) => setNf({ ...nf, note: e.target.value })} />
                  <Button type="submit" disabled={!nf.src}>Hang it</Button>
                </Form>
              )}
            </Disclose>
          </>
        )}
      </Swap>
      <AnimatePresence>
        {open && (
          <Box initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={open.title}>
            <figure onClick={(e) => e.stopPropagation()}>
              <motion.img layoutId={`img-${open.id}`} src={open.src} alt={open.title} />
              <figcaption><b>{open.title}</b>, {open.artist}, {open.year}<br />{open.museum} · <a href={open.page} target="_blank" rel="noopener noreferrer">public domain ↗</a> · press Esc to close</figcaption>
            </figure>
          </Box>
        )}
      </AnimatePresence>
    </Room>
  );
}
