import React, { useEffect, useRef, useState } from "react";
import styled, { createGlobalStyle } from "styled-components";
import INSPO from "./inspiration.json";

// The atlas: ONE map that stays behind everything. Zoomed out it is the home screen (a pin per trip, arcs from home);
// zoom into a pin and the same map becomes the frosted backdrop of that trip, and a photo zooms it to the spot.
// MapLibre + OpenFreeMap (free, no key, built for this). maplibre-gl loads only on this page, on demand. Zoom is capped at 15,
// so tile requests never reveal a more precise location than a few streets.
export const HOME = { lat: 49.2827, lng: -123.1207 }; // Vancouver: arcs start here (illustrative, not a recorded route)
const STYLE = "https://tiles.openfreemap.org/styles/dark";

const Frame = styled.div`
  background: #0b0d14; inset: 0; position: fixed; z-index: 0;
  .gl { inset: 0; position: absolute; transition: filter .9s ease; }
  &.trip .gl { filter: blur(2.5px) brightness(2.6) contrast(1.2) saturate(1.3); }
  &.trip { pointer-events: none; }
  .grain { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E"); inset: 0; mix-blend-mode: multiply; opacity: 0; pointer-events: none; position: absolute; transition: opacity .9s; }
  .veil { background: radial-gradient(ellipse at 50% 40%, transparent 40%, rgba(5,6,14,.6)); inset: 0; pointer-events: none; position: absolute; transition: background .9s; }
  &.trip .veil { background: rgba(10,12,22,.1); }
  .maplibregl-ctrl-attrib { background: rgba(0,0,0,.35) !important; color: rgba(255,255,255,.6); font-size: 10px; }
  .maplibregl-ctrl-attrib a { color: inherit; }
`;
const Pins = createGlobalStyle`
  .atl-pin { background: none; border: 0; cursor: pointer; display: flex; align-items: center; gap: 8px; padding: 0; transform: translate(0, 0); }
  .atl-pin .dot { background: #f6e3a6 center/cover; border: 2px solid #3a2a12; border-radius: 50%; box-shadow: 0 0 0 5px rgba(246,227,166,.22), 0 4px 14px rgba(0,0,0,.6); flex: none; height: 16px; width: 16px; }
  .atl-pin.img .dot { border-color: #fffdf8; height: 40px; width: 40px; }
  .atl-pin.tog .dot { background-color: #ff8fa3; border-color: #fff; box-shadow: 0 0 0 5px rgba(255,143,163,.28), 0 4px 14px rgba(0,0,0,.6); }
  .atl-pin .lbl { background: rgba(14,10,6,.78); border: 1px solid rgba(246,227,166,.35); border-radius: 6px; color: #fffdf8; font: 600 12px "DM Sans", sans-serif; max-width: 190px; padding: 4px 8px; text-align: left; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
  .atl-pin .lbl i { display: block; font-style: normal; font-weight: 400; opacity: .75; }
  .atl-pin:hover .dot, .atl-pin:focus-visible .dot { transform: scale(1.15); }
  .det-pin { background: #f6e3a6; border: 2px solid #3a2a12; border-radius: 50%; height: 10px; width: 10px; }
  .det-pin.photo { background: #fffdf8; }
  .det-pin.now { animation: detPulse 1.8s ease-out infinite; background: #ff8fa3; height: 18px; width: 18px; }
  @keyframes detPulse { 0% { box-shadow: 0 0 0 0 rgba(255,143,163,.7); } 100% { box-shadow: 0 0 0 28px rgba(255,143,163,0); } }
`;

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const short = (a, b) => { const f = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" }); return f(a) === f(b) ? f(a) : `${f(a)} – ${f(b)}`; };
const placeOf = (t) => (t.destination || "").split(",")[0];

// a gentle curve from home to a trip, as a list of [lng, lat]
function arc(to) {
  const pts = [], dl = ((((to.lng - HOME.lng) % 360) + 540) % 360) - 180, dist = Math.hypot(dl, to.lat - HOME.lat), bulge = Math.min(14, dist * 0.18);
  for (let i = 0; i <= 48; i++) { const t = i / 48; pts.push([HOME.lng + dl * t, HOME.lat + (to.lat - HOME.lat) * t + Math.sin(Math.PI * t) * bulge]); }
  return pts;
}

export default function WorldMap({ trips, mode, focus, pins = [], onOpen }) {
  const box = useRef(), map = useRef(), lib = useRef(), tripMarks = useRef([]), detMarks = useRef([]);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const onOpenRef = useRef(onOpen); onOpenRef.current = onOpen;

  useEffect(() => {
    let dead = false;
    Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl.css")]).then(([m]) => {
      if (dead) return;
      const gl = m.default || m; lib.current = gl;
      try {
        const mp = new gl.Map({ container: box.current, style: STYLE, center: [-60, 28], zoom: 1.3, minZoom: 1, maxZoom: 15, attributionControl: { compact: true }, renderWorldCopies: true });
        mp.dragRotate.disable(); mp.touchZoomRotate.disableRotation();
        mp.on("load", () => { mp.addSource("arcs", { type: "geojson", data: { type: "FeatureCollection", features: [] } }); mp.addLayer({ id: "arcs", type: "line", source: "arcs", paint: { "line-color": "#f6e3a6", "line-opacity": 0.45, "line-width": 1.6, "line-dasharray": [2, 3] } }); setReady(true); });
        mp.on("error", (e) => { if (e?.error?.status === 403 || e?.error?.status === 429) setFailed(true); });
        map.current = mp;
      } catch (e) { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { dead = true; map.current?.remove(); map.current = null; };
  }, []);

  // trip pins + arcs (atlas); rebuilt when the (filtered) list changes
  useEffect(() => {
    if (!ready) return;
    const gl = lib.current, mp = map.current;
    tripMarks.current.forEach((x) => x.remove()); tripMarks.current = [];
    const list = (trips || []).filter((t) => t.lat != null && t.lng != null);
    mp.getSource("arcs")?.setData({ type: "FeatureCollection", features: list.map((t) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: arc(t) } })) });
    list.forEach((t) => {
      const cover = t.cover?.startsWith("inspo:") ? INSPO.find((x) => x.id === t.cover.slice(6)) : null;
      const el = document.createElement("button");
      el.className = `atl-pin${t.together ? " tog" : ""}${cover ? " img" : ""}`; el.type = "button";
      el.setAttribute("aria-label", `${t.title}, ${placeOf(t)}`);
      const dot = document.createElement("span"); dot.className = "dot"; if (cover) dot.style.backgroundImage = `url(${cover.src})`;
      const lbl = document.createElement("span"); lbl.className = "lbl";
      const b = document.createElement("b"); b.textContent = (t.together ? "♥ " : "") + t.title; const i = document.createElement("i"); i.textContent = `${placeOf(t)} · ${short(t.start_date, t.end_date)}`;
      lbl.append(b, i); el.append(dot, lbl);
      el.addEventListener("click", (e) => { e.stopPropagation(); onOpenRef.current?.(t); });
      tripMarks.current.push(new gl.Marker({ element: el, anchor: "left", offset: [-8, 0] }).setLngLat([t.lng, t.lat]).addTo(mp));
    });
  }, [ready, trips]);

  // atlas vs trip: interactivity, marker visibility, and where the camera goes
  useEffect(() => {
    if (!ready) return;
    const mp = map.current, atlas = mode === "atlas", on = atlas ? "enable" : "disable", dur = reduced() ? 0 : 1800;
    ["scrollZoom", "dragPan", "doubleClickZoom", "keyboard"].forEach((h) => mp[h][on]()); mp.touchZoomRotate[on](); if (atlas) mp.touchZoomRotate.disableRotation();
    tripMarks.current.forEach((x) => (x.getElement().style.display = atlas ? "" : "none"));
    mp.setLayoutProperty("arcs", "visibility", atlas ? "visible" : "none");
    const none = { top: 0, bottom: 0, left: 0, right: 0 };
    if (atlas) {
      const list = (trips || []).filter((t) => t.lat != null);
      if (!list.length) mp.flyTo({ center: [-60, 28], zoom: 1.3, padding: none, duration: dur });
      else {
        const b = list.reduce((bb, t) => bb.extend([t.lng, t.lat]), new lib.current.LngLatBounds([HOME.lng, HOME.lat], [HOME.lng, HOME.lat]));
        mp.fitBounds(b, { padding: { top: 150, bottom: 170, left: 90, right: 90 }, maxZoom: 5, duration: dur });
      }
    } else if (focus) {
      // a photo's spot is placed beside the open photo, not hidden behind it
      const pad = focus.beside ? (window.innerWidth > 900 ? { ...none, left: window.innerWidth * 0.6 } : { ...none, top: window.innerHeight * 0.76 }) : none;
      mp.flyTo({ center: [focus.lng, focus.lat], zoom: Math.min(15, focus.zoom), padding: pad, duration: dur, essential: false });
    }
  }, [ready, mode, focus?.lat, focus?.lng, focus?.zoom, focus?.beside, trips]); // eslint-disable-line

  // little dots for the open trip: planned places, photos with GPS, and a pulse where the open photo was taken
  useEffect(() => {
    if (!ready) return;
    detMarks.current.forEach((x) => x.remove()); detMarks.current = [];
    if (mode !== "trip") return;
    pins.forEach((p) => { const el = document.createElement("span"); el.className = `det-pin ${p.kind || ""}`; detMarks.current.push(new lib.current.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map.current)); });
  }, [ready, mode, JSON.stringify(pins)]); // eslint-disable-line

  return (
    <Frame className={mode === "trip" ? "trip" : "atlas"} aria-hidden={mode === "trip"}>
      <Pins />
      <div className="gl" ref={box} />
      <div className="veil" /><div className="grain" />
      {failed ? <span style={{ bottom: 8, color: "#ffd0a8", font: "12px sans-serif", left: 10, position: "absolute" }}>The map couldn't load, so the pins are hidden. The trips are in the list below.</span> : null}
    </Frame>
  );
}
