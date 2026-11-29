import React, { useEffect, useState } from "react";
import { Link } from "gatsby";
import styled, { keyframes } from "styled-components";
import { motion } from "framer-motion";
import useLocal from "./useLocal";
import { upcoming, daysUntil } from "./career/deadlines";
import { hubPath } from "./config";
import { Eyebrow, H3, Feature, display, accent, hand } from "./ui";

// One centrepiece per room, so no two rooms feel alike: a compass for Career, a garden for Practice.

// ---- Career: a compass whose needle swings toward the next deadline. North means "now"; the further away it is, the further it turns.
const Wrap = styled(Feature)`
  align-items: center; display: grid; gap: clamp(1.2rem, 4vw, 3rem); grid-template-columns: minmax(0, 260px) minmax(0, 1fr); margin-bottom: 1.6rem;
  @media (max-width: 640px) { grid-template-columns: 1fr; justify-items: center; text-align: center; }
  svg { filter: drop-shadow(0 12px 30px rgba(0, 0, 0, 0.5)); height: auto; max-width: 260px; width: 100%; }
  .n { color: var(--gold2); font-family: ${display}; font-size: clamp(3.4rem, 9vw, 5.6rem); font-weight: 500; line-height: 0.95; }
  .n small { color: var(--muted); font-family: ${accent}; font-size: 1.4rem; font-style: italic; margin-left: 0.5rem; }
`;
export function Compass() {
  const [next, setNext] = useState(null);
  useEffect(() => { setNext(upcoming()[0] || null); }, []);
  const left = next ? daysUntil(next.date) : null;
  const angle = next ? Math.min(left, 120) / 120 * 150 : 0; // degrees clockwise from north
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <Wrap>
      <svg viewBox="0 0 200 200" role="img" aria-label="A compass pointing to the next deadline">
        <circle cx="100" cy="100" r="96" fill="#0b1032" stroke="#e8c26b" strokeWidth="2" />
        <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(232,194,107,0.35)" strokeWidth="0.8" />
        {ticks.map((i) => <line key={i} x1="100" y1="12" x2="100" y2={i % 6 === 0 ? 22 : 17} stroke="#e8c26b" strokeOpacity={i % 6 === 0 ? 0.95 : 0.45} strokeWidth={i % 6 === 0 ? 1.6 : 0.8} transform={`rotate(${i * 5} 100 100)`} />)}
        {[["N", 0], ["E", 90], ["S", 180], ["W", 270]].map(([l, a]) => <text key={l} x="100" y="40" textAnchor="middle" fill="#f6e3a6" fontFamily="Bodoni Moda, serif" fontSize="14" fontWeight="600" transform={`rotate(${a} 100 100) rotate(${-a} 100 40)`}>{l}</text>)}
        <motion.g style={{ transformOrigin: "100px 100px" }} initial={{ rotate: -40 }} animate={{ rotate: angle }} transition={{ type: "spring", stiffness: 40, damping: 5, mass: 1.4, delay: 0.5 }}>
          <path d="M100 38 L108 100 L100 108 L92 100Z" fill="#f0aec3" />
          <path d="M100 162 L108 100 L100 108 L92 100Z" fill="#f6e3a6" opacity="0.9" />
        </motion.g>
        <circle cx="100" cy="100" r="6" fill="#0b1032" stroke="#e8c26b" strokeWidth="2" />
      </svg>
      <div>
        <Eyebrow>Next on the compass</Eyebrow>
        {next ? (<>
          <div className="n">{left}<small>{left === 1 ? "day" : "days"}</small></div>
          <H3 style={{ marginTop: "0.6rem" }}>{next.title}</H3>
          <p style={{ color: "var(--muted)", margin: 0 }}>The needle turns away from north as it gets further off. <Link to={hubPath("/career/")} state={{ tab: "deadlines" }}>All deadlines</Link></p>
        </>) : <H3>Nothing on the horizon. Breathe.</H3>}
      </div>
    </Wrap>
  );
}

// ---- Practice: every minute she logs grows something. One plant per thing she's learning; stems rise, leaves appear every 100 minutes,
// and the flower opens as the total passes 60.
export const skills = [["Violin", "#f0aec3"], ["Boxing", "#ff7b6b"], ["Painting", "#7ccdd3"], ["Skiing", "#bcd4ff"], ["Hiking", "#9bd19a"], ["Something new", "#f6e3a6"]];
const sway = keyframes`0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}`;
const Bed = styled.div`
  background: radial-gradient(ellipse at 50% 100%, rgba(80, 60, 30, 0.55), transparent 60%), linear-gradient(180deg, rgba(10, 16, 50, 0.7), rgba(8, 12, 36, 0.8)); border: 1px solid rgba(232, 194, 107, 0.25); border-radius: 14px; margin-bottom: 1.6rem; overflow: hidden; padding: 1rem 0.4rem 0.4rem;
  svg { display: block; height: auto; width: 100%; }
  .plant { animation: ${sway} 6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
  .lab { fill: #f6efdc; font-family: ${display}; font-size: 11px; text-anchor: middle; }
  .num { fill: #f6e3a6; font-family: ${accent}; font-size: 12px; font-style: italic; text-anchor: middle; }
  @media (prefers-reduced-motion: reduce) { .plant { animation: none; } }
  p { color: var(--muted); font-family: ${hand}; font-size: 1.35rem; margin: 0.3rem 0 0.6rem; text-align: center; }
`;
export function Garden() {
  const [log] = useLocal("ash-hub-practice-log-v1", []);
  const totals = Object.fromEntries(skills.map(([n]) => [n, 0]));
  log.forEach((e) => { if (totals[e.what] != null) totals[e.what] += Number(e.m) || 0; });
  const all = Object.values(totals).reduce((a, b) => a + b, 0);
  return (
    <Bed>
      <svg viewBox="0 0 600 250" role="img" aria-label="A garden that grows with the minutes she practises">
        <path d="M0 214 Q 150 204 300 214 T 600 212 V250 H0Z" fill="#2a1d12" opacity="0.85" />
        {skills.map(([name, color], i) => {
          const x = 55 + i * 98; const t = totals[name]; const h = 22 + Math.min(t, 600) / 600 * 130; const leaves = Math.min(5, Math.floor(t / 100)); const bloom = Math.min(1, t / 60);
          return (
            <g key={name}>
              <g className="plant" style={{ animationDelay: `${i * -1.1}s` }}>
                <motion.path d={`M${x} 214 C ${x - 6} ${214 - h * 0.5}, ${x + 6} ${214 - h * 0.7}, ${x} ${214 - h}`} stroke="#6fae6a" strokeWidth="3" fill="none" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 0.2 + i * 0.12, ease: "easeOut" }} />
                {Array.from({ length: leaves }, (_, k) => { const ly = 214 - (h * (k + 1)) / (leaves + 1); const dir = k % 2 ? 1 : -1; return <motion.path key={k} d={`M${x} ${ly} q ${dir * 22} -14 ${dir * 30} 2 q ${dir * -18} 8 ${dir * -30} -2`} fill="#7fc47a" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 + k * 0.15 }} style={{ transformBox: "fill-box", transformOrigin: `${dir > 0 ? "0%" : "100%"} 50%` }} />; })}
                <motion.g initial={{ scale: 0 }} animate={{ scale: 0.35 + bloom * 0.65 }} transition={{ delay: 1.3 + i * 0.1, type: "spring", stiffness: 120, damping: 10 }} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}>
                  {Array.from({ length: 6 }, (_, k) => <ellipse key={k} cx={x} cy={214 - h - 11} rx="6" ry="12" fill={color} opacity={0.35 + bloom * 0.6} transform={`rotate(${k * 60} ${x} ${214 - h})`} />)}
                  <circle cx={x} cy={214 - h} r="5.5" fill="#fff2c4" />
                </motion.g>
              </g>
              <text className="lab" x={x} y="235">{name === "Something new" ? "New" : name}</text>
              <text className="num" x={x} y="248">{t ? `${t} min` : "a seed"}</text>
            </g>
          );
        })}
      </svg>
      <p>{all ? `${all} minutes of growing. Look at it.` : "Log a session and watch something grow."}</p>
    </Bed>
  );
}
