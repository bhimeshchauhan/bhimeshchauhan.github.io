import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import sky from "./data/sky.json";
import useLocal from "./useLocal";
import { GhostButton, Button, display, accent, hand } from "./ui";

// The real sky over Vancouver, BC (49.28° N, 123.12° W) for any night she picks, with the Moon, twilight, 1,600 stars and the
// constellations. Press play and the night turns. She can also join stars into a constellation of her own and name it; that is
// saved on her device. The maths is the standard low-precision astronomy (good to a fraction of a degree), not a toy.
const LAT = 49.2827, LON = -123.1207, TZ = "America/Vancouver";
const rad = Math.PI / 180;
const wrap = (d) => ((d % 360) + 360) % 360;

// A wall-clock time in Vancouver (daylight saving included) to a real moment.
function tzOffsetMin(ms) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms) / 60000;
}
export function vancouver(dateStr, minutes) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0) + minutes * 60000;
  return new Date(guess - tzOffsetMin(guess - tzOffsetMin(guess) * 60000) * 60000);
}

const julian = (date) => date.getTime() / 86400000 + 2440587.5;
function altAz(ra, dec, lst) {
  const ha = (lst - ra) * rad; const d = dec * rad; const la = LAT * rad;
  const alt = Math.asin(Math.sin(d) * Math.sin(la) + Math.cos(d) * Math.cos(la) * Math.cos(ha));
  const az = Math.atan2(-Math.cos(d) * Math.sin(ha), Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.sin(la) * Math.cos(ha));
  return [alt / rad, wrap(az / rad)];
}
function sunPos(dd) {
  const L = 280.46 + 0.9856474 * dd; const g = (357.528 + 0.9856003 * dd) * rad;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad; const eps = 23.439 * rad;
  return { lam: wrap(lam / rad), ra: wrap(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad), dec: Math.asin(Math.sin(eps) * Math.sin(lam)) / rad };
}
function moonPos(dd) {
  const L = 218.316 + 13.176396 * dd; const M = (134.963 + 13.064993 * dd) * rad; const F = (93.272 + 13.22935 * dd) * rad;
  const lon = (L + 6.289 * Math.sin(M)) * rad; const lat = 5.128 * Math.sin(F) * rad; const eps = 23.439 * rad;
  return {
    lon: wrap(lon / rad),
    ra: wrap(Math.atan2(Math.sin(lon) * Math.cos(eps) - Math.tan(lat) * Math.sin(eps), Math.cos(lon)) / rad),
    dec: Math.asin(Math.sin(lat) * Math.cos(eps) + Math.cos(lat) * Math.sin(eps) * Math.sin(lon)) / rad
  };
}
export function skyFacts(date) {
  const dd = julian(date) - 2451545.0; const s = sunPos(dd); const m = moonPos(dd);
  const lst = wrap(280.46061837 + 360.98564736629 * dd + LON);
  const el = wrap(m.lon - s.lam); const lit = (1 - Math.cos(el * rad)) / 2;
  const name = lit < 0.04 ? "new moon" : lit > 0.96 ? "full moon" : `${Math.abs(lit - 0.5) < 0.08 ? "first quarter" : lit < 0.5 ? "crescent" : "gibbous"}`;
  return { dd, s, m, lst, sunAlt: altAz(s.ra, s.dec, lst)[0], lit, waxing: el < 180, moonName: el < 180 || lit < 0.04 || lit > 0.96 ? name : name === "first quarter" ? "last quarter" : name };
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const stops = [[-18, [4, 6, 20], [8, 12, 36]], [-12, [9, 14, 48], [34, 30, 82]], [-6, [24, 28, 86], [150, 84, 120]], [0, [52, 74, 150], [244, 158, 110]], [8, [80, 130, 200], [250, 205, 160]]];
function skyColors(alt) {
  const a = Math.max(-18, Math.min(8, alt));
  for (let i = 0; i < stops.length - 1; i++) {
    if (a <= stops[i + 1][0]) { const t = (a - stops[i][0]) / (stops[i + 1][0] - stops[i][0]); return [mix(stops[i][1], stops[i + 1][1], t), mix(stops[i][2], stops[i + 1][2], t)]; }
  }
  return [stops[4][1], stops[4][2]];
}

const Box = styled.div`
  display: grid; gap: clamp(1rem, 3vw, 2rem); grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  @media (max-width: 860px) { grid-template-columns: 1fr; }
  .dome { aspect-ratio: 1; background: #05081a; border-radius: 50%; box-shadow: 0 0 0 1px rgba(232, 194, 107, 0.5), 0 0 0 9px rgba(232, 194, 107, 0.08), 0 40px 90px rgba(0, 0, 8, 0.65), 0 0 90px rgba(120, 140, 255, 0.18); overflow: hidden; position: relative; width: 100%; max-width: 640px; margin: 0 auto; }
  canvas { cursor: ${(p) => (p.$draw ? "crosshair" : "default")}; display: block; height: 100%; width: 100%; }
  .ctl { align-self: center; display: grid; gap: 1rem; }
  .big { color: var(--gold2); font-family: ${display}; font-size: clamp(2rem, 5vw, 3rem); font-weight: 600; line-height: 1.05; margin: 0; }
  .sub { color: var(--muted); font-family: ${accent}; font-size: 1.25rem; font-style: italic; margin: 0.3rem 0 0; }
  label { color: var(--gold); display: block; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.2em; margin-bottom: 0.4rem; text-transform: uppercase; }
  input[type="range"] { accent-color: var(--gold); width: 100%; }
  input[type="date"], input[type="text"] { background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(232, 194, 107, 0.35); border-radius: 12px; color: var(--cream); color-scheme: dark; font: inherit; min-height: 44px; padding: 0 0.9rem; width: 100%; }
  .row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .facts { color: var(--muted); font-size: 0.92rem; line-height: 1.6; margin: 0; }
  .facts b { color: var(--cream); }
  .hand { color: var(--rose); font-family: ${hand}; font-size: 1.5rem; margin: 0; }
`;

const fmt = (m) => { const h = Math.floor(m / 60) % 24; const mm = Math.round(m % 60); const ap = h >= 12 ? "pm" : "am"; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${ap}`; };
const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });

export default function OurSky({ initialDate = "2026-08-20", initialMinutes = 21 * 60 + 30 }) {
  const cv = useRef(null); const wrapRef = useRef(null);
  const [date, setDate] = useState(initialDate);
  const [minutes, setMinutes] = useState(initialMinutes); // minutes after midnight on `date`, 19:00 to 29:00 (5am next day)
  const [play, setPlay] = useState(false);
  const [draw, setDraw] = useState(false);
  const [mine, setMine] = useLocal("ash-hub-our-constellation-v1", { name: "", links: [] }); // links: [ra1, dec1, ra2, dec2]
  const [pending, setPending] = useState(null);
  const st = useRef({}); // what the draw loop reads
  const proj = useRef([]); // projected stars of the last frame: [x, y, ra, dec, mag, alt]

  const when = vancouver(date, minutes);
  const facts = skyFacts(when);
  st.current = { when, facts, mine, pending, draw };

  useEffect(() => { if (minutes < 19 * 60) setMinutes(19 * 60); }, [minutes]);
  // Press play and the night turns (about an hour every two seconds).
  useEffect(() => {
    if (!play) return undefined;
    let raf; let last = performance.now();
    const tick = (now) => { const dt = now - last; last = now; setMinutes((m) => { const n = m + dt / 33; return n > 29 * 60 ? 19 * 60 : n; }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play]);

  const paint = useCallback((t) => {
    const c = cv.current; if (!c) return;
    const box = c.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(box.width * dpr); if (!W) return;
    if (c.width !== W) { c.width = W; c.height = W; }
    const ctx = c.getContext("2d"); const { when: w, facts: f, mine: me, pending: pen } = st.current;
    const R = W / 2; const cx = R; const cy = R; const rr = R * 0.93; // the sky disc, leaving room for the compass letters
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, W);
    const [zen, hor] = skyColors(f.sunAlt);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, rgb(zen)); g.addColorStop(0.7, rgb(mix(zen, hor, 0.45))); g.addColorStop(1, rgb(hor));
    ctx.fillStyle = "#04061a"; ctx.fillRect(0, 0, W, W);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    const P = (alt, az) => { const r = ((90 - alt) / 90) * rr; return [cx - r * Math.sin(az * rad), cy - r * Math.cos(az * rad)]; };
    const vis = Math.max(0, Math.min(1, (-f.sunAlt - 3) / 11)); // stars fade out in daylight
    // the Milky Way, a faint band: points along the galactic plane
    if (vis > 0.3) {
      ctx.globalAlpha = 0.07 * vis; ctx.fillStyle = "#cfd8ff";
      for (let l = 0; l < 360; l += 3) {
        const q = (122.932 - l) * rad; const dN = 27.128 * rad; // the galactic plane, from the galactic pole at RA 192.86°, Dec +27.13°
        const dec = Math.asin(Math.cos(dN) * Math.cos(q)) / rad;
        const ra = wrap(192.859 + Math.atan2(Math.sin(q), -Math.sin(dN) * Math.cos(q)) / rad);
        const [al, az] = altAz(ra, dec, f.lst); if (al < 0) continue; const [x, y] = P(al, az);
        ctx.beginPath(); ctx.arc(x, y, rr * 0.07, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // constellation lines
    ctx.lineWidth = Math.max(1, dpr * 0.8); ctx.strokeStyle = `rgba(232,194,107,${0.22 * vis})`;
    sky.lines.forEach((seg) => {
      ctx.beginPath(); let pen2 = false;
      seg.forEach(([ra, dec]) => { const [al, az] = altAz(ra, dec, f.lst); if (al < -1) { pen2 = false; return; } const [x, y] = P(al, az); if (pen2) ctx.lineTo(x, y); else ctx.moveTo(x, y); pen2 = true; });
      ctx.stroke();
    });
    // stars
    const out = [];
    sky.stars.forEach(([ra, dec, mag], i) => {
      const [al, az] = altAz(ra, dec, f.lst); if (al < 0) return;
      const [x, y] = P(al, az); out.push([x, y, ra, dec, mag, al]);
      const tw = 0.82 + 0.18 * Math.sin(t / 400 + i * 1.7);
      const a = Math.min(1, (5.4 - mag) / 3.2) * vis * (mag < 2.5 ? 1 : tw) * Math.min(1, al / 6 + 0.3);
      const r = Math.max(0.5, (5.3 - mag) * 0.5) * dpr * (W / 900 + 0.55);
      if (mag < 2.2) { const gg = ctx.createRadialGradient(x, y, 0, x, y, r * 5); gg.addColorStop(0, `rgba(255,244,214,${0.5 * a})`); gg.addColorStop(1, "rgba(255,244,214,0)"); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = `rgba(255,250,235,${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    proj.current = out;
    // names of the brightest stars
    if (vis > 0.5) {
      ctx.font = `italic ${Math.round(W / 46)}px ${accent}`; ctx.fillStyle = `rgba(246,227,166,${0.7 * vis})`;
      Object.entries(sky.names).forEach(([i, nm]) => { const s = sky.stars[+i]; const [al, az] = altAz(s[0], s[1], f.lst); if (al < 4) return; const [x, y] = P(al, az); ctx.fillText(nm, x + 8 * dpr, y - 6 * dpr); });
    }
    // her constellation
    if (me.links.length) {
      ctx.strokeStyle = "rgba(240,174,195,0.95)"; ctx.lineWidth = 2 * dpr; ctx.shadowColor = "rgba(240,174,195,0.9)"; ctx.shadowBlur = 12 * dpr;
      let sx = 0; let sy = 0; let n = 0;
      me.links.forEach(([r1, d1, r2, d2]) => {
        const a1 = altAz(r1, d1, f.lst); const a2 = altAz(r2, d2, f.lst); if (a1[0] < 0 && a2[0] < 0) return;
        const p1 = P(a1[0], a1[1]); const p2 = P(a2[0], a2[1]); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); sx += p1[0] + p2[0]; sy += p1[1] + p2[1]; n += 2;
        [p1, p2].forEach((p) => { ctx.fillStyle = "#ffd6e3"; ctx.beginPath(); ctx.arc(p[0], p[1], 3.2 * dpr, 0, Math.PI * 2); ctx.fill(); });
      });
      ctx.shadowBlur = 0;
      if (me.name && n) { ctx.font = `${Math.round(W / 15)}px ${hand}`; ctx.fillStyle = "#ffd6e3"; ctx.textAlign = "center"; ctx.fillText(me.name, sx / n, sy / n - W / 28); ctx.textAlign = "start"; }
    }
    if (pen) { const [al, az] = altAz(pen[0], pen[1], f.lst); const [x, y] = P(al, az); ctx.strokeStyle = "#ffd6e3"; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(x, y, 9 * dpr + Math.sin(t / 200) * 2 * dpr, 0, Math.PI * 2); ctx.stroke(); }
    // the Moon, shaded to its real phase, its bright edge turned toward the Sun
    const [mal, maz] = altAz(f.m.ra, f.m.dec, f.lst);
    if (mal > -1) {
      const [mx, my] = P(mal, maz); const [sal, saz] = altAz(f.s.ra, f.s.dec, f.lst); const [sx2, sy2] = P(sal, saz);
      const ang = Math.atan2(sy2 - my, sx2 - mx); const mr = W * 0.026;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(ang);
      const halo = ctx.createRadialGradient(0, 0, mr * 0.8, 0, 0, mr * 4); halo.addColorStop(0, `rgba(255,248,225,${0.3 * (0.35 + vis * 0.65)})`); halo.addColorStop(1, "rgba(255,248,225,0)"); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, mr * 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1d2240"; ctx.beginPath(); ctx.arc(0, 0, mr, 0, Math.PI * 2); ctx.fill();
      const k = 1 - 2 * f.lit; // -1 full .. 1 new
      ctx.fillStyle = "#fbf2d2"; ctx.beginPath(); ctx.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2, false); ctx.ellipse(0, 0, Math.abs(k) * mr, mr, 0, Math.PI / 2, -Math.PI / 2, k > 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // the Sun's glow when it is just below the horizon
    if (f.sunAlt > -10) { const [sal, saz] = altAz(f.s.ra, f.s.dec, f.lst); const r0 = rr * 1.0; const a = (90 - Math.max(sal, -10)) / 90 * rr; const x = cx - a * Math.sin(saz * rad); const y = cy - a * Math.cos(saz * rad); const gl = ctx.createRadialGradient(x, y, 0, x, y, r0 * 0.6); gl.addColorStop(0, `rgba(255,190,120,${Math.min(0.75, (f.sunAlt + 10) / 14)})`); gl.addColorStop(1, "rgba(255,190,120,0)"); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, W); }
    ctx.restore();
    // the horizon ring and the compass
    ctx.strokeStyle = "rgba(232,194,107,0.55)"; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f6e3a6"; ctx.font = `600 ${Math.round(W / 30)}px ${display}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([l, a]) => { ctx.fillText(l, cx - (rr + R * 0.035) * Math.sin(a * rad), cy - (rr + R * 0.035) * Math.cos(a * rad)); });
    ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
  }, []);

  useEffect(() => {
    let raf; const loop = (t) => { paint(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paint]);

  // Drawing her constellation: tap a star to start, tap more to join them, tap empty sky to stop.
  const onClick = (e) => {
    if (!st.current.draw) return;
    const c = cv.current; const r = c.getBoundingClientRect(); const k = c.width / r.width;
    const x = (e.clientX - r.left) * k; const y = (e.clientY - r.top) * k;
    let best = null; let bd = (c.width / 24) ** 2;
    proj.current.forEach((p) => { if (p[4] > 4.4) return; const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = p; } });
    if (!best) { setPending(null); return; }
    const here = [best[2], best[3]];
    if (pending && (pending[0] !== here[0] || pending[1] !== here[1])) setMine((m) => ({ ...m, links: [...m.links, [pending[0], pending[1], here[0], here[1]]] }));
    setPending(here);
  };

  const mins = Math.round(minutes);
  return (
    <Box $draw={draw}>
      <div className="dome" ref={wrapRef}><canvas ref={cv} onClick={onClick} role="img" aria-label={`The sky over Vancouver on ${nice(date)} at ${fmt(mins)}`} /></div>
      <div className="ctl">
        <div>
          <p className="big">{nice(date)}</p>
          <p className="sub">{fmt(mins)} · looking up from Vancouver, BC</p>
        </div>
        <div>
          <label htmlFor="sky-time">Time of night</label>
          <input id="sky-time" type="range" min={19 * 60} max={29 * 60} step="5" value={Math.min(Math.max(mins, 19 * 60), 29 * 60)} onChange={(e) => { setPlay(false); setMinutes(+e.target.value); }} />
          <div className="row" style={{ justifyContent: "space-between" }}><small style={{ color: "var(--muted)" }}>7 pm</small><small style={{ color: "var(--muted)" }}>midnight</small><small style={{ color: "var(--muted)" }}>5 am</small></div>
        </div>
        <div className="row">
          <Button type="button" onClick={() => setPlay((p) => !p)}>{play ? "Pause the night" : "Play the night"}</Button>
          <GhostButton type="button" onClick={() => { setDate("2026-08-20"); setMinutes(21 * 60 + 30); setPlay(false); }}>The night we met</GhostButton>
        </div>
        <div>
          <label htmlFor="sky-date">Any other night</label>
          <input id="sky-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </div>
        <p className="facts">The Moon is <b>{Math.round(facts.lit * 100)}% lit</b> ({facts.moonName}). {facts.sunAlt > 0 ? "The sun is still up." : facts.sunAlt > -6 ? "The last of the light is going." : facts.sunAlt > -18 ? "Twilight is deepening." : "It's fully dark."}</p>
        <div style={{ borderTop: "1px solid rgba(232,194,107,.2)", paddingTop: "1rem" }}>
          <p className="hand">Make our constellation</p>
          <p className="facts" style={{ marginBottom: "0.7rem" }}>Press draw, then tap stars to join them. Name it. It stays on this device.</p>
          <div className="row">
            <GhostButton type="button" aria-pressed={draw} onClick={() => { setDraw((d) => !d); setPending(null); }}>{draw ? "Done drawing" : "Draw"}</GhostButton>
            <GhostButton type="button" onClick={() => { setMine((m) => ({ ...m, links: m.links.slice(0, -1) })); setPending(null); }} disabled={!mine.links.length}>Undo</GhostButton>
            <GhostButton type="button" onClick={() => { setMine({ name: "", links: [] }); setPending(null); }} disabled={!mine.links.length && !mine.name}>Clear</GhostButton>
          </div>
          <input type="text" aria-label="Name your constellation" placeholder="Name it…" maxLength={28} value={mine.name} onChange={(e) => setMine((m) => ({ ...m, name: e.target.value }))} style={{ marginTop: "0.7rem" }} />
        </div>
      </div>
    </Box>
  );
}
