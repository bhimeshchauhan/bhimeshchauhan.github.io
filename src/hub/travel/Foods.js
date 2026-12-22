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
  .grid { align-items: stretch; display: grid; gap: .8rem; grid-auto-rows: 1fr; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
  .f { background: #f4ecd8; border-radius: 4px; box-shadow: 0 10px 26px rgba(0,0,0,.3); color: #3a2a12; display: flex; flex-direction: column; font-family: ${sans}; min-width: 0; overflow: hidden; scroll-margin-top: 6.5rem; }
  .f .ph { aspect-ratio: 4 / 3; background: #d9d2c0; overflow: hidden; position: relative; }
  .f .ph.empty { align-items: center; background: linear-gradient(135deg, #ead9b0, #d6bf8c); color: rgba(58,42,18,.75); display: flex; font-family: ${hand}; font-size: 1.9rem; justify-content: center; line-height: 1.1; padding: 1rem; text-align: center; }
  .f .ph img { display: block; height: 100%; inset: 0; object-fit: cover; position: absolute; width: 100%; }
  .f .body { display: flex; flex: 1; flex-direction: column; gap: .5rem; padding: .85rem .95rem .9rem; }
  .f .hd { align-items: center; display: flex; gap: .7rem; }
  .f.done { opacity: .6; }
  .f.done b { text-decoration: line-through; }
  .tick { background: none; border: 2px solid #3a2a12; border-radius: 50%; cursor: pointer; flex: none; height: 28px; position: relative; width: 28px; }
  .tick[aria-checked="true"] { background: #3a2a12; }
  .tick[aria-checked="true"]::after { border: solid #f4ecd8; border-width: 0 3px 3px 0; content: ""; height: 11px; left: 8px; position: absolute; top: 4px; transform: rotate(45deg); width: 6px; }
  .f b { font-family: ${display}; font-size: 1.15rem; line-height: 1.15; }
  .f p { font-size: .86rem; line-height: 1.5; margin: 0; opacity: .9; }
  .f .try { font-size: .8rem; line-height: 1.6; }
  .f .try a { color: #7a4f0e; display: inline-block; font-weight: 600; margin-right: .8rem; }
  .f .foot { align-items: flex-end; display: flex; flex-wrap: wrap; gap: .5rem .8rem; justify-content: space-between; margin-top: auto; padding-top: .35rem; }
  .f .cr { font-size: .64rem; line-height: 1.35; max-width: 100%; opacity: .6; }
  .f .cr a { color: inherit; }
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
            {f.photo ? <div className="ph"><img src={f.photo.src} alt={f.name} loading="lazy" /></div> : <div className="ph empty" aria-hidden="true"><span>{f.name}</span></div>}
            <div className="body">
              <div className="hd">
                <button className="tick" role="checkbox" aria-checked={!!done[f.id]} aria-label={`${f.name}: tried it`} onClick={() => flip(f.id)} />
                <b>{f.name}</b>
              </div>
              <p>{f.what}</p>
              {f.where.length ? <div className="try">Try it at: {f.where.map((w) => <a key={w} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w} ${city}`)}`} target="_blank" rel="noreferrer">{w} ↗</a>)}</div> : <div className="try" style={{ opacity: .6 }}>Most local restaurants and stalls</div>}
              <div className="foot">
                <ShareBtn trip={trip} id={`food-${f.id}`} title={f.name} />
                {f.photo ? <span className="cr">Photo: {f.photo.by}, <a href={f.photo.licenseUrl} target="_blank" rel="noreferrer">{f.photo.license}</a> · <a href={f.photo.page} target="_blank" rel="noreferrer">source</a></span> : null}
              </div>
            </div>
          </div>))}
      </div>
    </S>
  );
}
