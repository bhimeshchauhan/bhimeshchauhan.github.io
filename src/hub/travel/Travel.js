import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { hand, display, accent, sans, Button, GhostButton, Wrap as Page, Section } from "../ui";
import { supa, hasConfig, BUCKET } from "./supa";
import Board from "./Board";
import Wallet, { Zone, wipeWallet } from "./Wallet";
import Suggestions from "./Suggestions";
import Events from "./Events";
import Foods from "./Foods";
import WorldMap from "./WorldMap";

const Wrap = styled.div`
  position: relative; z-index: 1; color: #f3efe2; font-family: ${sans};
  .tv-h { font-family: ${display}; font-size: clamp(1.8rem, 4vw, 2.8rem); letter-spacing: -0.02em; margin: 0 0 .3rem; }
  .tv-sub { color: #f3efe2; font-family: ${accent}; font-size: 1.35rem; font-style: italic; margin: 0 0 1.4rem; opacity: .85; }
  .tv-note { font-family: ${hand}; font-size: 1.35rem; opacity: .85; }
  .tv-tabs { border-bottom: 1px solid rgba(255,255,255,.18); display: flex; gap: 1.4rem; margin: 1.4rem 0; overflow-x: auto; }
  .tv-tabs button { background: none; border: 0; border-bottom: 2px solid transparent; color: inherit; cursor: pointer; font-family: ${display}; font-size: 1.05rem; opacity: .6; padding: .5rem 0; white-space: nowrap; }
  .tv-tabs button[aria-selected="true"] { border-color: var(--gold2, #e8c26b); opacity: 1; }
  .tv-day { border-top: 1px solid rgba(255,255,255,.18); display: grid; gap: 1.4rem; grid-template-columns: 11rem minmax(0,1fr); padding: 1.6rem 0; }
  @media (max-width: 760px) { .tv-day { grid-template-columns: 1fr; } }
  .tv-date { font-family: ${display}; font-size: 2.6rem; line-height: 1; }
  .tv-date small { display: block; font-family: ${sans}; font-size: .72rem; letter-spacing: .18em; opacity: .65; text-transform: uppercase; }
  .tv-wx { font-size: .85rem; line-height: 1.5; margin-top: .8rem; opacity: .85; }
  .tv-act { align-items: baseline; border-bottom: 1px dashed rgba(255,255,255,.14); display: flex; gap: .8rem; padding: .55rem 0; }
  .tv-act.done span.t { opacity: .55; text-decoration: line-through; }
  .tv-act.skip span.t { opacity: .4; }
  .tv-act .t { flex: 1; font-size: 1.05rem; }
  .tv-act .tag { font-family: ${hand}; font-size: 1.15rem; opacity: .75; }
  .tv-mini { background: none; border: 1px solid rgba(255,255,255,.3); border-radius: 999px; color: inherit; cursor: pointer; font-size: .75rem; padding: .2rem .7rem; }
  .tv-mini:hover { border-color: var(--gold2, #e8c26b); }
  .tv-tip { border-left: 2px solid var(--gold2, #e8c26b); font-family: ${accent}; font-size: 1.15rem; font-style: italic; margin: .5rem 0; padding-left: .8rem; }
  .tv-drop { border: 1.5px dashed rgba(255,255,255,.4); border-radius: 6px; padding: 2rem 1rem; text-align: center; }
  .tv-drop.over { border-color: var(--gold2, #e8c26b); background: rgba(255,255,255,.06); }
  .tv-q { font-size: .85rem; margin: 1rem 0; }
  .tv-q div { align-items: center; display: flex; gap: .7rem; padding: .25rem 0; }
  .tv-q progress { flex: 0 0 120px; height: 6px; }
  .tv-grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
  .tv-ph { background: rgba(0,0,0,.28); }
  .tv-ph .img { aspect-ratio: 4/3; background: rgba(255,255,255,.07); display: grid; place-items: center; }
  .tv-ph img { height: 100%; object-fit: cover; width: 100%; }
  .tv-ph .meta { font-size: .78rem; line-height: 1.5; padding: .6rem .7rem .8rem; }
  .tv-badge { border: 1px solid rgba(255,255,255,.35); border-radius: 999px; display: inline-block; font-size: .68rem; letter-spacing: .04em; padding: 0 .5rem; }
  .tv-badge.ok { border-color: #8fd19e; color: #b9ecc4; }
  .tv-badge.guess { border-color: #e8c26b; color: #f6e3a6; }
  .tv-field { display: block; margin: .6rem 0; }
  .tv-field span { display: block; font-size: .75rem; letter-spacing: .12em; opacity: .7; text-transform: uppercase; }
  .tv-field input, .tv-field select { background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.3); border-radius: 4px; color: inherit; font: inherit; padding: .55rem .7rem; width: min(100%, 26rem); }
  .tv-res { border-top: 1px solid rgba(255,255,255,.18); padding: .9rem 0; }
  .tv-res b { font-family: ${display}; font-size: 1.15rem; }
  .tv-err { color: #ffb4a8; }
  .atl { height: calc(100vh - 86px); min-height: 520px; pointer-events: none; position: relative; z-index: 2; }
  .atl > * { pointer-events: auto; }
  .atl .top { left: clamp(1rem, 4vw, 3rem); max-width: 30rem; position: absolute; top: 1.2rem; text-shadow: 0 2px 16px rgba(0,0,0,.8); }
  .atl .top .tv-h { font-size: clamp(1.8rem, 4vw, 2.8rem); }
  .atl .top .tv-sub { font-size: 1.15rem; margin: 0; }
  .atl .chips { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: flex-end; position: absolute; right: clamp(1rem, 4vw, 3rem); top: 1.4rem; }
  .atl .chip { background: rgba(14,10,6,.7); border: 1px solid rgba(246,227,166,.4); border-radius: 999px; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); color: #f3efe2; cursor: pointer; font: 500 .85rem ${sans}; padding: .45rem .95rem; }
  .atl .chip[aria-pressed="true"] { background: #f6e3a6; border-color: #f6e3a6; color: #3a2a12; }
  .atl .rail { bottom: 1.2rem; display: flex; gap: .6rem; left: 0; overflow-x: auto; padding: .3rem clamp(1rem, 4vw, 3rem); position: absolute; right: 0; scroll-snap-type: x proximity; }
  .atl .yr { align-self: center; color: #f6e3a6; flex: none; font-family: ${hand}; font-size: 1.5rem; padding: 0 .3rem; text-shadow: 0 2px 10px rgba(0,0,0,.8); }
  .atl .card { background: rgba(14,10,6,.78); border: 1px solid rgba(246,227,166,.3); border-radius: 8px; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: #fffdf8; cursor: pointer; flex: none; max-width: 240px; padding: .6rem .9rem; scroll-snap-align: start; text-align: left; }
  .atl .card b { display: block; font: 600 .9rem ${sans}; }
  .atl .card span { font-size: .75rem; opacity: .75; }
  .atl .none { background: rgba(14,10,6,.7); border-radius: 8px; left: 50%; padding: 1rem 1.4rem; position: absolute; top: 45%; transform: translate(-50%, -50%); }
  .atl .legend { bottom: 5.6rem; font-size: .72rem; left: clamp(1rem, 4vw, 3rem); opacity: .75; position: absolute; text-shadow: 0 1px 8px #000; }
  .tv-modal { align-items: center; background: rgba(5,6,14,.55); display: grid; inset: 0; padding: 1rem; place-items: center; position: fixed; z-index: 50; }
  .tv-modal > div { background: rgba(20,16,12,.92); border: 1px solid rgba(246,227,166,.3); border-radius: 10px; max-height: 92vh; overflow: auto; padding: 1.4rem 1.6rem; width: min(100%, 30rem); }
  .tv-trips { display: grid; gap: 1.4rem; }
  .tv-trip { background: none; border: 0; border-bottom: 1px solid rgba(255,255,255,.25); color: inherit; cursor: pointer; padding: 1.2rem 0; text-align: left; width: 100%; }
  .tv-trip:hover .tv-h { color: var(--gold2, #e8c26b); }
`;

const fmtDay = (iso) => new Date(iso + "T12:00:00");
const wd = (iso) => fmtDay(iso).toLocaleDateString("en-US", { weekday: "long" });
const md = (iso) => fmtDay(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" });
const hm = (local) => { const h = +local.slice(11, 13), m = local.slice(14, 16); return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`; };

// ---------- sign in ----------
function SignIn() {
  const [val, setVal] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    // the passcode is checked on the server (never in this code); it hands back a one-time token for a normal session
    try {
      const r = await fetch(`${process.env.GATSBY_SUPABASE_URL}/functions/v1/ash-travel-login`, { method: "POST", headers: { "Content-Type": "application/json", apikey: process.env.GATSBY_SUPABASE_ANON_KEY }, body: JSON.stringify({ passcode: val }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(r.status === 429 ? "Slow down, jaan. Try again in a few minutes." : r.status === 401 ? "Hmm, that's not it, jaan. Try again." : "Something went wrong. Try again in a moment.");
      const { error } = await supa().auth.verifyOtp({ token_hash: j.token_hash, type: "magiclink" });
      if (error) throw new Error("Something went wrong. Try again in a moment.");
    } catch (x) { setBusy(false); setErr(x.message); }
  };
  return (
    <Wrap>
      <h2 className="tv-h">Who's my baby princess, jaan?</h2>
      <p className="tv-sub">Whisper it and your journey opens.</p>
      <form onSubmit={go}>
        <label className="tv-field"><span>Passcode</span>
          <input type="password" required autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={val} onChange={(e) => setVal(e.target.value)} aria-label="Passcode" /></label>
        <Button type="submit" disabled={busy}>{busy ? "…" : "Come in"}</Button>
        {err ? <p className="tv-err" role="alert">{err}</p> : null}
      </form>
    </Wrap>
  );
}

// ---------- new trip (no code change needed for another trip) ----------
function NewTrip({ userId, onDone }) {
  const [f, setF] = useState({ title: "", subtitle: "", destination: "", start: "", end: "", together: false }), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      if (f.end < f.start) throw new Error("The end date is before the start.");
      const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(f.destination.split(",")[0])}&count=1`).then((r) => r.json()).catch(() => ({}));
      const hit = g.results?.[0], sb = supa();
      const slug = f.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + f.start.slice(0, 4);
      const { data: trip, error } = await sb.from("travel_trips").insert({ slug, title: f.title, subtitle: f.subtitle, destination: f.destination, lat: hit?.latitude ?? null, lng: hit?.longitude ?? null, timezone: hit?.timezone || "UTC", start_date: f.start, end_date: f.end, created_by: userId, ...(f.together ? { together: true } : {}) }).select().single();
      if (error) throw error;
      const days = []; for (let d = fmtDay(f.start), i = 0; d <= fmtDay(f.end); d.setDate(d.getDate() + 1), i++) days.push({ trip_id: trip.id, day: d.toISOString().slice(0, 10), position: i });
      const r = await sb.from("travel_itinerary_days").insert(days); if (r.error) throw r.error;
      onDone(trip.id);
    } catch (x) { setErr(x.message || "Couldn't create the trip."); setBusy(false); }
  };
  return (
    <form onSubmit={submit}>
      <h3 className="tv-h" style={{ fontSize: "1.6rem" }}>A new adventure</h3>
      {[["title", "Title", "text"], ["subtitle", "Subtitle (optional)", "text"], ["destination", "Destination (city, country)", "text"], ["start", "First day", "date"], ["end", "Last day", "date"]].map(([k, l, t]) => (
        <label className="tv-field" key={k}><span>{l}</span><input type={t} required={k !== "subtitle"} value={f[k]} onChange={set(k)} /></label>
      ))}
      <label style={{ display: "block", margin: ".8rem 0" }}><input type="checkbox" checked={f.together} onChange={set("together")} /> Bhimesh came too ♥</label>
      <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create trip"}</Button>{err ? <p className="tv-err" role="alert">{err}</p> : null}
    </form>
  );
}

// ---------- private details + sharing ----------
function Plans({ trip, isOwner }) {
  const [mem, setMem] = useState([]);
  useEffect(() => { if (isOwner) supa().from("travel_trip_members").select("*").eq("trip_id", trip.id).then(({ data }) => setMem(data || [])); }, [trip, isOwner]);
  const toggle = async (m, k) => { const v = !m[k]; setMem(mem.map((x) => (x.user_id === m.user_id ? { ...x, [k]: v } : x))); await supa().from("travel_trip_members").update({ [k]: v }).eq("trip_id", trip.id).eq("user_id", m.user_id); };
  const guests = mem.filter((m) => m.role === "viewer");
  if (!isOwner || !guests.length) return null; // nobody to share with yet: nothing to show
  return (
    <details style={{ marginTop: "2rem" }}><summary className="tv-note" style={{ cursor: "pointer" }}>Who can see what</summary>
      <p className="tv-wx">The itinerary is visible to everyone on the trip. Everything else stays hidden until you switch it on.</p>
      {guests.map((m, i) => (
        <fieldset key={m.user_id} style={{ border: 0, padding: 0 }}><legend className="tv-note">Guest {i + 1}</legend>
          {[["can_see_photos", "Photos and videos"], ["can_see_locations", "Where photos were taken"], ["can_see_reservations", "Flights, hotel and boarding passes"]].map(([k, l]) => (
            <label key={k} style={{ display: "block", margin: ".3rem 0" }}><input type="checkbox" checked={!!m[k]} onChange={() => toggle(m, k)} /> {l}</label>))}
        </fieldset>))}
    </details>
  );
}

// ---------- a trip ----------
function Trip({ trip, session, onBack, onMap }) {
  const [days, setDays] = useState([]), [acts, setActs] = useState([]), [photos, setPhotos] = useState([]), [role, setRole] = useState(null), [err, setErr] = useState("");
  useEffect(() => {
    const sb = supa();
    Promise.all([
      sb.from("travel_itinerary_days").select("*").eq("trip_id", trip.id).order("day"),
      sb.from("travel_activities").select("*").eq("trip_id", trip.id).order("position"),
      sb.from("travel_photos").select("*").eq("trip_id", trip.id),
      sb.from("travel_trip_members").select("role").eq("trip_id", trip.id).eq("user_id", session.user.id).maybeSingle()
    ]).then(([d, a, p, m]) => { const e = d.error || a.error || p.error; if (e) return setErr(e.message); setDays(d.data); setActs(a.data); setPhotos(p.data); setRole(m.data?.role || null); });
  }, [trip.id, session.user.id]);
  const canEdit = role === "owner" || role === "traveller";
  return (
    <div>
      <GhostButton onClick={onBack}>← Back to the map</GhostButton>
      <div style={{ height: "1rem" }} />
      {err ? <p className="tv-err" role="alert">{err}</p> : null}
      <Board trip={trip} userId={session.user.id} days={days} acts={acts} setActs={setActs} photos={photos} setPhotos={setPhotos} canEdit={canEdit} isOwner={role === "owner"} onMap={onMap} top={<Zone><Wallet trip={trip} days={days} userId={session.user.id} canEdit={canEdit} /><div className="side"><Suggestions trip={trip} days={days} /></div></Zone>} after={<><Foods trip={trip} /><Events trip={trip} /></>} />
      <Plans trip={trip} isOwner={role === "owner"} />
    </div>
  );
}

// ---------- home ----------
const yr = (s) => s.slice(0, 4), mo = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" });
const cityFocus = (tr) => (tr.lat != null ? { lat: tr.lat, lng: tr.lng, zoom: 12 } : null);

export default function Travel() {
  const [session, setSession] = useState(undefined), [trips, setTrips] = useState(null), [open, setOpen] = useState(null), [creating, setCreating] = useState(false), [tripMap, setTripMap] = useState(null), [filter, setFilter] = useState("all");
  const load = useCallback(async (selectId) => { const { data } = await supa().from("travel_trips").select("*").order("start_date"); setTrips(data || []); if (selectId) setOpen((data || []).find((x) => x.id === selectId) || null); setCreating(false); }, []);
  useEffect(() => {
    if (!hasConfig()) return setSession(null);
    const sb = supa();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    // the sign-in is kept on this device until the browser's site data is cleared; ask the browser not to evict it under storage pressure
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => { setSession(s); if (s) { try { navigator.storage?.persist?.(); } catch (e) { /* best effort */ } } });
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (session) load(); else setTrips(null); }, [session, load]);
  const shown = useMemo(() => (trips || []).filter((x) => filter === "all" || (filter === "together" ? x.together : !x.together)), [trips, filter]);
  const openTrip = useCallback((tr) => { try { window.history.replaceState(null, "", `#${tr.slug}`); } catch (e) { /* no history */ } setTripMap(null); setOpen(tr); window.scrollTo({ top: 0 }); }, []);
  const back = () => { try { window.history.replaceState(null, "", window.location.pathname); } catch (e) { /* no history */ } setOpen(null); setTripMap(null); };
  // a shared link (#trip-slug/...) opens that trip as soon as the trips are loaded
  useEffect(() => {
    if (!trips) return undefined;
    const run = () => { const slug = (window.location.hash || "").slice(1).split("/")[0], t = slug && trips.find((x) => x.slug === slug); if (t) setOpen((o) => (o && o.id === t.id ? o : t)); };
    run(); window.addEventListener("hashchange", run); // also when a link is opened while the page is already showing
    return () => window.removeEventListener("hashchange", run);
  }, [trips]);

  if (!hasConfig()) return <Page><Section><Wrap><p className="tv-note">The travel journal needs GATSBY_SUPABASE_URL and GATSBY_SUPABASE_ANON_KEY. See docs/ash-travel.md.</p></Wrap></Section></Page>;
  if (session === undefined) return <Page><Section><div style={{ minHeight: "40vh" }} aria-busy="true" /></Section></Page>;
  if (!session) return <Page><Section><SignIn /></Section></Page>;

  const focus = open ? tripMap?.focus || cityFocus(open) : null;
  const years = [...new Set(shown.map((x) => yr(x.start_date)))].sort().reverse();
  return (
    <>
      <WorldMap trips={shown} mode={open ? "trip" : "atlas"} focus={focus} pins={tripMap?.pins} onOpen={openTrip} />
      {open ? <Page><Section><Wrap><Trip trip={open} session={session} onBack={back} onMap={setTripMap} /></Wrap></Section></Page> : (
        <Wrap>
          <div className="atl">
            <div className="top"><h2 className="tv-h">Where we've been</h2><p className="tv-sub">Drag, scroll or pinch to explore. Tap a pin to open a trip.</p></div>
            <div className="chips" role="group" aria-label="Show">
              {[["all", "All trips"], ["together", "Together ♥"], ["solo", "Just me"]].map(([k, l]) => <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
              <button className="chip" onClick={() => setCreating(true)}>+ New trip</button>
              <button className="chip" onClick={async () => { await wipeWallet(); supa().auth.signOut(); }}>Sign out</button>
            </div>
            {trips && !shown.length ? <p className="none tv-sub">{trips.length ? "Nothing here with that filter." : "No trips yet. The first page is blank on purpose."}</p> : null}
            <p className="legend">Gold: her trips · Pink ♥: together · Dashed lines are illustrative, not a recorded route</p>
            <div className="rail" aria-label="All trips">
              {years.map((y) => <React.Fragment key={y}><span className="yr">{y}</span>{shown.filter((x) => yr(x.start_date) === y).sort((a, b) => b.start_date.localeCompare(a.start_date)).map((x) => <button key={x.id} className="card" onClick={() => openTrip(x)}><b>{x.together ? "♥ " : ""}{x.title}</b><span>{x.destination.split(",")[0]} · {mo(x.start_date)}</span></button>)}</React.Fragment>)}
            </div>
          </div>
          {creating ? <div className="tv-modal" role="dialog" aria-modal="true" onClick={() => setCreating(false)}><div onClick={(e) => e.stopPropagation()}><NewTrip userId={session.user.id} onDone={load} /><GhostButton onClick={() => setCreating(false)} style={{ marginTop: ".8rem" }}>Never mind</GhostButton></div></div> : null}
        </Wrap>
      )}
    </>
  );
}
