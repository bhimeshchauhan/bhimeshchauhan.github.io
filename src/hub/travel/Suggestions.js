import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { hand, display, accent, sans } from "../ui";
import EAT from "./suggestions.json";
import { getWeather, bestDay } from "./weather";

// The side column: recommendations, kept apart from the facts. Written for a mother and daughter travelling together.
const S = styled.aside`
  background: #f4ecd8; border-radius: 4px; box-shadow: 0 22px 50px rgba(0,0,0,.3); color: #3a2a12; font-family: ${sans}; padding: 1.1rem 1.1rem .9rem;
  h3 { font-family: ${hand}; font-size: 1.7rem; margin: 0 0 .5rem; }
  .best { font-family: ${accent}; font-size: 1.15rem; font-style: italic; line-height: 1.3; margin: 0 0 .8rem; }
  .tabs { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: .8rem; }
  .tabs button { background: none; border: 1px solid rgba(58,42,18,.5); border-radius: 999px; color: inherit; cursor: pointer; font: 500 .8rem ${sans}; padding: .3rem .8rem; }
  .tabs button[aria-selected="true"] { background: #3a2a12; border-color: #3a2a12; color: #f4ecd8; }
  .pick { border-left: 3px solid #b88a2a; font-family: ${accent}; font-size: 1.2rem; font-style: italic; line-height: 1.35; margin: 0 0 .9rem; padding-left: .7rem; }
  ul { display: grid; gap: .75rem; list-style: none; margin: 0; padding: 0; }
  li b { font-family: ${display}; font-size: 1rem; }
  li small { display: block; font-size: .72rem; opacity: .65; }
  li p { font-size: .85rem; line-height: 1.45; margin: .1rem 0 0; opacity: .9; }
  .more { background: none; border: 0; color: #7a4f0e; cursor: pointer; font: 600 .8rem sans-serif; margin-top: .6rem; padding: 0; text-decoration: underline; }
  .src { font-size: .7rem; margin: .9rem 0 0; opacity: .7; }
  .src a { color: #7a4f0e; }
`;
const wd = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "long" });

export default function Suggestions({ trip, days }) {
  const [more, setMore] = useState(false), [id, setId] = useState(EAT[0].id), [best, setBest] = useState(null), g = EAT.find((x) => x.id === id);
  useEffect(() => { if (trip.lat != null) getWeather(trip.lat, trip.lng, trip.timezone).then((w) => setBest(bestDay(w, days))).catch(() => {}); }, [trip, days]);
  return (
    <S aria-label="Suggestions">
      <h3>Suggestions</h3>
      {best && best.rain < 40 ? <p className="best">{wd(best.day)} looks like your best beach day: only {best.rain}% chance of rain, up to {Math.round(best.hi)}°.</p> : null}
      <div className="tabs" role="tablist">{EAT.map((x) => <button key={x.id} role="tab" aria-selected={id === x.id} onClick={() => { setId(x.id); setMore(false); }}>{x.label}</button>)}</div>
      <p className="pick">{g.pick}</p>
      <ul>{(more ? g.items : g.items.slice(0, 3)).map((x) => <li key={x.name}><b>{x.name}</b><p>{x.note}</p></li>)}</ul>
      {g.items.length > 3 ? <button className="more" onClick={() => setMore(!more)}>{more ? "Show less" : `Show ${g.items.length - 3} more`}</button> : null}
      <p className="src">{g.sources.length ? <>From travel guides and local blogs. Hours and menus change, so check before you go. Sources: {g.sources.map(([l, u], i) => <React.Fragment key={u}>{i ? " · " : ""}<a href={u} target="_blank" rel="noreferrer">{l}</a></React.Fragment>)}</> : "Common-sense pacing for the two of you, not medical advice: adjust it to how you both feel on the day."}</p>
    </S>
  );
}
