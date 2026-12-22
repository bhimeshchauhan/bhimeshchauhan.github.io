import React, { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { hand, display, sans } from "../ui";
import INSPO from "./inspiration.json";
import { supa } from "./supa";
import { ShareBtn } from "./share";

// "What's on": local events during the trip, by date. They live in the private trip data (flagged event:true), not in the repo.
// Photos are area photos from the sourced sample set, not event posters. A "Check first" tag means the date or time is not confirmed.
const S = styled.section`
  margin: 0 0 2rem; scroll-margin-top: 5.5rem;
  h3 { font-family: ${hand}; font-size: 1.9rem; margin: 0 0 .2rem; }
  .sub { font-size: .8rem; margin: 0 0 1rem; opacity: .75; }
  .day { background: #f4ecd8; border-radius: 4px; box-shadow: 0 14px 36px rgba(0,0,0,.35); color: #3a2a12; margin: 0 0 1rem; padding: .9rem 1.1rem 1rem; font-family: ${sans}; }
  .day h4 { font: 700 .7rem ${sans}; letter-spacing: .16em; margin: 0 0 .6rem; opacity: .65; text-transform: uppercase; }
  .ev { align-items: flex-start; border-top: 1px dashed rgba(58,42,18,.25); display: grid; gap: .9rem; grid-template-columns: 92px minmax(0, 1fr); padding: .8rem 0; }
  .ev { scroll-margin-top: 6.5rem; }
  .ev:first-of-type { border-top: 0; }
  .ev .ph { aspect-ratio: 1; background: #d9d2c0 center/cover; border-radius: 3px; }
  .ev b { font-family: ${display}; font-size: 1.15rem; }
  .ev .when { font-size: .85rem; margin-top: .1rem; }
  .ev .where { font-size: .78rem; opacity: .7; }
  .ev p { font-size: .84rem; line-height: 1.45; margin: .35rem 0; opacity: .9; }
  .tag { border-radius: 999px; display: inline-block; font: 700 .62rem ${sans}; letter-spacing: .1em; margin-left: .5rem; padding: .15rem .55rem; text-transform: uppercase; vertical-align: middle; }
  .tag.ok { background: #d8ead2; color: #24491d; }
  .tag.check { background: #f6e3a6; color: #5a3d06; }
  .price { background: #3a2a12; border-radius: 999px; color: #f4ecd8; display: inline-block; font-size: .75rem; margin-right: .6rem; padding: .2rem .7rem; }
  .ev a.go { color: #7a4f0e; font-size: .85rem; font-weight: 600; }
  .credit { font-size: .66rem; margin-top: .3rem; opacity: .55; }
  @media (max-width: 520px) { .ev { grid-template-columns: 70px minmax(0, 1fr); } }
`;
const D = (iso) => new Date(iso + "T12:00:00");
const head = (iso) => D(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

export default function Events({ trip }) {
  const [list, setList] = useState(null);
  useEffect(() => { supa().from("travel_reservations").select("id,title,details").eq("trip_id", trip.id).then(({ data, error }) => setList(error ? [] : (data || []).filter((r) => r.details?.event))); }, [trip.id]);
  const groups = useMemo(() => {
    const g = {}, every = [], any = [];
    (list || []).forEach((r) => {
      const d = r.details, inRange = (d.dates || []).filter((x) => x >= trip.start_date && x <= trip.end_date);
      if (!d.dates?.length) any.push(r); else if (inRange.length > 1) every.push({ ...r, span: `${D(inRange[0]).toLocaleDateString("en-US", { month: "short", day: "numeric" })} to ${D(inRange[inRange.length - 1]).toLocaleDateString("en-US", { day: "numeric" })}` }); else inRange.forEach((x) => (g[x] = [...(g[x] || []), r]));
    });
    const days = Object.keys(g).sort().map((k) => [head(k), g[k].sort((a, b) => (a.details.time || "").localeCompare(b.details.time || ""))]);
    return [...(every.length ? [["Every evening", every]] : []), ...days, ...(any.length ? [["Book ahead, any day", any]] : [])];
  }, [list, trip]);
  if (!groups.length) return null;
  const card = (r, i) => { const d = r.details, ph = INSPO.find((x) => x.id === d.photo); return (
    <div className="ev" id={`event-${r.id}`} key={r.id + i}>
      <div className="ph" role="img" aria-label="" style={ph ? { backgroundImage: `url(${ph.src})` } : null} />
      <div>
        <b>{d.title || r.title}</b><span className={`tag ${d.status === "confirmed" ? "ok" : "check"}`}>{d.status === "confirmed" ? "Confirmed" : "Check first"}</span>
        <div className="when">{r.span ? `${r.span} · ` : ""}{d.time}{d.where ? ` · ${d.where}` : ""}</div>
        <p><span className="price">{d.price}</span>{d.note}</p>
        <div style={{ margin: ".3rem 0" }}><ShareBtn trip={trip} id={`event-${r.id}`} title={d.title || r.title} /></div>
        {d.url ? <a className="go" href={d.url} target="_blank" rel="noreferrer">{d.label || "Details"} ↗</a> : null}
        {ph ? <div className="credit">Area photo: {ph.by}, {ph.license}</div> : null}
      </div>
    </div>); };
  return (
    <S id="events" aria-label="Suggested events">
      <h3>Suggested events</h3>
      <p className="sub">Ideas for evenings, if you feel like it. "Check first" means the date or time isn't confirmed. Prices and tickets are the seller's, so nothing is booked for you.</p>
      {groups.map(([h, evs]) => <div className="day" key={h}><h4>{h}</h4>{evs.map(card)}</div>)}
    </S>
  );
}
