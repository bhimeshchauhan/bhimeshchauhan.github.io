import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { hand, display, sans } from "../ui";
import FOODS from "./foods.json";
import { ShareBtn } from "./share";

// A checklist of dishes to try. Ticks are remembered on this device only. "Try it at" names come from the sourced restaurant research.
const S = styled.section`
  margin: 0 0 2rem; scroll-margin-top: 5.5rem;
  h3 { font-family: ${hand}; font-size: 1.9rem; margin: 0 0 .2rem; }
  .sub { font-size: .8rem; margin: 0 0 1rem; opacity: .75; }
  .grid { display: grid; gap: .8rem; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
  .f { background: #f4ecd8; border-radius: 4px; box-shadow: 0 10px 26px rgba(0,0,0,.3); color: #3a2a12; display: grid; font-family: ${sans}; gap: .2rem .7rem; grid-template-columns: 30px minmax(0, 1fr); min-width: 0; padding: .8rem .9rem; }
  .f .ph { aspect-ratio: 4 / 3; background: #d9d2c0; border-radius: 4px 4px 0 0; grid-column: 1 / -1; grid-row: 1; margin: -.8rem -.9rem .35rem; overflow: hidden; width: calc(100% + 1.8rem); }
  .f .ph img { display: block; height: 100%; object-fit: cover; width: 100%; }
  .f .cr { font-size: .62rem; grid-column: 1 / -1; grid-row: 5; opacity: .55; }
  .f .cr a { color: inherit; }
  .f { scroll-margin-top: 6.5rem; }
  .f.done { opacity: .6; }
  .f.done b { text-decoration: line-through; }
  .tick { background: none; border: 2px solid #3a2a12; border-radius: 50%; cursor: pointer; grid-row: 2 / span 3; height: 28px; margin-top: .1rem; position: relative; width: 28px; }
  .tick[aria-checked="true"] { background: #3a2a12; }
  .tick[aria-checked="true"]::after { border: solid #f4ecd8; border-width: 0 3px 3px 0; content: ""; height: 11px; left: 8px; position: absolute; top: 4px; transform: rotate(45deg); width: 6px; }
  .f b { font-family: ${display}; font-size: 1.1rem; }
  .f p { font-size: .84rem; line-height: 1.45; margin: 0; opacity: .88; }
  .f .try { font-size: .78rem; }
  .f .try a { color: #7a4f0e; font-weight: 600; margin-right: .6rem; }
  .count { font-family: ${hand}; font-size: 1.2rem; margin: 0 0 .6rem; opacity: .85; }
`;

export default function Foods({ trip }) {
  const key = `foods:${trip.id}`, [done, setDone] = useState({});
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key)) || {}); } catch (e) { /* no saved ticks */ } }, [key]);
  if (!/puerto vallarta|jalisco/i.test(trip.destination || "")) return null; // this list is for the Mexico trip
  const flip = (id) => setDone((d) => { const n = { ...d, [id]: !d[id] }; try { localStorage.setItem(key, JSON.stringify(n)); } catch (e) { /* not saved */ } return n; });
  const n = FOODS.filter((f) => done[f.id]).length, city = (trip.destination || "").split(",")[0];
  return (
    <S id="foods" aria-label="Must-try foods">
      <h3>Must-try foods</h3>
      <p className="sub">Tick them off as you go. "Try it at" names come from travel guides, so check hours first.</p>
      <p className="count">{n} of {FOODS.length} tried</p>
      <div className="grid">
        {FOODS.map((f) => (
          <div key={f.id} id={`food-${f.id}`} className={`f ${done[f.id] ? "done" : ""}`}>
            {f.photo ? <div className="ph"><img src={f.photo.src} alt={f.name} loading="lazy" /></div> : null}
            <button className="tick" role="checkbox" aria-checked={!!done[f.id]} aria-label={`${f.name}: tried it`} onClick={() => flip(f.id)} />
            <b>{f.name}</b>
            <p>{f.what}</p>
            {f.where.length ? <div className="try">Try it at: {f.where.map((w) => <a key={w} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w} ${city}`)}`} target="_blank" rel="noreferrer">{w} ↗</a>)}</div> : <div className="try" style={{ opacity: .6 }}>Most local restaurants and stalls</div>}
          <div className="cr" style={{ opacity: 1 }}><ShareBtn trip={trip} id={`food-${f.id}`} title={f.name} /></div>
            {f.photo ? <div className="cr">Photo: {f.photo.by}, <a href={f.photo.licenseUrl} target="_blank" rel="noreferrer">{f.photo.license}</a> · <a href={f.photo.page} target="_blank" rel="noreferrer">source</a></div> : null}
          </div>))}
      </div>
    </S>
  );
}
