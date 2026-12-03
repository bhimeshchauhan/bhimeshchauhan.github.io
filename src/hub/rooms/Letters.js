import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { letters } from "../data/letters";
import useLocal from "../useLocal";
import { Form, Remove, uid, today } from "../edit";
import { Button, GhostButton } from "../ui";
import { Wrap, Eyebrow, H2, Lede, Hand, Section, Reveal, glass, display, ink, inkFlourish } from "../ui";

// Notes she chooses to save (not every draft) go through this function to a small, un-indexed table, so a note she
// saves shows up here again whenever either of you opens this page, on any device, without anyone having to redeploy.
export const NOTES_URL = process.env.GATSBY_NOTES_URL || "https://svrkaceygixujjakhfsl.functions.supabase.co/ash-notes";

// A smooth-but-irregular torn/burnt paper edge, hand-drawn as bezier curves (not a repeating zigzag) in
// objectBoundingBox units (0–1) so it scales correctly to any card's actual width and height.
const TORN_EDGE_PATH = "M0.015,0.025 C0.08,0.005 0.14,0.03 0.22,0.008 C0.3,0.02 0.37,0.002 0.46,0.018 " +
  "C0.55,0.03 0.62,0.004 0.7,0.02 C0.78,0.03 0.86,0.006 0.985,0.018 " +
  "C0.995,0.05 0.978,0.09 0.99,0.14 C1.0,0.2 0.975,0.26 0.992,0.33 " +
  "C1.0,0.4 0.978,0.46 0.99,0.53 C1.0,0.6 0.976,0.66 0.99,0.72 " +
  "C1.0,0.78 0.975,0.84 0.988,0.9 C0.995,0.94 0.97,0.965 0.985,0.985 " +
  "C0.9,0.998 0.82,0.975 0.74,0.995 C0.66,1.0 0.58,0.978 0.5,0.996 " +
  "C0.42,1.0 0.34,0.975 0.26,0.993 C0.18,1.0 0.1,0.978 0.02,0.99 " +
  "C0.005,0.95 0.03,0.9 0.012,0.84 C0.0,0.78 0.028,0.72 0.01,0.66 " +
  "C-0.002,0.6 0.026,0.54 0.008,0.48 C-0.004,0.42 0.024,0.36 0.006,0.3 " +
  "C-0.003,0.24 0.022,0.18 0.009,0.12 C-0.002,0.08 0.02,0.05 0.015,0.025 Z";

const Envelope = styled.article`
  ${glass}
  margin-bottom: 1rem;
  overflow: hidden;
  position: relative;
  button.head {
    align-items: center; background: none; border: 0; color: inherit; cursor: pointer; display: flex; font: inherit; gap: 1rem; justify-content: space-between; padding: 1.2rem 1.4rem; text-align: left; width: 100%;
  }
  .date { color: var(--gold); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
  .date em { color: inherit; font-style: normal; opacity: 0.6; margin-left: 0.5em; text-transform: none; }
  .title { color: var(--cream); display: block; font-family: ${display}; font-size: 1.6rem; font-weight: 600; line-height: 1.15; margin-top: 0.25rem; }
  .seal { align-items: center; background: radial-gradient(circle at 35% 30%, #e0596f, #a8243a 60%, #7a1628); border-radius: 50% 46% 52% 48%; box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5), inset 0 -3px 5px rgba(0, 0, 0, 0.3), inset 0 2px 3px rgba(255, 200, 200, 0.4); color: rgba(255, 220, 225, 0.9); display: flex; flex: none; font-size: 1.1rem; height: 46px; justify-content: center; position: relative; transition: transform 0.6s cubic-bezier(.22,1,.36,1), opacity 0.4s; width: 46px; }
  .seal::before { border: 1.5px dashed rgba(255, 220, 225, 0.45); border-radius: 50%; content: ""; inset: 5px; position: absolute; }
  .seal::after { background: linear-gradient(115deg, transparent 47%, rgba(30, 8, 14, 0.85) 48.5%, rgba(30, 8, 14, 0.85) 51.5%, transparent 53%); content: ""; inset: 0; opacity: 0; position: absolute; transition: opacity 0.3s 0.2s; }
  &[data-open="true"] .seal { opacity: 0.55; transform: rotate(-16deg) scale(0.88) translateX(-4px); }
  &[data-open="true"] .seal::after { opacity: 1; }
  .paper {
    background:
      /* mottled, uneven blotches — the irregular discoloration real handmade paper has, never a repeating pattern */
      radial-gradient(ellipse 16% 10% at 9% 22%, rgba(150, 105, 45, 0.16), transparent 70%),
      radial-gradient(ellipse 22% 14% at 68% 10%, rgba(150, 105, 45, 0.13), transparent 70%),
      radial-gradient(ellipse 18% 24% at 90% 55%, rgba(150, 105, 45, 0.15), transparent 70%),
      radial-gradient(ellipse 26% 16% at 30% 60%, rgba(150, 105, 45, 0.11), transparent 70%),
      radial-gradient(ellipse 20% 18% at 55% 85%, rgba(150, 105, 45, 0.14), transparent 70%),
      radial-gradient(ellipse 14% 20% at 12% 85%, rgba(150, 105, 45, 0.1), transparent 70%),
      /* foxing: the small brown age-spots real old paper gets, scattered and irregular */
      radial-gradient(circle at 12% 18%, rgba(120, 80, 35, 0.3), transparent 4%),
      radial-gradient(circle at 34% 46%, rgba(120, 80, 35, 0.26), transparent 3%),
      radial-gradient(circle at 61% 14%, rgba(120, 80, 35, 0.24), transparent 3%),
      radial-gradient(circle at 88% 63%, rgba(120, 80, 35, 0.3), transparent 4%),
      radial-gradient(circle at 73% 88%, rgba(120, 80, 35, 0.26), transparent 3%),
      radial-gradient(circle at 20% 82%, rgba(120, 80, 35, 0.22), transparent 3%),
      radial-gradient(circle at 48% 70%, rgba(120, 80, 35, 0.18), transparent 2.5%),
      radial-gradient(circle at 42% 32%, rgba(120, 80, 35, 0.2), transparent 2.5%),
      radial-gradient(circle at 80% 28%, rgba(120, 80, 35, 0.22), transparent 3%),
      /* a burnt, weathered vignette around the perimeter, like it's been handled for years */
      radial-gradient(ellipse 78% 72% at 50% 48%, transparent 60%, rgba(92, 56, 18, 0.5) 100%),
      linear-gradient(160deg, #e9cf92 0%, #d9b971 28%, #e7cf9a 52%, #c9a360 78%, #dcc081 100%);
    box-shadow: inset 0 0 2px rgba(255, 250, 235, 0.5);
    clip-path: url(#letterTornEdge);
    color: #2b2010;
    isolation: isolate;
    margin: 0 1rem 1rem;
    padding: clamp(1.6rem, 4.5vw, 2.6rem) clamp(1.6rem, 4.5vw, 2.6rem);
    position: relative;
  }
  .paper p { font-family: ${ink}; font-size: clamp(1.65rem, 4vw, 2rem); font-weight: 400; letter-spacing: 0.015em; line-height: 1.5; color: #134e32; margin: 0 0 0.45em; mix-blend-mode: multiply; text-shadow: 0 0 1px rgba(19, 78, 50, 0.35); white-space: pre-line; position: relative; }
  .paper p:first-of-type::first-letter { color: #0d3a26; font-family: ${inkFlourish}; font-size: 2.1em; font-style: normal; text-shadow: 0.5px 0.5px 0 rgba(19, 78, 50, 0.3); }
  .paper p:last-child { color: #0d3a26; font-family: ${inkFlourish}; font-size: 1.3em; font-style: normal; margin-bottom: 0; }
  .paper p:last-child::before { content: "— "; }
  .paper .acts { align-items: center; display: flex; gap: 0.6rem; margin-top: 0.6rem; position: relative; }
`;

const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
const toBody = (text) => text.trim().split(/\n{2,}/);

export default function Letters({ focusId } = {}) {
  const [open, setOpen] = useState(() => new Set([focusId || (letters[0] ? letters[0].id : null)].filter(Boolean)));
  const openOne = (id) => setOpen((s) => new Set(s).add(id));
  const toggleOpen = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const [mine, setMine] = useLocal("ash-hub-my-letters-v1", []); // her drafts, this device only, until she saves one
  const [remote, setRemote] = useState([]); // the notes she has saved, fetched fresh every time this page loads
  const [editing, setEditing] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [t, setT] = useState(""); const [b, setB] = useState("");

  useEffect(() => {
    let live = true;
    fetch(NOTES_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { if (live) setRemote(d.notes || []); }).catch(() => {});
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!focusId) return;
    openOne(focusId);
    const el = document.getElementById(`letter-card-${focusId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusId]);

  const remoteIds = new Set(remote.map((n) => n.id));
  const saved = remote.map((n) => ({ id: n.id, date: n.date, title: n.title || "A note from me", body: toBody(n.body), mine: true, posted: true }));
  const drafts = mine.filter((m) => !remoteIds.has(m.id)).map((m) => ({ ...m, posted: false }));
  const all = [...drafts, ...saved, ...letters];

  const resetForm = () => { setT(""); setB(""); setEditing(null); setComposeOpen(false); };
  const keepDraft = (e) => {
    e.preventDefault();
    if (!b.trim()) return;
    const id = editing || uid();
    setMine((l) => [{ id, date: today(), title: t.trim() || "A note from me", body: toBody(b), mine: true }, ...l.filter((x) => x.id !== id)]);
    openOne(id); resetForm();
  };
  const save = async () => {
    if (!b.trim()) return;
    const id = editing || uid();
    const entry = { id, date: today(), title: t.trim() || "A note from me", body: b.trim() };
    const res = await fetch(NOTES_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) }).catch(() => null);
    if (!res || !res.ok) return; // offline or the function is down: nothing saved, nothing lost — she can try again
    setRemote((r) => [{ ...entry, updated_at: new Date().toISOString() }, ...r.filter((x) => x.id !== id)]);
    setMine((l) => l.filter((x) => x.id !== id)); // it now lives as a saved note, not a draft
    openOne(id); resetForm();
  };
  const editThis = (l) => { setT(l.title); setB(l.body.join("\n\n")); setEditing(l.id); setComposeOpen(true); };
  const removeDraft = (id) => setMine((m) => m.filter((x) => x.id !== id));
  const removeSaved = (id) => {
    setRemote((r) => r.filter((x) => x.id !== id));
    fetch(`${NOTES_URL}?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <>
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <defs>
          <clipPath id="letterTornEdge" clipPathUnits="objectBoundingBox">
            <path d={TORN_EDGE_PATH} />
          </clipPath>
        </defs>
      </svg>
      <Section >
          <Reveal>
            <Eyebrow>Letters</Eyebrow>
            <H2>Notes I wrote for you.</H2>
            <Lede>Open one whenever you like: on a good day, on a hard one, or on the train. <Hand>There will be more.</Hand></Lede>
          </Reveal>
          {all.map((l) => {
            const isOpen = open.has(l.id);
            return (
              <Reveal key={l.id}>
                <Envelope id={`letter-card-${l.id}`} data-open={isOpen}>
                  <button type="button" className="head" aria-expanded={isOpen} aria-controls={`letter-${l.id}`} onClick={() => toggleOpen(l.id)}>
                    <span><span className="date">{nice(l.date)}{l.mine && !l.posted ? <em>(draft)</em> : null}</span><span className="title">{l.title}</span></span>
                    <span className="seal" aria-hidden="true">♡</span>
                  </button>
                  {isOpen && (
                    <div className="paper" id={`letter-${l.id}`}>
                      {l.body.map((para, i) => <p key={i}>{para}</p>)}
                      {l.mine && !l.posted ? (
                        <div className="acts">
                          <GhostButton type="button" onClick={() => editThis(l)}>Edit this</GhostButton>
                        </div>
                      ) : null}
                      {l.mine ? <Remove type="button" style={{ position: "absolute", top: "0.8rem", right: "0.8rem" }} aria-label={l.posted ? "Delete this saved note" : "Delete this draft"} onClick={() => (l.posted ? removeSaved(l.id) : removeDraft(l.id))}>✕</Remove> : null}
                    </div>
                  )}
                </Envelope>
              </Reveal>
            );
          })}
          <div style={{ marginTop: "1rem" }}>
            <GhostButton type="button" aria-expanded={composeOpen} onClick={() => (composeOpen ? resetForm() : setComposeOpen(true))}>{composeOpen ? "Close" : "+ Write one back"}</GhostButton>
            {composeOpen && (
              <Form onSubmit={keepDraft}>
                <input aria-label="Title" placeholder="Title (optional)" value={t} onChange={(e) => setT(e.target.value)} />
                <textarea aria-label="Your letter" placeholder="Dear you…" value={b} onChange={(e) => setB(e.target.value)} />
                <div style={{ alignItems: "center", display: "flex", gap: "0.7rem" }}>
                  <Button type="submit">Keep as draft</Button>
                  <GhostButton type="button" onClick={save}>Save</GhostButton>
                </div>
              </Form>
            )}
          </div>
        </Section>

    </>
  );
}
