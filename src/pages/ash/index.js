import React, { useEffect, useState } from "react";
import { Link } from "gatsby";
import styled from "styled-components";
import { motion } from "framer-motion";
import HubLayout from "../../hub/HubLayout";
import { useRaga, RagaCard, RagaPanel } from "../../hub/RagaNow";
import Heart from "../../hub/Heart";
import { ArtHero, Stagger, Item, CountUp } from "../../hub/motion";
import { artworks, ofTheDay, byId } from "../../hub/artworks";
import { upcoming, daysUntil } from "../../hub/career/deadlines";
import { hubPath, rooms } from "../../hub/config";
import { Wrap, Eyebrow, H1, H2, H3, Card, Feature, Quote, Grid, Section, Hand, display, accent, hand } from "../../hub/ui";

// The rooms as an index in a printed catalogue: a number, a big title, a line, and the painting rising behind it on hover.
const Index = styled.ol`
  list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(232, 194, 107, 0.25);
  li { border-bottom: 1px solid rgba(232, 194, 107, 0.25); }
  a { align-items: baseline; color: inherit; display: grid; gap: 0.4rem 1.4rem; grid-template-columns: 3rem minmax(0, 1.2fr) minmax(0, 1fr) 2rem; overflow: hidden; padding: clamp(1.1rem, 2.6vw, 1.8rem) 0.4rem; position: relative; text-decoration: none; }
  .bg { background-position: center; background-size: cover; inset: 0; opacity: 0; position: absolute; transform: scale(1.06); transition: opacity 0.5s, transform 0.9s cubic-bezier(.22,1,.36,1); }
  .bg::after { background: linear-gradient(90deg, rgba(7, 10, 28, 0.92), rgba(7, 10, 28, 0.55) 60%, rgba(7, 10, 28, 0.8)); content: ""; inset: 0; position: absolute; }
  a:hover .bg, a:focus-visible .bg { opacity: 1; transform: scale(1); }
  .n { color: var(--rose); font-family: ${accent}; font-size: 1.4rem; font-style: italic; position: relative; }
  .t { font-family: ${display}; font-size: clamp(1.9rem, 5.4vw, 3.8rem); font-weight: 600; letter-spacing: -0.03em; line-height: 1.05; position: relative; transition: transform 0.45s cubic-bezier(.22,1,.36,1), color 0.3s; }
  a:hover .t, a:focus-visible .t { color: var(--gold2); transform: translateX(14px); }
  .b { color: var(--muted); font-size: 0.98rem; line-height: 1.5; position: relative; }
  .go { color: var(--gold2); font-size: 1.5rem; position: relative; text-align: right; transition: transform 0.4s cubic-bezier(.22,1,.36,1); }
  a:hover .go { transform: translateX(6px); }
  @media (max-width: 760px) { a { grid-template-columns: 2.2rem minmax(0, 1fr) 1.5rem; } .b { grid-column: 2 / 3; grid-row: 2; } .go { grid-row: 1; grid-column: 3; } }
`;
// A headline that rises out of a mask, one line at a time.
const Line = styled.span`display: block; overflow: hidden; padding: 0.06em 0 0.12em;`;
const Cue = styled(motion.div)`
  bottom: clamp(1.2rem, 4vh, 2.4rem); color: var(--gold2); font-size: 0.7rem; font-weight: 600; left: 50%; letter-spacing: 0.3em; position: absolute; text-align: center; text-transform: uppercase; transform: translateX(-50%);
  i { animation: cue 2.2s ease-in-out infinite; background: linear-gradient(var(--gold2), transparent); display: block; height: 44px; margin: 0.7rem auto 0; width: 1px; }
  @keyframes cue { 0% { transform: scaleY(0); transform-origin: top; } 50% { transform: scaleY(1); transform-origin: top; } 51% { transform-origin: bottom; } 100% { transform: scaleY(0); transform-origin: bottom; } }
`;
// The painting of the day, as a plate in a book: the work on one side, one line about it in big italics on the other.
const Plate = styled.div`
  align-items: center; display: grid; gap: clamp(1.4rem, 4vw, 3rem); grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  @media (max-width: 800px) { grid-template-columns: 1fr; }
  .frame { background: linear-gradient(135deg, #f6e3a6, #b8862f 50%, #f6e3a6); box-shadow: 0 30px 70px rgba(0, 0, 8, 0.6); padding: 9px; }
  .frame img { border: 12px solid #efe6d0; display: block; width: 100%; }
  .cat { color: var(--gold); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.26em; margin: 0 0 1rem; text-transform: uppercase; }
  .by { color: var(--rose); font-family: ${hand}; font-size: 1.5rem; margin: 1.1rem 0 0; }
`;
// Her portrait lives in the git-ignored static/ash/private/ folder, so it only shows where that file exists (it hides itself otherwise).
const Portrait = styled(motion.div)`
  border: 2px solid rgba(232, 194, 107, 0.8); border-radius: 999px 999px 24px 24px; box-shadow: 0 0 0 8px rgba(232, 194, 107, 0.12), 0 24px 70px rgba(0, 0, 12, 0.6); flex: none; height: clamp(220px, 30vw, 340px); overflow: hidden; width: clamp(180px, 24vw, 280px);
  img { height: 100%; object-fit: cover; width: 100%; }
`;
function HerPortrait() {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <Portrait initial={{ opacity: 0, scale: 0.9, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0, y: [0, -8, 0] }} transition={{ opacity: { duration: 1, delay: 0.5 }, scale: { duration: 1, delay: 0.5 }, rotate: { duration: 1, delay: 0.5 }, y: { duration: 6, repeat: Infinity, ease: "easeInOut" } }}>
      <img src="/ash/private/portrait.jpg" alt="" onError={() => setOk(false)} />
    </Portrait>
  );
}
// Cards in a row share one height, however much each one holds.
const Equal = styled(Grid)`
  align-items: stretch;
  & > * { height: 100%; }
  & > * > article { height: 100%; }
`;
const Big = styled.div`color: var(--gold2); font-family: ${display}; font-size: 3.6rem; line-height: 1; small { color: var(--muted); font-family: inherit; font-size: 1rem; margin-left: 0.4rem; }`;

export default function Today() {
  const [art, setArt] = useState(artworks[0]);
  const [next, setNext] = useState(null);
  const raga = useRaga();
  const [listen, setListen] = useState(false);
  useEffect(() => { setArt(ofTheDay()); setNext(upcoming()[0] || null); }, []);
  const left = next ? daysUntil(next.date) : null;
  return (
    <HubLayout current="home" title="Today">
      <ArtHero art={byId.starry} tall liquid>
        <Wrap style={{ paddingBottom: "clamp(5rem, 14vh, 9rem)" }}>
          <Eyebrow>For my star</Eyebrow>
          <H1 style={{ fontSize: "clamp(3rem, 10.5vw, 8.4rem)", letterSpacing: "-0.04em", lineHeight: 0.98, margin: 0 }}>
            <Line><motion.span style={{ display: "block" }} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}>My psych baby!</motion.span></Line>
            <Line><motion.em style={{ display: "block" }} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}>I’m psyched for you.</motion.em></Line>
          </H1>
        </Wrap>
        <Cue initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2, duration: 1 }}>Scroll<i /></Cue>
      </ArtHero>
      <Wrap>
        <Section>
          <Eyebrow>Right now</Eyebrow>
          <Stagger>
            <Equal cols={2}>
              <Item><RagaCard r={raga} open={listen} onToggle={() => setListen((o) => !o)} /></Item>
              <Item>
                <Card>
                  <Eyebrow>Next deadline</Eyebrow>
                  {next ? (<>
                    <Big><CountUp to={left} /><small>{left === 1 ? "day" : "days"}</small></Big>
                    <H3 style={{ marginTop: "0.5rem" }}>{next.title}</H3>
                    <p><Link to={hubPath("/career/")} state={{ tab: "deadlines" }}>See all deadlines →</Link></p>
                  </>) : <p>No dates coming up. Breathe.</p>}
                </Card>
              </Item>
            </Equal>
            <RagaPanel r={raga} open={listen} />
          </Stagger>
        </Section>
        <Section>
          <Eyebrow>Painting of the day</Eyebrow>
          <Feature>
            <Plate>
              <div className="frame"><img src={art.src} alt={`${art.title} by ${art.artist}`} /></div>
              <div>
                <p className="cat">{art.artist} · {art.year}</p>
                <Quote>{art.why}</Quote>
                <p className="by">{art.title}</p>
              </div>
            </Plate>
          </Feature>
        </Section>
        <Section>
          <Eyebrow>The rooms</Eyebrow>
          <H2 style={{ marginBottom: "1.6rem" }}>Wander in.</H2>
          <Index>
            {rooms.map((r, i) => (
              <motion.li key={r.key} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.6, delay: (i % 3) * 0.05, ease: [0.22, 1, 0.36, 1] }}>
                <Link to={hubPath(r.path)}>
                  <span className="bg" style={{ backgroundImage: `url(${byId[r.art].src})`, backgroundPosition: byId[r.art].focus }} />
                  <span className="n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="t">{r.title}</span>
                  <span className="b">{r.blurb}</span>
                  <span className="go" aria-hidden="true">→</span>
                </Link>
              </motion.li>
            ))}
          </Index>
        </Section>
      </Wrap>
    </HubLayout>
  );
}
