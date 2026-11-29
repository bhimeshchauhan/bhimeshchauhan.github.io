import React, { useState } from "react";
import styled from "styled-components";
import { dates } from "./data/dates";
import useLocal from "./useLocal";
import { Form, Disclose, Remove, uid } from "./edit";
import { Button } from "./ui";
import { Card, display } from "./ui";

const Row = styled.div`
  display: grid;
  gap: 0.9rem;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  .n { color: var(--gold2); font-family: ${display}; font-size: 3.2rem; font-weight: 500; line-height: 1; }
  .l { color: var(--cream); font-weight: 600; margin: 0.35rem 0 0; }
  .s { color: var(--muted); font-size: 0.88rem; margin: 0.2rem 0 0; }
`;

const daysBetween = (iso) => Math.round((new Date(`${iso}T00:00:00`) - new Date(new Date().toDateString())) / 86400000);

export default function Countdown() {
  const [mine, setMine] = useLocal("ash-hub-my-dates-v1", []);
  const [f, setF] = useState({ label: "", date: "", since: false });
  const all = [...dates, ...mine.map((d) => ({ ...d, mine: true }))];
  const save = (close) => (e) => { e.preventDefault(); if (!f.label.trim() || !f.date) return; setMine((l) => [...l, { id: uid(), ...f, label: f.label.trim() }]); setF({ label: "", date: "", since: false }); close(); };
  return (
    <>
      <Row>
        {all.map((d) => {
          const n = daysBetween(d.date);
          const text = d.since ? Math.abs(n) : Math.max(n, 0);
          return (
            <Card key={d.id || d.label}>
              <div className="n">{text}</div>
              <p className="l">{d.since ? `days · ${d.label}` : n < 0 ? `${d.label} (it's here!)` : n === 0 ? `${d.label} · today ♡` : `days until ${d.label}`}</p>
              {d.note ? <p className="s">{d.note}</p> : null}
              {d.mine ? <Remove type="button" aria-label={`Remove ${d.label}`} onClick={() => setMine((l) => l.filter((x) => x.id !== d.id))}>✕</Remove> : null}
            </Card>
          );
        })}
      </Row>
      <Disclose label="Count a day">
        {(close) => (
          <Form onSubmit={save(close)}>
            <div className="row"><input aria-label="Name" placeholder="Birthday, trip, first ski day…" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /><input aria-label="Date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
            <label style={{ alignItems: "center", display: "flex", gap: "0.6rem" }}><input type="checkbox" style={{ accentColor: "#e8c26b", height: 20, minHeight: 0, width: 20 }} checked={f.since} onChange={(e) => setF({ ...f, since: e.target.checked })} /> Count days since, not until</label>
            <Button type="submit">Add it</Button>
          </Form>
        )}
      </Disclose>
    </>
  );
}
