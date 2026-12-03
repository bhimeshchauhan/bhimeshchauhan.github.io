import React, { useEffect, useState } from "react";
import styled from "styled-components";
import Countdown from "../Countdown";
import { memories } from "../data/memories";
import useLocal from "../useLocal";
import { Form, Disclose, Remove, PhotoInput, uid, today } from "../edit";
import { Button, GhostButton } from "../ui";
import { NOTES_URL } from "./Letters";

import { Wrap, Eyebrow, H2, Lede, Hand, Section, Reveal, Card, display } from "../ui";

const Line = styled.ol`
  list-style: none;
  margin: 2rem 0 0;
  padding: 0 0 0 clamp(26px, 6vw, 46px);
  position: relative;
  &::before { background: linear-gradient(180deg, transparent, var(--gold) 6%, var(--gold) 94%, transparent); content: ""; left: 8px; position: absolute; top: 0; bottom: 0; width: 2px; opacity: 0.7; }
  li { margin: 0 0 1.4rem; position: relative; }
  li::before {
    background: radial-gradient(circle, #fff6cf 0, #f6e3a6 35%, rgba(232, 194, 107, 0) 70%);
    border-radius: 50%; content: ""; height: 22px; left: calc(-1 * clamp(26px, 6vw, 46px) - 1px); position: absolute; top: 0.9rem; width: 22px;
  }
  .when { color: var(--gold); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
  h3 { color: var(--cream); font-family: ${display}; font-size: 1.6rem; font-weight: 600; line-height: 1.15; margin: 0.3rem 0 0.5rem; }
  img { border-radius: 12px; display: block; margin-top: 1rem; max-width: 100%; }
`;

const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
const snippet = (text) => (text.length > 160 ? `${text.slice(0, 160).trim()}…` : text);

export default function Memories({ onJump } = {}) {
  const [mine, setMine] = useLocal("ash-hub-my-memories-v1", []);
  const [notes, setNotes] = useState([]);
  const [f, setF] = useState({ date: today(), title: "", body: "", image: "" });

  useEffect(() => {
    let live = true;
    fetch(NOTES_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { if (live) setNotes(d.notes || []); }).catch(() => {});
    return () => { live = false; };
  }, []);

  const letterEntries = notes.map((n) => ({ id: n.id, date: n.date, title: n.title || "A note from me", body: snippet(n.body.trim()), isLetter: true }));
  const sorted = [...mine.map((m) => ({ ...m, mine: true })), ...letterEntries, ...memories].sort((a, b) => (a.date < b.date ? 1 : -1));
  const save = (close) => (e) => { e.preventDefault(); if (!f.title.trim()) return; setMine((l) => [{ id: uid(), ...f, title: f.title.trim(), body: f.body.trim() }, ...l]); setF({ date: today(), title: "", body: "", image: "" }); close(); };
  return (
    <>
      <Section >
          <Reveal>
            <Eyebrow>Memories</Eyebrow>
            <H2>Our story, one star at a time.</H2>
            <Lede>Every moment gets a little light. <Hand>Scroll slowly.</Hand></Lede>
          </Reveal>
          <Countdown />
          <Line>
            {sorted.map((m) => (
              <li key={m.id || m.date + m.title}>
                <Reveal>
                  <Card>
                    <div className="when">{nice(m.date)}{m.isLetter ? " · A LETTER" : ""}</div>
                    <h3>{m.title}</h3>
                    <p>{m.body}</p>
                    {m.image ? <img src={m.image} alt={m.title} loading="lazy" /> : null}
                    {m.isLetter ? <p style={{ marginTop: "0.8rem" }}><GhostButton type="button" onClick={() => onJump && onJump(m.id)}>Read the letter →</GhostButton></p> : null}
                    {m.mine ? <p style={{ marginTop: "0.8rem" }}><Remove type="button" aria-label="Remove this memory" onClick={() => setMine((l) => l.filter((x) => x.id !== m.id))}>✕</Remove></p> : null}
                  </Card>
                </Reveal>
              </li>
            ))}
          </Line>
          <Disclose label="Add a memory">
            {(close) => (
              <Form onSubmit={save(close)}>
                <div className="row"><input aria-label="Date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /><input aria-label="Title" placeholder="What happened?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
                <textarea aria-label="Details" placeholder="Tell it the way you remember it…" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
                <div className="row"><PhotoInput label={f.image ? "Change photo" : "Add a photo"} onPhoto={(image) => setF((x) => ({ ...x, image }))} /><Button type="submit">Add to our story</Button></div>
              </Form>
            )}
          </Disclose>
        </Section>
      
    </>
  );
}
