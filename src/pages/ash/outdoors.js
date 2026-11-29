import React, { useState } from "react";
import styled from "styled-components";
import { motion } from "framer-motion";
import Room from "../../hub/Room";
import { Tabs, Swap, Stagger, Item } from "../../hub/motion";
import { Checklist } from "../../hub/rooms/AfterDark";
import useLocal from "../../hub/useLocal";
import { Card, Grid, H3, Hand, GhostButton, Button } from "../../hub/ui";
import { Form, Disclose, Remove, uid } from "../../hub/edit";

// Ideas, not a guide: always check conditions, closures and any passes before you go.
const trails = [["Quarry Rock", "Deep Cove, North Vancouver"], ["Lynn Canyon", "North Vancouver"], ["Grouse Grind", "North Vancouver"], ["Stawamus Chief", "Squamish"], ["Garibaldi Lake", "Garibaldi Provincial Park (check day-pass rules)"]];
const lists = {
  hike: ["Water and snacks", "Rain shell and a warm layer", "Headlamp", "First-aid kit", "Charged phone and an offline map", "Tell someone the plan and your turnaround time", "Trail pass or permit, if needed"],
  ski: ["Lift ticket or pass", "Waterproof layers, gloves and helmet", "Goggles and sunscreen", "Boots and skis rented or packed", "Water and snacks", "Check the snow report and road conditions"]
};
// Contour lines like a topographic map behind the trails, and a trail that draws itself up to a summit flag.
const topoSvg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="700" viewBox="0 0 900 700"><defs><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".006" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="70"/></filter></defs><g filter="url(#w)" fill="none" stroke="#e8c26b" stroke-width="1.2">${Array.from({ length: 16 }, (_, i) => `<ellipse cx="320" cy="300" rx="${40 + i * 38}" ry="${26 + i * 27}"/>`).join("")}${Array.from({ length: 9 }, (_, i) => `<ellipse cx="760" cy="520" rx="${30 + i * 36}" ry="${22 + i * 26}"/>`).join("")}</g></svg>`);
const Topo = styled.div`
  background: url("data:image/svg+xml,${topoSvg}") center / 900px auto repeat; position: relative;
  &::before { background: linear-gradient(180deg, rgba(8, 12, 36, 0.78), rgba(8, 12, 36, 0.4) 50%, rgba(8, 12, 36, 0.78)); content: ""; inset: 0; pointer-events: none; position: absolute; }
  > * { position: relative; }
  .trail { display: block; height: auto; margin: 0 0 1.6rem; max-width: 100%; width: 100%; }
`;
function Trail() {
  return (
    <svg className="trail" viewBox="0 -20 900 140" fill="none" aria-hidden="true">
      <motion.path d="M10 104 C 120 100, 160 40, 260 66 S 400 108, 480 70 S 620 20, 700 44 S 800 24, 860 22" stroke="#e8c26b" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 9" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 3, ease: "easeInOut" }} />
      <motion.g initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 2.6, duration: 0.6 }}>
        <path d="M860 22 V-6" stroke="#f6e3a6" strokeWidth="2" /><path d="M860 -6 l22 7 -22 7z" fill="#f0aec3" />
      </motion.g>
      <circle cx="10" cy="104" r="5" fill="#f6e3a6" />
    </svg>
  );
}

function Checks({ id, items }) {
  const [done, setDone] = useLocal(`ash-hub-check-${id}`, {});
  const left = items.filter((i) => !done[i]).length;
  return (
    <>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.4rem" }}>
        {items.map((i) => (
          <li key={i}><label style={{ alignItems: "center", display: "flex", gap: "0.7rem", minHeight: 40, cursor: "pointer", opacity: done[i] ? 0.5 : 1 }}>
            <input type="checkbox" style={{ accentColor: "#e8c26b", height: 20, width: 20 }} checked={!!done[i]} onChange={() => setDone((d) => ({ ...d, [i]: !d[i] }))} />{i}</label></li>
        ))}
      </ul>
      <p style={{ marginTop: "0.8rem" }}>{left === 0 ? "All packed. Go! 🥾" : `${left} left`} <GhostButton type="button" style={{ marginLeft: "0.6rem" }} onClick={() => setDone({})}>Reset</GhostButton></p>
    </>
  );
}

export default function Outdoors() {
  const [tab, setTab] = useState("trails");
  const [mine, setMine] = useLocal("ash-hub-my-trails-v1", []);
  const [f, setF] = useState({ n: "", w: "" });
  const all = [...trails.map(([n, w]) => ({ n, w })), ...mine.map((m) => ({ ...m, mine: true }))];
  const save = (close) => (e) => { e.preventDefault(); if (!f.n.trim()) return; setMine((l) => [...l, { id: uid(), n: f.n.trim(), w: f.w.trim() }]); setF({ n: "", w: "" }); close(); };
  return (
    <Room roomKey="outdoors" art="cypress" kicker="Outdoors" title="Out there" lede="Trails to try, checklists so you can just go, and a wishlist for the big ones.">
      <Tabs tabs={[["trails", "Trails"], ["lists", "Checklists"], ["wish", "Wishlist"]]} value={tab} onChange={setTab} id="out" />
      <Topo>
      <Trail />
      <Swap k={tab}>
        {tab === "trails" && (
          <Stagger><Grid cols={2}>{all.map(({ n, w, id, mine: own }) => (
            <Item key={id || n}><Card><H3>{n}</H3><p>{w}</p><p><a href={`https://www.google.com/search?q=${encodeURIComponent(`${n} trail conditions`)}`} target="_blank" rel="noopener noreferrer">Check conditions ↗</a>{own ? <> {" "}<Remove type="button" aria-label={`Remove ${n}`} onClick={() => setMine((l) => l.filter((x) => x.id !== id))}>✕</Remove></> : null}</p></Card></Item>
          ))}</Grid>
            <Disclose label="Add a trail">
              {(close) => (
                <Form onSubmit={save(close)}>
                  <input aria-label="Trail name" placeholder="Trail or place" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} />
                  <input aria-label="Where" placeholder="Where is it? (optional)" value={f.w} onChange={(e) => setF({ ...f, w: e.target.value })} />
                  <Button type="submit">Add it</Button>
                </Form>
              )}
            </Disclose></Stagger>
        )}
        {tab === "lists" && (
          <Stagger><Grid cols={2}>
            <Item><Card><H3>Day hike</H3><Checks id="hike" items={lists.hike} /></Card></Item>
            <Item><Card><H3>Ski day</H3><Checks id="ski" items={lists.ski} /></Card></Item>
          </Grid></Stagger>
        )}
        {tab === "wish" && <Card><H3>The wishlist</H3><p>Hikes, ski hills, weekends away. <Hand>Add the ones you dream about.</Hand></p><Checklist storeKey="ash-hub-wish-v1" seed={[]} placeholder="Add a place or trail…" empty="Nothing yet. Where to first?" /></Card>}
      </Swap>
      </Topo>
    </Room>
  );
}
