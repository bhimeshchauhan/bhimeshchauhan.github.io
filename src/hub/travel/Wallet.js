import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { hand, display, accent, sans } from "../ui";
import { supa, BUCKET } from "./supa";
import { put } from "./media";

// The Travel Wallet: what she needs in her hand at the airport and the taxi rank, first on the page.
// Everything here comes from Supabase behind the "reservations" permission. The last copy is kept on this device so it still shows
// without signal (the page itself must already be open or cached by the browser); it is wiped on sign-out.
const CK = "ash-wallet-v1", LS = (id) => `wallet:${id}`;
export async function wipeWallet() { try { Object.keys(localStorage).filter((k) => k.startsWith("wallet:")).forEach((k) => localStorage.removeItem(k)); await caches.delete(CK); } catch (e) { /* nothing stored */ } }

export const Zone = styled.div`
  display: grid; gap: 1.6rem; grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr); margin: 0 0 2rem;
  @media (max-width: 960px) { grid-template-columns: 1fr; }
  .side { align-self: start; max-height: calc(100vh - 7rem); overflow-y: auto; position: sticky; scrollbar-width: thin; top: 5.5rem; }
  @media (max-width: 960px) { .side { max-height: none; overflow: visible; position: static; } }
`;
const W = styled.section`
  color: #3a2a12; font-family: ${sans};
  .sheet { background: #f4ecd8; border-radius: 4px; box-shadow: 0 22px 50px rgba(0,0,0,.5); padding: clamp(1rem, 3vw, 1.6rem); }
  h3 { font-family: ${hand}; font-size: 1.9rem; margin: 0 0 .6rem; }
  h4 { font-size: .7rem; letter-spacing: .16em; margin: 1.4rem 0 .5rem; opacity: .65; text-transform: uppercase; }
  .count { align-items: baseline; display: flex; flex-wrap: wrap; gap: .3rem 1rem; }
  .count b { font-family: ${display}; font-size: clamp(2rem, 6vw, 3rem); line-height: 1; }
  .count span { font-family: ${accent}; font-size: 1.25rem; font-style: italic; }
  .next { background: #3a2a12; border-radius: 4px; color: #f4ecd8; font-size: .92rem; margin-top: .8rem; padding: .7rem .9rem; }
  .next b { color: #f6e3a6; }
  .ticket { background: #fffdf8; border-radius: 6px; box-shadow: 0 3px 10px rgba(58,42,18,.2); display: grid; grid-template-columns: minmax(0, 1fr) auto; margin: .7rem 0; position: relative; }
  .ticket::before, .ticket::after { background: #f4ecd8; border-radius: 50%; content: ""; height: 16px; position: absolute; right: 112px; width: 16px; z-index: 1; }
  .ticket::before { top: -8px; } .ticket::after { bottom: -8px; }
  .ticket .main { padding: .9rem 1rem; text-align: left; }
  .ticket .city, .ticket .times, .ticket .route { text-align: left; }
  .ticket .route { align-items: center; display: flex; font-family: ${display}; font-size: clamp(1.5rem, 5vw, 2.1rem); gap: .6rem; }
  .ticket .route i { font-size: 1rem; font-style: normal; opacity: .5; }
  .ticket .city { font-size: .72rem; margin-top: .1rem; opacity: .65; }
  .ticket .times { display: flex; font-size: 1.05rem; font-weight: 600; gap: 1.2rem; margin-top: .55rem; }
  .ticket .times small { display: block; font-size: .65rem; font-weight: 400; letter-spacing: .1em; opacity: .6; text-transform: uppercase; }
  .ticket .stub { border-left: 2px dashed rgba(58,42,18,.3); display: grid; gap: .3rem; min-width: 112px; padding: .9rem .8rem; text-align: center; place-content: center; }
  .ticket .stub small { font-size: .62rem; letter-spacing: .12em; opacity: .6; text-transform: uppercase; }
  .ticket .stub b { font-family: ${display}; font-size: 1.1rem; }
  @media (max-width: 520px) { .ticket { grid-template-columns: 1fr; } .ticket::before, .ticket::after { display: none; } .ticket .stub { border-left: 0; border-top: 2px dashed rgba(58,42,18,.3); grid-auto-flow: column; justify-content: space-around; } }
  .code { background: #f4ecd8; border: 1.5px dashed #3a2a12; border-radius: 4px; color: inherit; cursor: pointer; font: 700 1.15rem ${sans}; letter-spacing: .14em; padding: .25rem .55rem; }
  .code:hover { background: #e8c26b; }
  .pass { border-top: 1px dashed rgba(58,42,18,.25); font-size: .84rem; grid-column: 1 / -1; padding: 1rem 1rem 1.1rem; }
  .pass .nopass { font: .84rem/1.5 ${sans}; opacity: .75; }
  .pass .nopass b { display: block; font-size: .7rem; letter-spacing: .12em; margin-bottom: .3rem; opacity: .8; text-transform: uppercase; }
  .pass .row { align-items: center; display: flex; flex-wrap: wrap; gap: .6rem; margin: .5rem 0 0; }
  .pass .manual { background: none; border: 0; color: inherit; cursor: pointer; font: inherit; font-size: .76rem; margin-top: .8rem; opacity: .6; padding: 0; text-decoration: underline; }
  .btn { background: #3a2a12; border: 0; border-radius: 999px; color: #f4ecd8; cursor: pointer; font: 600 .8rem ${sans}; padding: .45rem .95rem; text-decoration: none; }
  .btn.alt { background: none; border: 1.5px solid #3a2a12; color: #3a2a12; }
  .btn:disabled { opacity: .5; }
  .donebox { margin-top: 1.2rem; } .donebox summary { cursor: pointer; font: 700 .7rem ${sans}; letter-spacing: .16em; opacity: .65; text-transform: uppercase; } .donebox[open] summary { margin-bottom: .4rem; }
  .stay { background: #fffdf8; border-radius: 6px; box-shadow: 0 3px 10px rgba(58,42,18,.2); padding: .9rem 1rem; }
  .stay .nm { font-family: ${display}; font-size: 1.25rem; }
  .stay .when { font-size: .85rem; margin: .2rem 0 .5rem; opacity: .75; }
  .stay .addr { font-size: .95rem; line-height: 1.4; }
  .acts { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .7rem; }
  .meta { font-size: .85rem; line-height: 1.6; }
  .meta b { font-weight: 600; }
  .qr { align-items: center; display: flex; gap: 1rem; margin-top: .6rem; }
  .qr img { background: #fff; border-radius: 4px; height: 96px; image-rendering: pixelated; padding: 4px; width: 96px; }
  .note { font-size: .74rem; margin: .6rem 0 0; opacity: .7; }
  .toast2 { background: #3a2a12; border-radius: 999px; bottom: 1rem; color: #f4ecd8; font-size: .85rem; left: 50%; padding: .5rem 1rem; position: fixed; transform: translateX(-50%); z-index: 1200; }
`;
const Driver = styled.div`
  align-items: center; background: #000; color: #fff; display: grid; inset: 0; justify-items: center; padding: 1.5rem; position: fixed; text-align: center; z-index: 1300;
  .es { font-family: ${display}; font-size: clamp(2rem, 8vw, 4rem); line-height: 1.1; }
  .en { font-size: clamp(1rem, 3vw, 1.4rem); margin: .6rem 0 1.6rem; opacity: .7; }
  .hotel { font-size: clamp(1.6rem, 6vw, 3rem); font-weight: 700; }
  .addr { font-size: clamp(1.2rem, 4.5vw, 2.2rem); line-height: 1.3; margin-top: .6rem; }
  button { background: #fff; border: 0; border-radius: 999px; color: #000; cursor: pointer; font: 600 1rem sans-serif; margin-top: 2rem; padding: .8rem 1.8rem; }
`;

const CODE = { Vancouver: "YVR", Calgary: "YYC", "Puerto Vallarta": "PVR" };
const p2 = (n) => String(n).padStart(2, "0"), todayISO = () => { const t = new Date(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
const D = (iso) => new Date(iso + "T12:00:00"), diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const long = (iso) => D(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const mins = (t) => { const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(t || ""); return m ? ((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2] : 0; };
const when = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
const clean = (s) => String(s).replace(/[\u0000-\u001f]/g, "");

async function offlineHas(id) { try { return !!(await (await caches.open(CK)).match(`/__wallet/${id}`)); } catch (e) { return false; } }

export default function Wallet({ trip, days, userId, canEdit }) {
  const [res, setRes] = useState(null), [docs, setDocs] = useState([]), [stale, setStale] = useState(null), [off, setOff] = useState({}), [busy, setBusy] = useState(null), [msg, setMsg] = useState(""), [driver, setDriver] = useState(false), pick = useRef(), target = useRef(null);
  const say = (t) => { setMsg(t); setTimeout(() => setMsg(""), 1800); };

  const load = useCallback(async () => {
    const sb = supa();
    try {
      const r = await sb.from("travel_reservations").select("*").eq("trip_id", trip.id).order("position");
      if (r.error) throw r.error;
      const d = await sb.from("travel_documents").select("*").eq("trip_id", trip.id).order("created_at"); // table may not exist yet: treated as none
      setRes(r.data); setDocs(d.error ? [] : d.data); setStale(null);
      try { localStorage.setItem(LS(trip.id), JSON.stringify({ at: Date.now(), res: r.data, docs: d.error ? [] : d.data })); } catch (e) { /* storage blocked */ }
    } catch (e) {
      try { const c = JSON.parse(localStorage.getItem(LS(trip.id))); if (c) { setRes(c.res); setDocs(c.docs); setStale(c.at); return; } } catch (x) { /* none */ }
      setRes([]);
    }
  }, [trip.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { (async () => { const o = {}; for (const d of docs) o[d.id] = await offlineHas(d.id); setOff(o); })(); }, [docs]);

  const flights = useMemo(() => (res || []).filter((r) => r.kind === "flight").sort((a, b) => (a.details.date + String(1000 + mins(a.details.dep))).localeCompare(b.details.date + String(1000 + mins(b.details.dep)))), [res]);
  const stay = (res || []).find((r) => r.kind === "stay"), checkin = (res || []).find((r) => r.details?.url), itin = (res || []).find((r) => r.details?.number);
  const today = todayISO(), n = diff(trip.start_date, today), dayNo = diff(today, trip.start_date) + 1, total = diff(trip.end_date, trip.start_date) + 1;
  const events = [...flights.map((f) => ({ date: f.details.date, t: mins(f.details.dep), text: `${f.details.flight} ${f.details.from} to ${f.details.to}, ${f.details.dep}` })), ...(stay ? [{ date: stay.details.checkin, t: 900, text: `Check in at ${stay.title}` }, { date: stay.details.checkout, t: 600, text: `Check out of ${stay.title}` }] : [])].filter((e) => e.date >= today).sort((a, b) => (a.date + (1000 + a.t)).localeCompare(b.date + (1000 + b.t)));
  const next = events[0];
  // a flight is done once its day has passed, or (same day) a couple of hours after it lands; the nearest one comes first
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const isDone = (f) => f.details.date < today || (f.details.date === today && nowMin > mins(f.details.arr) + 120);
  const upcoming = flights.filter((f) => !isDone(f)), past = flights.filter(isDone).reverse();
  const stayPast = !!stay && stay.details.checkout < today, staying = !!stay && !stayPast && stay.details.checkin <= today;

  const copy = async (text) => { try { await navigator.clipboard.writeText(text); say("Copied"); } catch (e) { say("Couldn't copy. Press and hold to select it."); } };
  const upload = async (files, flight) => {
    const f = files[0]; if (!f) return;
    if (!/^(image\/|application\/pdf)/.test(f.type)) return say("Please add a photo, screenshot or PDF.");
    if (f.size > 15 * 1024 * 1024) return say("That file is over 15 MB.");
    setBusy(flight?.id || "x");
    try {
      const sb = supa(), path = `${trip.id}/${userId}/docs/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]+/g, "_").slice(-60)}`;
      await put(sb, path, f, f.type);
      const { data, error } = await sb.from("travel_documents").insert({ trip_id: trip.id, reservation_id: flight?.id || null, uploader: userId, kind: "boarding_pass", title: flight ? `${flight.details.flight} boarding pass` : f.name, storage_path: path, mime: f.type, bytes: f.size }).select().single();
      if (error) { await sb.storage.from(BUCKET).remove([path]); throw error; }
      setDocs((x) => [...x, data]); say("Saved. Tap “Save offline” to keep it without signal.");
    } catch (e) { say("Couldn't save that. Try again."); }
    setBusy(null);
  };
  const signed = async (d) => { const { data } = await supa().storage.from(BUCKET).createSignedUrl(d.storage_path, 300); return data?.signedUrl; };
  const open = async (d) => {
    const w = window.open("", "_blank"); // opened first so the browser allows the popup
    try {
      let url;
      if (navigator.onLine === false || !(await signed(d))) { const hit = await (await caches.open(CK)).match(`/__wallet/${d.id}`); if (!hit) throw new Error("offline"); url = URL.createObjectURL(await hit.blob()); } else url = await signed(d);
      w ? (w.location.href = url) : (window.location.href = url);
    } catch (e) { w?.close(); say("Not available offline yet. Open it once with signal and tap “Save offline”."); }
  };
  const saveOffline = async (d, quiet) => { try { const r = await fetch(await signed(d)); if (!r.ok) throw new Error(r.status); await (await caches.open(CK)).put(`/__wallet/${d.id}`, r); setOff((o) => ({ ...o, [d.id]: true })); if (!quiet) say("Saved on this phone."); } catch (e) { if (!quiet) say("Couldn't save it offline."); } };
  // a pass that arrives is kept on this phone without her doing anything
  useEffect(() => { if (typeof navigator !== "undefined" && navigator.onLine) docs.filter((d) => off[d.id] === false).forEach((d) => saveOffline(d, true)); }, [off]); // eslint-disable-line
  const remove = async (d) => { if (!window.confirm("Remove this document?")) return; await supa().storage.from(BUCKET).remove([d.storage_path]); await supa().from("travel_documents").delete().eq("id", d.id); try { await (await caches.open(CK)).delete(`/__wallet/${d.id}`); } catch (e) { /* none */ } setDocs((x) => x.filter((y) => y.id !== d.id)); };

  const maps = stay ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stay.details.address || stay.title)}` : null;
  const ticketOf = (f) => { const x = f.details, mine = docs.filter((d) => d.reservation_id === f.id); return (
          <div className="ticket" key={f.id}>
            <div className="main">
              <div className="route">{CODE[x.from] || x.from}<i>✈</i>{CODE[x.to] || x.to}</div>
              <div className="city">{x.from} to {x.to} · {long(x.date)}</div>
              <div className="times"><div><small>Departs</small>{x.dep}</div><div><small>Arrives</small>{x.arr}</div></div>
              {x.note ? <div className="city">{x.note}</div> : null}
            </div>
            <div className="stub"><small>{x.airline}</small><b>{x.flight}</b>{x.cabin ? <small>{x.cabin}</small> : null}
              {x.confirmation ? <><small>Booking</small><button className="code" onClick={() => copy(x.confirmation)} aria-label={`Booking code ${x.confirmation.split("").join(" ")}. Tap to copy.`}>{x.confirmation}</button></> : null}</div>
            <div className="pass">
              {mine.length ? mine.map((d) => (
                <div className="row" key={d.id}><b>Boarding pass</b>
                  <button className="btn" onClick={() => open(d)}>Open</button>
                  <button className="btn alt" onClick={() => saveOffline(d)} disabled={off[d.id]}>{off[d.id] ? "Saved offline ✓" : "Save offline"}</button>
                  {d.uploader === userId ? <button className="btn alt" onClick={() => remove(d)}>Remove</button> : null}</div>
              )) : <div className="nopass"><b>Boarding pass</b>It will show up here by itself after check-in. The airline emails it, and the trip inbox files it under this flight.</div>}
              {canEdit ? <button className="manual" disabled={busy === f.id} onClick={() => { target.current = f; pick.current.click(); }}>{busy === f.id ? "Saving…" : "Have it already? Add it yourself"}</button> : null}
            </div>
          </div>); };
  const stayCard = stay ? <><h4>Where you're staying</h4>
          <div className="stay">
            <div className="nm">{stay.title}</div>
            <div className="when">{long(stay.details.checkin)} to {long(stay.details.checkout)} · {diff(stay.details.checkout, stay.details.checkin)} nights</div>
            {stay.details.address ? <div className="addr">{stay.details.address}</div> : null}
            <div className="acts">
              {maps ? <a className="btn" href={maps} target="_blank" rel="noreferrer">Directions ↗</a> : null}
              <button className="btn alt" onClick={() => setDriver(true)}>Show to the driver</button>
              {stay.details.address ? <button className="btn alt" onClick={() => copy(`${stay.title}, ${stay.details.address}`)}>Copy address</button> : null}
            </div>
            {stay.details.Expedia ? <p className="meta" style={{ margin: ".7rem 0 0" }}><b>Expedia:</b> <button className="code" style={{ fontSize: ".9rem" }} onClick={() => copy(stay.details.Expedia)}>{stay.details.Expedia}</button></p> : null}
            
          </div></> : null;
  if (res === null) return <W id="essentials"><div className="sheet"><h3>Flights & hotel</h3><p className="note">One moment…</p></div></W>;
  return (
    <W id="essentials" aria-label="Trip essentials">
      <div className="sheet">
        <h3>Flights & hotel</h3>
        {stale ? <p className="note">No connection. Showing the copy saved on this phone ({new Date(stale).toLocaleString()}).</p> : null}

        {!res.length ? <p className="note">No flights or hotel are shared with you on this trip.</p> : null}
        {flights.length ? <h4>Flights</h4> : null}
        {upcoming.length ? <h4>Flights</h4> : null}
        {docs.filter((d) => !d.reservation_id).length ? <><h4>Other documents</h4>{docs.filter((d) => !d.reservation_id).map((d) => <div className="row" key={d.id} style={{ display: "flex", gap: ".6rem", alignItems: "center", flexWrap: "wrap", margin: ".4rem 0" }}><b>{d.title}</b><button className="btn" onClick={() => open(d)}>Open</button><button className="btn alt" onClick={() => saveOffline(d)} disabled={off[d.id]}>{off[d.id] ? "Saved offline ✓" : "Save offline"}</button></div>)}</> : null}
        {checkin && upcoming.length ? <>
          <div className="acts"><a className="btn" href={checkin.details.url} target="_blank" rel="noreferrer">Check in online ↗</a></div>
          {checkin.details.qr ? <div className="qr"><img src={checkin.details.qr} alt="QR code that opens the airline check-in page" /><p className="note" style={{ margin: 0 }}>Scan from another device to open check-in. It is only a link to the check-in page, not a boarding pass. You'll need the booking code and surname.</p></div> : null}
        </> : null}

        {staying ? stayCard : null}
        {upcoming.map(ticketOf)}
        {stay && !stayPast && !staying ? stayCard : null}
        {past.length || stayPast ? <details className="donebox"><summary>Done ({past.length + (stayPast ? 1 : 0)})</summary>{past.map(ticketOf)}{stayPast ? stayCard : null}</details> : null}
        {itin?.details.travellers ? <p className="meta" style={{ marginTop: "1rem" }}><b>Travelling:</b> {itin.details.travellers}</p> : null}
      </div>
      <input ref={pick} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { upload(e.target.files, target.current); e.target.value = ""; }} />
      {msg ? createPortal(<div className="toast2" role="status">{clean(msg)}</div>, document.body) : null}
      {driver && stay ? createPortal(<Driver role="dialog" aria-modal="true"><div>
        <div className="es">Por favor, lléveme a este hotel.</div><div className="en">Please take me to this hotel.</div>
        <div className="hotel">{stay.title}</div><div className="addr">{stay.details.address}</div>
        <button onClick={() => setDriver(false)}>Close</button></div></Driver>, document.body) : null}
    </W>
  );
}
