import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { motion, AnimatePresence } from "framer-motion";
import useLocal from "./useLocal";
import { ragaVideos } from "./data/ragaVideos";
import { uid } from "./edit";
import { Button, GhostButton, display, accent, hand } from "./ui";

// A turntable that plays real YouTube videos. Paste any public YouTube link (a video or a playlist) to press a new record; the
// crate remembers them on her device. The video itself plays in the centre of the record (YouTube requires its player to stay
// visible, so it is never hidden or turned into an mp3), and the cover shows there while it's paused. The vinyl, tonearm and
// controls are ours; the sound comes from the official YouTube player.
let apiPromise = null;
function loadYT() {
  if (typeof window === "undefined") return Promise.reject();
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; document.head.appendChild(s);
    });
  }
  return apiPromise;
}

// Turn whatever she pastes into something playable: a video id, a playlist id, or both (a video inside a playlist).
export function parseYouTube(text) {
  const s = String(text || "").trim(); if (!s) return null;
  const list = (s.match(/[?&]list=([A-Za-z0-9_-]{10,})/) || [])[1];
  const vid = (s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/) || [])[1] || (/^[A-Za-z0-9_-]{11}$/.test(s) ? s : null);
  if (list && !vid) return { kind: "playlist", pid: list, url: `https://www.youtube.com/playlist?list=${list}` };
  if (vid) return { kind: "video", id: vid, url: `https://www.youtube.com/watch?v=${vid}` };
  return null;
}
async function lookup(url) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}

const seed = Object.entries(ragaVideos).slice(0, 8).map(([raga, v]) => ({ id: uid(), kind: "video", vid: v.id, title: v.title.replace(/\s*\|.*$/, ""), by: raga }));
const thumb = (r) => (r.thumb ? r.thumb : r.vid ? `https://i.ytimg.com/vi/${r.vid}/hqdefault.jpg` : "");
const mmss = (s) => { if (!isFinite(s) || s < 0) return "0:00"; const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`; };

const Deck = styled.div`
  .stage { display: grid; gap: clamp(1rem, 3vw, 2rem); grid-template-columns: minmax(0, 1fr); justify-items: center; }
  .plinth {
    background: linear-gradient(145deg, #3a2414, #1f130a 55%, #2d1c10); border: 1px solid color-mix(in srgb, var(--gold) 45%, transparent); border-radius: 22px;
    box-shadow: 0 40px 90px rgba(0, 0, 8, 0.65), inset 0 2px 0 rgba(255, 220, 160, 0.18), inset 0 0 60px rgba(0, 0, 0, 0.5); max-width: 680px; padding: clamp(1rem, 3vw, 1.8rem) clamp(1rem, 3vw, 1.8rem) 1rem; position: relative; width: 100%;
  }
  .plinth::before { background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.025) 0 2px, transparent 2px 7px); border-radius: inherit; content: ""; inset: 0; pointer-events: none; position: absolute; }
  .top { align-items: center; color: color-mix(in srgb, var(--gold2) 80%, transparent); display: flex; font-size: 0.68rem; font-weight: 700; justify-content: space-between; letter-spacing: 0.28em; margin-bottom: 0.9rem; position: relative; text-transform: uppercase; }
  .led { background: #3a3a3a; border-radius: 50%; box-shadow: 0 0 0 2px #151515; display: inline-block; height: 9px; margin-right: 0.6rem; transition: background 0.3s, box-shadow 0.3s; width: 9px; }
  .led[data-on="true"] { background: #ff5a5a; box-shadow: 0 0 0 2px #151515, 0 0 12px 2px rgba(255, 90, 90, 0.8); }
  .platter { aspect-ratio: 1; margin: 0 auto; max-width: 560px; position: relative; width: 100%; }
  .mat { background: radial-gradient(circle at 50% 50%, #1b1b1b, #0c0c0c); border-radius: 50%; box-shadow: 0 0 0 6px #2a2a2a, 0 0 0 7px #000, 0 12px 40px rgba(0, 0, 0, 0.7); inset: 0; position: absolute; }
  .rec { animation: rspin 3.2s linear infinite; animation-play-state: ${(p) => (p.$on ? "running" : "paused")}; border-radius: 50%; inset: 2%; position: absolute;
    background: repeating-radial-gradient(circle at 50% 50%, #0b0b12 0 2px, #1a1a28 2px 3px), conic-gradient(from 20deg, transparent 0 18%, rgba(255, 255, 255, 0.13) 24%, transparent 30% 68%, rgba(255, 255, 255, 0.1) 74%, transparent 80%); background-blend-mode: overlay; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05); }
  .rec::after { background: conic-gradient(from 0deg, rgba(246, 227, 166, 0), rgba(246, 227, 166, 0.2), rgba(246, 227, 166, 0) 25%, rgba(246, 227, 166, 0) 50%, rgba(246, 227, 166, 0.18) 62%, rgba(246, 227, 166, 0) 75%); border-radius: 50%; content: ""; inset: 0; position: absolute; }
  @keyframes rspin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .rec { animation: none; } }
  /* the centre of the record is the video: at least 200px, as YouTube requires, cropped to a circle */
  .lab { aspect-ratio: 1; background: #000; border: 3px solid #e8c26b; border-radius: 50%; box-shadow: 0 0 0 7px rgba(0, 0, 0, 0.55), 0 6px 22px rgba(0, 0, 0, 0.7); left: 50%; overflow: hidden; position: absolute; top: 50%; transform: translate(-50%, -50%); width: max(204px, 40%); z-index: 2; }
  .lab iframe { border: 0; height: 100%; left: 50%; position: absolute; top: 0; transform: translateX(-50%); width: 178%; }
  .cover { background: #111 center / cover; border: 0; cursor: pointer; inset: 0; padding: 0; position: absolute; width: 100%; z-index: 3; }
  .cover .pl { align-items: center; background: rgba(242, 108, 150, 0.92); border-radius: 50%; box-shadow: 0 6px 24px rgba(242, 108, 150, 0.55); display: flex; height: 58px; justify-content: center; left: 50%; margin: -29px 0 0 -29px; position: absolute; top: 50%; width: 58px; }
  .cover .pl svg { margin-left: 4px; }
  .spindle { background: radial-gradient(circle at 35% 30%, #fff, #bbb 60%, #666); border-radius: 50%; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.8); height: 12px; left: 50%; margin: -6px 0 0 -6px; position: absolute; top: 50%; width: 12px; z-index: 4; display: none; }
  .arm { height: 0; position: absolute; right: -3%; top: 3%; width: 0; z-index: 5; }
  .arm .base { background: radial-gradient(circle at 35% 30%, #f6e3a6, #a8782a 65%, #5a3f12); border-radius: 50%; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.7); height: 56px; left: -28px; position: absolute; top: -28px; width: 56px; }
  .arm .bar { background: linear-gradient(90deg, #d8d8d8, #8a8a8a); border-radius: 4px; box-shadow: 0 3px 6px rgba(0, 0, 0, 0.6); height: 7px; left: -4px; position: absolute; top: -3px; transform-origin: 3px 3px; width: clamp(150px, 46vw, 290px); }
  .arm .head { background: linear-gradient(180deg, #e8c26b, #8a6a22); border-radius: 3px; height: 22px; position: absolute; right: -10px; top: -8px; transform: rotate(8deg); width: 34px; }
  .ctl { align-items: center; display: grid; gap: 0.6rem 1rem; grid-template-columns: auto minmax(0, 1fr) auto; margin-top: 1rem; position: relative; }
  .btns { align-items: center; display: flex; gap: 0.5rem; }
  .rb { align-items: center; background: linear-gradient(180deg, #4a3a2a, #2a1e14); border: 1px solid color-mix(in srgb, var(--gold) 45%, transparent); border-radius: 50%; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 220, 160, 0.25); color: var(--gold2); cursor: pointer; display: inline-flex; height: 46px; justify-content: center; width: 46px; }
  .rb.big { background: linear-gradient(180deg, var(--gold2), var(--gold)); color: #1a1008; height: 58px; width: 58px; }
  .rb:hover { filter: brightness(1.15); }
  .seek { align-items: center; display: grid; gap: 0.15rem; }
  .seek input { accent-color: var(--gold); width: 100%; }
  .seek span { color: var(--muted); font-size: 0.74rem; font-variant-numeric: tabular-nums; display: flex; justify-content: space-between; }
  .vol { align-items: center; color: var(--gold2); display: flex; gap: 0.4rem; }
  .vol input { accent-color: var(--gold); width: 84px; }
  .np { margin: 0.9rem 0 0; position: relative; text-align: center; }
  .np b { color: var(--cream); display: block; font-family: ${display}; font-size: clamp(1.15rem, 3vw, 1.5rem); font-weight: 600; line-height: 1.2; }
  .np small { color: var(--muted); font-family: ${accent}; font-size: 1.05rem; font-style: italic; }
  .err { color: #ffb3b3; font-size: 0.88rem; margin: 0.5rem 0 0; text-align: center; }
  @media (max-width: 560px) { .ctl { grid-template-columns: 1fr; justify-items: center; } .seek { width: 100%; } }
`;
const Crate = styled.div`
  margin-top: 1.6rem;
  h3 { color: var(--cream); font-family: ${display}; font-size: 1.6rem; font-weight: 600; margin: 0 0 0.2rem; }
  .sub { color: var(--muted); margin: 0 0 1rem; }
  .row { display: flex; gap: 0.9rem; overflow-x: auto; padding: 0.6rem 0.2rem 1rem; scroll-snap-type: x proximity; scrollbar-color: color-mix(in srgb, var(--gold) 50%, transparent) transparent; }
  .sleeve { flex: none; position: relative; scroll-snap-align: start; width: 150px; }
  .sleeve button.pick { background: none; border: 0; color: inherit; cursor: pointer; display: block; font: inherit; padding: 0; text-align: left; width: 100%; }
  .sleeve .art { aspect-ratio: 1; background: linear-gradient(135deg, #2a1e3a, #14102a) center / cover; border-radius: 6px; box-shadow: 0 10px 22px rgba(0, 0, 0, 0.55); overflow: hidden; position: relative; transition: transform 0.35s cubic-bezier(.22,1,.36,1); }
  .sleeve .art::after { background: linear-gradient(120deg, rgba(255, 255, 255, 0.18), transparent 40%); content: ""; inset: 0; position: absolute; }
  .sleeve:hover .art { transform: translateY(-6px) rotate(-1.5deg); }
  .sleeve[data-on="true"] .art { box-shadow: 0 0 0 3px var(--gold), 0 14px 28px rgba(0, 0, 0, 0.6); }
  .sleeve .t { color: var(--cream); display: -webkit-box; font-size: 0.82rem; font-weight: 600; line-height: 1.3; margin-top: 0.5rem; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .sleeve .x { background: rgba(0, 0, 0, 0.6); border: 0; border-radius: 999px; color: #fff; cursor: pointer; font-size: 0.75rem; height: 24px; opacity: 0; position: absolute; right: 6px; top: 6px; transition: opacity 0.2s; width: 24px; z-index: 2; }
  .sleeve:hover .x, .sleeve .x:focus-visible { opacity: 1; }
  @media (hover: none) { .sleeve .x { opacity: 1; } }
  .add { background: rgba(255, 255, 255, 0.04); border: 2px dashed color-mix(in srgb, var(--gold) 55%, transparent); border-radius: 6px; flex: none; padding: 0.9rem; scroll-snap-align: start; width: 240px; }
  .add .hand { color: var(--rose); font-family: ${hand}; font-size: 1.5rem; margin: 0 0 0.3rem; }
  .add input { background: rgba(255, 255, 255, 0.08); border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent); border-radius: 10px; color: var(--cream); font: inherit; font-size: 0.88rem; margin-bottom: 0.5rem; min-height: 42px; padding: 0 0.7rem; width: 100%; }
  .add small { color: var(--muted); display: block; line-height: 1.4; margin-top: 0.5rem; }
  .add a { color: var(--gold2); }
`;

const icon = {
  play: <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>,
  pause: <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /></svg>,
  prev: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" fill="currentColor" /></svg>,
  next: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" fill="currentColor" /></svg>,
  vol: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8a5 5 0 010 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
};

export default function RecordPlayer() {
  const [crate, setCrate] = useLocal("ash-hub-crate-v1", seed);
  const [cur, setCur] = useState(0);
  const [vol, setVol] = useLocal("ash-hub-vol-v1", 70);
  const [playing, setPlaying] = useState(false);
  const [swap, setSwap] = useState(false);
  const [t, setT] = useState(0); const [dur, setDur] = useState(0);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const holder = useRef(null); const pl = useRef(null); const ready = useRef(false); const want = useRef(false); const crateRef = useRef(crate); const curRef = useRef(0);
  crateRef.current = crate; curRef.current = cur;
  const rec = crate[Math.min(cur, crate.length - 1)];

  const load = useCallback((r, autoplay) => {
    const p = pl.current; if (!p || !r || !ready.current) return;
    setErr(""); setT(0); setDur(0);
    const arg = r.kind === "playlist" ? { listType: "playlist", list: r.pid } : { videoId: r.vid };
    if (autoplay) { if (r.kind === "playlist") p.loadPlaylist(arg); else p.loadVideoById(r.vid); } else if (r.kind === "playlist") p.cuePlaylist(arg); else p.cueVideoById(r.vid);
  }, []);

  const go = useCallback((i, autoplay = true) => {
    const list = crateRef.current; if (!list.length) return;
    const n = (i + list.length) % list.length;
    want.current = autoplay; setCur(n); setSwap(true); setTimeout(() => setSwap(false), 1100);
    load(list[n], autoplay);
  }, [load]);

  // the YouTube player, created once
  useEffect(() => {
    let dead = false;
    loadYT().then((YT) => {
      if (dead || !holder.current) return;
      const first = crateRef.current[0];
      pl.current = new YT.Player(holder.current, {
        width: "356", height: "200",
        host: "https://www.youtube-nocookie.com",
        playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1, modestbranding: 1, fs: 0, iv_load_policy: 3, origin: window.location.origin },
        events: {
          onReady: (e) => { ready.current = true; e.target.setVolume(Number(vol) || 70); if (first) load(first, false); },
          onStateChange: (e) => {
            const s = e.data; // 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
            if (s === 1) { setPlaying(true); setErr(""); setDur(e.target.getDuration() || 0); }
            else if (s === 2 || s === 5) setPlaying(false);
            else if (s === 0) { setPlaying(false); const r = crateRef.current[curRef.current]; if (!r || r.kind !== "playlist") go(curRef.current + 1, true); }
          },
          onError: () => { setPlaying(false); setErr("That one can't be played here (the owner may have blocked embedding). Try another."); }
        }
      });
    }).catch(() => setErr("YouTube couldn't be reached. Check your connection."));
    return () => { dead = true; try { if (pl.current && pl.current.destroy) pl.current.destroy(); } catch (e) { /* ignore */ } pl.current = null; ready.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { try { if (ready.current && pl.current) pl.current.setVolume(Number(vol) || 0); } catch (e) { /* ignore */ } }, [vol]);
  useEffect(() => {
    if (!playing) return undefined;
    const i = setInterval(() => { const p = pl.current; if (p && p.getCurrentTime) { setT(p.getCurrentTime() || 0); const d = p.getDuration && p.getDuration(); if (d) setDur(d); } }, 500);
    return () => clearInterval(i);
  }, [playing]);

  const toggle = () => { const p = pl.current; if (!p || !ready.current) return; if (playing) p.pauseVideo(); else p.playVideo(); };
  const seek = (v) => { const p = pl.current; if (p && dur) { p.seekTo((v / 1000) * dur, true); setT((v / 1000) * dur); } };
  const progress = dur ? t / dur : 0;
  // the needle starts at the outer groove and moves inward as the track plays; at rest it sits off the record
  const armRot = playing && !swap ? 172 - progress * 27 : 80;

  const add = async (e) => {
    e.preventDefault();
    const p = parseYouTube(link); if (!p) { setErr("That doesn't look like a YouTube link. Paste the address of a video or playlist."); return; }
    setErr(""); setLink("");
    const id = uid();
    const base = p.kind === "playlist" ? { id, kind: "playlist", pid: p.pid, title: "A playlist", by: "" } : { id, kind: "video", vid: p.id, title: "A new record", by: "" };
    setCrate((c) => [...c, base]);
    const info = await lookup(p.url);
    if (info) setCrate((c) => c.map((r) => (r.id === id ? { ...r, title: info.title || r.title, by: info.author_name || "", thumb: info.thumbnail_url || "" } : r)));
    setTimeout(() => go(crateRef.current.length - 1, true), 80);
  };
  const remove = (id) => { setCrate((c) => c.filter((r) => r.id !== id)); setCur(0); };

  return (
    <Deck $on={playing}>
      <div className="stage">
        <div className="plinth">
          <div className="top"><span><i className="led" data-on={playing} />{playing ? "Playing" : "Ready"}</span><span>33⅓ · Ash's turntable</span></div>
          <div className="platter">
            <div className="mat" />
            <div className="rec" />
            <div className="lab">
              <div ref={holder} />
              <AnimatePresence>
                {!playing && rec && (
                  <motion.button key={rec.id} type="button" className="cover" aria-label={`Play ${rec.title}`} onClick={toggle} style={{ backgroundImage: thumb(rec) ? `url(${thumb(rec)})` : undefined }} initial={{ opacity: 0, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                    <span className="pl">{icon.play}</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
            <span className="spindle" />
            <div className="arm" aria-hidden="true">
              <div className="base" />
              <motion.div style={{ height: 0, position: "absolute", transformOrigin: "0 0", width: 0 }} animate={{ rotate: armRot }} transition={{ type: "spring", stiffness: 36, damping: 9, mass: 1.2 }}>
                <div className="bar"><div className="head" /></div>
              </motion.div>
            </div>
          </div>
          <p className="np"><b>{rec ? rec.title : "The crate is empty"}</b><small>{rec && rec.by ? rec.by : rec ? "" : "Press a record below"}</small></p>
          {err ? <p className="err" role="alert">{err}</p> : null}
          <div className="ctl">
            <div className="btns">
              <button type="button" className="rb" aria-label="Previous record" onClick={() => go(cur - 1, true)}>{icon.prev}</button>
              <button type="button" className="rb big" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>{playing ? icon.pause : icon.play}</button>
              <button type="button" className="rb" aria-label="Next record" onClick={() => go(cur + 1, true)}>{icon.next}</button>
            </div>
            <div className="seek"><input type="range" aria-label="Position" min="0" max="1000" value={Math.round(progress * 1000)} onChange={(e) => seek(+e.target.value)} /><span><span>{mmss(t)}</span><span>{mmss(dur)}</span></span></div>
            <label className="vol">{icon.vol}<input type="range" aria-label="Volume" min="0" max="100" value={vol} onChange={(e) => setVol(+e.target.value)} /></label>
          </div>
        </div>
      </div>

      <Crate>
        <h3>The crate</h3>
        <p className="sub">Tap a sleeve to drop the needle on it. Paste a YouTube link to press a new record.</p>
        <div className="row">
          {crate.map((r, i) => (
            <div key={r.id} className="sleeve" data-on={i === cur}>
              <button type="button" className="x" aria-label={`Remove ${r.title}`} onClick={() => remove(r.id)}>✕</button>
              <button type="button" className="pick" onClick={() => go(i, true)} aria-label={`Play ${r.title}`}>
                <div className="art" style={{ backgroundImage: thumb(r) ? `url(${thumb(r)})` : undefined }} />
                <div className="t">{r.title}</div>
              </button>
            </div>
          ))}
          <form className="add" onSubmit={add}>
            <p className="hand">Press a new record</p>
            <input aria-label="YouTube link" placeholder="Paste a YouTube link…" value={link} onChange={(e) => setLink(e.target.value)} />
            <Button type="submit" style={{ minHeight: 40, width: "100%" }}>Add to the crate</Button>
            <small>A video or a whole playlist. <a href="https://www.youtube.com/results?search_query=raga" target="_blank" rel="noopener noreferrer">Search YouTube ↗</a>, copy the address, paste it here.</small>
          </form>
        </div>
        {crate.length ? <GhostButton type="button" onClick={() => { if (window.confirm("Put the crate back to how it started?")) { setCrate(seed); setCur(0); } }}>Reset the crate</GhostButton> : null}
      </Crate>
    </Deck>
  );
}
