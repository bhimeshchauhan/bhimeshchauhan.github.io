import React, { useState } from "react";
import styled from "styled-components";
import Room from "../../hub/Room";
import { useRaga, RagaCard, RagaPanel } from "../../hub/RagaNow";
import { Tabs, Swap, Stagger, Item } from "../../hub/motion";
import { slots, search } from "../../hub/data/ragas";
import { playlistUrl, artists } from "../../hub/data/music";
import { Card, Grid, H3, Hand, Button, display } from "../../hub/ui";
import RecordPlayer from "../../hub/RecordPlayer";
import useLocal from "../../hub/useLocal";
import { Form, Disclose, Remove, uid } from "../../hub/edit";

const Row = styled.div`
  align-items: center; background: rgba(255, 255, 255, 0.04); border-radius: 12px; display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; justify-content: space-between; padding: 0.7rem 0.9rem;
  b { font-family: ${display}; font-size: 1.25rem; font-weight: 600; } small { color: var(--muted); margin-left: 0.5rem; } a { color: var(--gold2); font-size: 0.88rem; font-weight: 600; }
`;
// A record that turns while a raga is open: black vinyl, fine grooves, and a label with tonight's raga.
const Disc = styled.div`
  align-items: center; display: flex; justify-content: center; padding: 0.5rem;
  .rec { animation: spin 9s linear infinite; animation-play-state: ${(p) => (p.$on ? "running" : "paused")}; aspect-ratio: 1; border-radius: 50%; box-shadow: 0 30px 60px rgba(0, 0, 8, 0.6), 0 0 0 1px rgba(232, 194, 107, 0.3); max-width: 340px; position: relative; width: 100%;
    background: repeating-radial-gradient(circle at 50% 50%, #0b0d1c 0 2px, #151a36 2px 3px), conic-gradient(from 20deg, transparent 0 20%, rgba(255, 255, 255, 0.1) 25%, transparent 30% 70%, rgba(255, 255, 255, 0.08) 75%, transparent 80%); background-blend-mode: overlay; }
  .rec::before { background: conic-gradient(from 0deg, rgba(246, 227, 166, 0.0), rgba(246, 227, 166, 0.22), rgba(246, 227, 166, 0) 25%, rgba(246, 227, 166, 0) 50%, rgba(246, 227, 166, 0.2) 62%, rgba(246, 227, 166, 0) 75%); border-radius: 50%; content: ""; inset: 0; position: absolute; }
  .lab { align-items: center; background: radial-gradient(circle at 35% 30%, #f6e3a6, #e8c26b 55%, #b8862f); border-radius: 50%; color: #1a1330; display: flex; flex-direction: column; inset: 31%; justify-content: center; padding: 0.4rem; position: absolute; text-align: center; }
  .lab small { font-size: 0.5rem; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; }
  .lab b { font-family: ${display}; font-size: clamp(0.9rem, 2.2vw, 1.25rem); line-height: 1.05; }
  .lab::after { background: #0b0d1c; border-radius: 50%; content: ""; height: 9px; position: absolute; width: 9px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .rec { animation: none; } }
`;
const embedFor = (url) => { const m = url.match(/open\.spotify\.com\/(playlist|album|track)\/([A-Za-z0-9]+)/); return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null; };

export default function Music() {
  const [tab, setTab] = useState("deck");
  const raga = useRaga();
  const [listen, setListen] = useState(true);
  const embed = playlistUrl ? embedFor(playlistUrl) : null;
  const [mine, setMine] = useLocal("ash-hub-my-artists-v1", []);
  const [f, setF] = useState({ name: "", what: "" });
  const save = (close) => (e) => { e.preventDefault(); if (!f.name.trim()) return; setMine((l) => [...l, { id: uid(), name: f.name.trim(), what: f.what.trim() }]); setF({ name: "", what: "" }); close(); };
  return (
    <Room roomKey="music" art="lilies" kicker="Music" title="A raga for every hour" lede="In Hindustani classical music, many ragas belong to a time of day. This room knows what time it is.">
      <Tabs tabs={[["deck", "Turntable"], ["now", "Right now"], ["day", "The whole day"], ["listen", "Listen next"]]} value={tab} onChange={setTab} id="mus" />
      <Swap k={tab}>
        {tab === "deck" && <RecordPlayer />}
        {tab === "now" && (
          <Stagger><Grid cols={2}>
            <Item><Disc $on={listen}><div className="rec"><div className="lab"><small>{raga.ready ? raga.s.label : "This hour"}</small><b>{raga.raga}</b></div></div></Disc></Item>
            <Item style={{ display: "grid", gap: "1.1rem", alignContent: "center" }}>
              <RagaCard r={raga} open={listen} onToggle={() => setListen((o) => !o)} />
              <Card><H3>Learning violin?</H3><p>The violin has a long life in Indian classical music, in both the Hindustani and Carnatic traditions. Try Dr. N. Rajam and L. Subramaniam.</p><p><a href={`https://www.google.com/search?q=${encodeURIComponent("Indian classical music concert Vancouver")}`} target="_blank" rel="noopener noreferrer">Concerts near us ↗</a> <Hand>I’m in.</Hand></p></Card>
            </Item>
          </Grid><RagaPanel r={raga} open={listen} /></Stagger>
        )}
        {tab === "day" && (
          <Stagger><Grid cols={3}>{slots.map((s) => (<Item key={s.label}><Card><H3>{s.label}</H3><p>{s.ragas.join(" · ")}</p></Card></Item>))}</Grid>
            <p style={{ color: "var(--muted)", marginTop: "1rem" }}>Traditional pairings. A guide, not a rule: listen whenever you like.</p></Stagger>
        )}
        {tab === "listen" && (
          <Stagger style={{ display: "grid", gap: "0.6rem" }}>
            {embed && <Item><iframe title="Our playlist" src={embed} width="100%" height="352" frameBorder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen" loading="lazy" style={{ borderRadius: 14 }} /></Item>}
            {[...artists, ...mine.map((m) => ({ ...m, mine: true }))].map((a) => (<Item key={a.id || a.name}><Row><span><b>{a.name}</b><small>{a.what}</small></span><span><a href={search(a.name).youtube} target="_blank" rel="noopener noreferrer">YouTube ↗</a> · <a href={search(a.name).spotify} target="_blank" rel="noopener noreferrer">Spotify ↗</a>{a.mine ? <> {" "}<Remove type="button" aria-label={`Remove ${a.name}`} onClick={() => setMine((l) => l.filter((x) => x.id !== a.id))}>✕</Remove></> : null}</span></Row></Item>))}
            <Item>
              <Disclose label="Add an artist">
                {(close) => (
                  <Form onSubmit={save(close)}>
                    <div className="row"><input aria-label="Artist" placeholder="Artist or raga" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><input aria-label="About" placeholder="Why you love them (optional)" value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} /></div>
                    <Button type="submit">Add to the list</Button>
                  </Form>
                )}
              </Disclose>
            </Item>
          </Stagger>
        )}
      </Swap>
    </Room>
  );
}
