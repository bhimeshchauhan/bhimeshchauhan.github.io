import React, { useState } from "react";
import styled from "styled-components";
import { letters } from "../data/letters";
import useLocal from "../useLocal";
import { Form, Disclose, Remove, uid, today } from "../edit";
import { Button } from "../ui";
import { Wrap, Eyebrow, H2, Lede, Hand, Section, Reveal, glass, display } from "../ui";

const Envelope = styled.article`
  ${glass}
  margin-bottom: 1rem;
  overflow: hidden;
  button.head {
    align-items: center; background: none; border: 0; color: inherit; cursor: pointer; display: flex; font: inherit; gap: 1rem; justify-content: space-between; padding: 1.2rem 1.4rem; text-align: left; width: 100%;
  }
  .date { color: var(--gold); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
  .title { color: var(--cream); display: block; font-family: ${display}; font-size: 1.6rem; font-weight: 600; line-height: 1.15; margin-top: 0.25rem; }
  .seal { align-items: center; background: radial-gradient(circle at 35% 30%, #e0596f, #a8243a 60%, #7a1628); border-radius: 50% 46% 52% 48%; box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5), inset 0 -3px 5px rgba(0, 0, 0, 0.3), inset 0 2px 3px rgba(255, 200, 200, 0.4); color: rgba(255, 220, 225, 0.9); display: flex; flex: none; font-size: 1.1rem; height: 46px; justify-content: center; position: relative; transition: transform 0.6s cubic-bezier(.22,1,.36,1), opacity 0.4s; width: 46px; }
  .seal::before { border: 1.5px dashed rgba(255, 220, 225, 0.45); border-radius: 50%; content: ""; inset: 5px; position: absolute; }
  .seal::after { background: linear-gradient(115deg, transparent 47%, rgba(30, 8, 14, 0.85) 48.5%, rgba(30, 8, 14, 0.85) 51.5%, transparent 53%); content: ""; inset: 0; opacity: 0; position: absolute; transition: opacity 0.3s 0.2s; }
  &[data-open="true"] .seal { opacity: 0.55; transform: rotate(-16deg) scale(0.88) translateX(-4px); }
  &[data-open="true"] .seal::after { opacity: 1; }
  .paper { background: linear-gradient(180deg, rgba(246, 239, 220, 0.96), rgba(236, 225, 196, 0.96)); color: #2b2440; margin: 0 1rem 1rem; padding: clamp(1.2rem, 4vw, 2rem); border-radius: 10px; }
  .paper p { font-family: ${display}; font-size: clamp(1.2rem, 3vw, 1.45rem); line-height: 1.55; margin: 0 0 1rem; white-space: pre-line; }
  .paper p:last-child { color: #6b3a55; font-style: italic; margin-bottom: 0; }
`;

const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });

export default function Letters() {
  const [open, setOpen] = useState(letters[0] ? letters[0].id : null);
  const [mine, setMine] = useLocal("ash-hub-my-letters-v1", []);
  const [t, setT] = useState(""); const [b, setB] = useState("");
  const save = (close) => (e) => { e.preventDefault(); if (!b.trim()) return; const id = uid(); setMine((l) => [{ id, date: today(), title: t.trim() || "A note from me", body: b.trim().split(/\n{2,}/), mine: true }, ...l]); setOpen(id); setT(""); setB(""); close(); };
  return (
    <>
      <Section >
          <Reveal>
            <Eyebrow>Letters</Eyebrow>
            <H2>Notes I wrote for you.</H2>
            <Lede>Open one whenever you like: on a good day, on a hard one, or on the train. <Hand>There will be more.</Hand></Lede>
          </Reveal>
          {[...mine, ...letters].map((l) => {
            const isOpen = open === l.id;
            return (
              <Reveal key={l.id}>
                <Envelope data-open={isOpen}>
                  <button type="button" className="head" aria-expanded={isOpen} aria-controls={`letter-${l.id}`} onClick={() => setOpen(isOpen ? null : l.id)}>
                    <span><span className="date">{nice(l.date)}</span><span className="title">{l.title}</span></span>
                    <span className="seal" aria-hidden="true">♡</span>
                  </button>
                  {isOpen && (
                    <div className="paper" id={`letter-${l.id}`}>
                      {l.body.map((para, i) => <p key={i}>{para}</p>)}
                      {l.mine ? <Remove type="button" aria-label="Delete this letter" onClick={() => setMine((m) => m.filter((x) => x.id !== l.id))}>✕</Remove> : null}
                    </div>
                  )}
                </Envelope>
              </Reveal>
            );
          })}
          <Disclose label="Write one back">
            {(close) => (
              <Form onSubmit={save(close)}>
                <input aria-label="Title" placeholder="Title (optional)" value={t} onChange={(e) => setT(e.target.value)} />
                <textarea aria-label="Your letter" placeholder="Dear you…" value={b} onChange={(e) => setB(e.target.value)} />
                <Button type="submit">Keep it here</Button>
              </Form>
            )}
          </Disclose>
        </Section>
      
    </>
  );
}
