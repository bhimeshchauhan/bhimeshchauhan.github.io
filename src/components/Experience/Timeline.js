import React, { useRef, useState } from "react";
import styled from "styled-components";
import { AnimatePresence, motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";

// Experience timeline: a sticky "who / when" panel on the left that swaps as you scroll, and a normal-scrolling column of cards on the right
// joined by a progress line that fills with the scroll. Nothing is pinned or trapped: the page scrolls like any other, so long jobs just scroll.
const hue = (i) => 205 + i * 23;
const EASE = [0.22, 1, 0.36, 1];
// How each logo reads on the dark page: "mono" = white silhouette (dark artwork), "solid" = opaque square shown as is, otherwise original colours.
const MODE = { "Rare Days": "solid", BenchSci: "solid", DataRobot: "mono", Pitchly: "mono", Preply: "mono", "Scrubs Co-Pilot": "mono" };

const Section = styled.section`
  display: grid;
  gap: 4rem;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  margin-top: 2.5rem;
  @media (max-width: 800px) {
    gap: 0;
    grid-template-columns: minmax(0, 1fr);
    margin-top: 1.25rem;
    /* phones: the who/when panel becomes a slim bar that stays under the nav while the cards scroll beneath it */
    .tl-side { background: rgba(7, 8, 12, 0.92); border-bottom: 1px solid var(--line); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); height: auto; margin: 0 -1rem; max-height: none; padding: 0 1rem; top: 4.4rem; z-index: 5; }
    .tl-glow, .tl-count { display: none; }
    .tl-who { align-items: center; flex-direction: row; gap: 0.9rem; padding: 0.6rem 0; }
    .tl-logo { flex: none; height: 40px; max-width: none; width: 96px; }
    .tl-logo img.solid { border-radius: 10px; max-height: 40px; }
    .tl-echo { display: none; }
    .tl-range { font-size: 0.95rem; margin: 0; }
    .tl-co { font-size: 0.9rem; }
    .tl-who > div:last-child, .tl-who > a, .tl-who > span.co { margin-left: auto; text-align: right; }
    .tl-list { padding-left: 2rem; padding-top: 1.5rem; }
    .tl-node { left: -1.9rem; }
    .tl-item { padding-bottom: 3rem; }
    .tl-item h3 { font-size: 1.5rem; }
    .tl-desc p, .tl-desc li { font-size: 0.97rem; }
  }
  .tl-side { align-self: start; height: calc(100vh - 9rem); max-height: 640px; position: sticky; top: 7rem; }
  .tl-glow { -webkit-mask-image: radial-gradient(closest-side, #000, transparent); inset: -35% -25%; mask-image: radial-gradient(closest-side, #000, transparent); pointer-events: none; position: absolute; transition: background 0.8s; z-index: 0; }
  .tl-who { display: flex; flex-direction: column; height: 100%; justify-content: center; position: relative; z-index: 1; }
  .tl-count { color: var(--muted); font: 600 0.8rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.2em; margin-bottom: 1.6rem; }
  .tl-count b { color: var(--ink); font-size: 1.6rem; letter-spacing: 0; margin-right: 0.3rem; }
  .tl-logo { align-items: center; display: flex; height: 150px; justify-content: flex-start; max-width: 340px; width: 100%; }
  .tl-logo img { display: block; max-height: 100%; max-width: 100%; object-fit: contain; object-position: left center; }
  .tl-logo img.mono, .tl-echo.mono { filter: brightness(0) invert(1); }
  .tl-logo img.solid { border-radius: 22px; max-height: 130px; }
  .tl-echo { left: -12%; mask-image: radial-gradient(closest-side, #000 30%, transparent 100%); -webkit-mask-image: radial-gradient(closest-side, #000 30%, transparent 100%); max-width: none; opacity: 0.1; pointer-events: none; position: absolute; top: 50%; transform: translateY(-50%); width: 125%; z-index: 0; }
  .tl-echo.mono { opacity: 0.08; }
  .tl-echo.solid { border-radius: 40px; opacity: 0.07; }
  .tl-range { font: 700 clamp(1.5rem, 2.6vw, 2.2rem) / 1.1 "Space Grotesk", "Inter", sans-serif; letter-spacing: -0.03em; margin: 1.8rem 0 0.4rem; }
  .tl-co { color: var(--ink); font-size: 1.15rem; text-decoration: none; }
  a.co:hover { color: var(--accent); }
  .tl-list { position: relative; padding-left: 3rem; }
  .tl-rail, .tl-fill { left: 0.55rem; position: absolute; top: 0.6rem; bottom: 0.6rem; width: 2px; }
  .tl-rail { background: var(--line); }
  .tl-rail, .tl-fill { -webkit-mask-image: linear-gradient(transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(transparent, #000 7%, #000 93%, transparent); }
  .tl-fill { background: linear-gradient(var(--accent), #7c8cff); transform-origin: 50% 0; }
  .tl-item { padding: 0 0 6.5rem; position: relative; }
  .tl-item:last-child { padding-bottom: 2rem; }
  .tl-node { background: var(--bg); border: 2px solid var(--line); border-radius: 50%; height: 18px; left: -2.9rem; position: absolute; top: 0.45rem; transition: background 0.4s, border-color 0.4s, box-shadow 0.4s, transform 0.4s; width: 18px; }
  .tl-item.on .tl-node { background: var(--accent); border-color: var(--accent); box-shadow: 0 0 0 6px rgba(255, 180, 84, 0.18), 0 0 24px rgba(255, 180, 84, 0.5); transform: scale(1.15); }
  .tl-item.past .tl-node { border-color: var(--accent); }
  .tl-dates { font: 600 0.8rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.16em; margin: 0 0 0.9rem; text-transform: uppercase; }
  .tl-item h3 { color: var(--ink); font: 700 clamp(1.7rem, 3vw, 2.6rem) / 1.05 "Space Grotesk", "Inter", sans-serif; letter-spacing: -0.04em; margin: 0 0 0.35rem; }
  .tl-item .tl-at { color: var(--muted); font-size: 1.05rem; margin: 0 0 1.3rem; }
  .tl-desc p, .tl-desc li { color: #c3c8d6; font-size: 1rem; line-height: 1.65; margin: 0 0 0.6rem; }
  .tl-desc strong { color: var(--ink); }
`;

const Item = ({ job, i, on, past, onActive }) => {
  const ref = useRef(null);
  const hit = useInView(ref, { margin: "-42% 0px -42% 0px" }); // true while the card crosses the middle of the screen
  React.useEffect(() => { if (hit) onActive(i); }, [hit, i, onActive]);
  return (
    <motion.article ref={ref} className={`tl-item${on ? " tl-on" : ""}${past ? " tl-past" : ""}`} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-10% 0px" }} transition={{ duration: 0.8, ease: EASE }}>
      <i className="tl-node" />
      <motion.div animate={{ opacity: on ? 1 : 0.38, x: on ? 0 : 8 }} transition={{ duration: 0.5, ease: EASE }}>
        <p className="tl-dates" style={{ color: `hsl(${hue(i)},85%,68%)` }}>{job.dated}</p>
        <h3>{job.designation}</h3>
        <p className="tl-at">{job.name}</p>
        <div className="tl-desc">
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{(job.description || "").replace(/<br\s*\/?>/gi, "\n\n")}</ReactMarkdown>
        </div>
      </motion.div>
    </motion.article>
  );
};

export default function Timeline({ jobs }) {
  const list = useRef(null);
  const [active, setActive] = useState(0);
  const n = jobs.length, job = jobs[active];
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 55%", "end 55%"] });
  const grow = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.5 });
  const fill = useTransform(grow, (p) => Math.max(0, Math.min(1, p)));
  const setA = React.useCallback((i) => setActive(i), []);

  return (
    <Section aria-label="Experience timeline">
      <div className="tl-side">
        <div className="tl-glow" style={{ background: `hsla(${hue(active)},75%,48%,.2)` }} />
        <AnimatePresence>
          <motion.img key={`e${job.id}`} className={`tl-echo ${MODE[job.name] || ""}`} src={job.logo} alt="" aria-hidden="true" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: MODE[job.name] === "solid" ? 0.07 : MODE[job.name] === "mono" ? 0.08 : 0.1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: EASE }} />
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.div key={job.id} className="tl-who" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="tl-count"><b>{String(active + 1).padStart(2, "0")}</b>/ {String(n).padStart(2, "0")}</div>
            <div className="tl-logo"><img className={MODE[job.name] || ""} src={job.logo} alt={`${job.name} logo`} /></div>
            <div className="tl-range" style={{ color: `hsl(${hue(active)},85%,72%)` }}>{job.dated}</div>
            {job.companyLink ? <a className="tl-co" href={job.companyLink}>{job.name} ↗</a> : <span className="tl-co">{job.name}</span>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="tl-list" ref={list}>
        <span className="tl-rail" />
        <motion.span className="tl-fill" style={{ scaleY: fill }} />
        {jobs.map((j, i) => <Item key={j.id} job={j} i={i} on={i === active} past={i < active} onActive={setA} />)}
      </div>
    </Section>
  );
}
