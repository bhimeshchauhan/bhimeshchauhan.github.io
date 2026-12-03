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
      /* heavy charring at the corners, like a page that's been near fire, fading in toward the center */
      radial-gradient(circle at 0% 0%, rgba(25, 14, 4, 0.85), rgba(60, 35, 12, 0.4) 16%, transparent 34%),
      radial-gradient(circle at 100% 0%, rgba(25, 14, 4, 0.85), rgba(60, 35, 12, 0.4) 16%, transparent 34%),
      radial-gradient(circle at 0% 100%, rgba(25, 14, 4, 0.85), rgba(60, 35, 12, 0.4) 16%, transparent 34%),
      radial-gradient(circle at 100% 100%, rgba(25, 14, 4, 0.85), rgba(60, 35, 12, 0.4) 16%, transparent 34%),
      /* a darker scorched band hugging all four edges */
      radial-gradient(ellipse 70% 60% at 50% 50%, transparent 55%, rgba(60, 35, 12, 0.35) 85%, rgba(30, 17, 6, 0.6) 100%),
      linear-gradient(160deg, #e9cf92 0%, #d9b971 28%, #e7cf9a 52%, #c9a360 78%, #dcc081 100%);
    /* no box-shadow here: an inset shadow follows the element's actual rectangular border box,
       not the masked/irregular shape, so it was drawing a faint straight-edged rectangle right
       through the torn silhouette — exactly the "square" artifact that was reported. */
    /* An irregular, charred edge on all four sides: top/bottom are fixed-height strips, left/right
       are a seamlessly-repeating vertical strip (mask-repeat: repeat-y), so none of them stretch or
       warp on a long letter the way one single mask image would. The middle layer keeps the body
       of the sheet fully opaque, so it still reads as one continuous piece of paper. */
    -webkit-mask-image: url(/ash/paper-edge-top.png), url(/ash/paper-edge-bottom.png), url(/ash/paper-edge-left.png), url(/ash/paper-edge-right.png), linear-gradient(#fff, #fff);
    mask-image: url(/ash/paper-edge-top.png), url(/ash/paper-edge-bottom.png), url(/ash/paper-edge-left.png), url(/ash/paper-edge-right.png), linear-gradient(#fff, #fff);
    -webkit-mask-position: top, bottom, left, right, center;
    mask-position: top, bottom, left, right, center;
    -webkit-mask-size: 100% 44px, 100% 44px, 34px 140px, 34px 140px, 100% 100%;
    mask-size: 100% 44px, 100% 44px, 34px 140px, 34px 140px, 100% 100%;
    -webkit-mask-repeat: no-repeat, no-repeat, repeat-y, repeat-y, no-repeat;
    mask-repeat: no-repeat, no-repeat, repeat-y, repeat-y, no-repeat;
    color: #2b2010;
    /* a dark contact line plus a faint warm glow, both hugging the exact torn silhouette (drop-shadow
       follows the real rendered/masked shape), so the burnt edge actually shows up against a dark page
       instead of disappearing into it */
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.75)) drop-shadow(0 0 9px rgba(255, 190, 110, 0.3));
    isolation: isolate;
    margin: 0.9rem 1rem 1rem;
    padding: clamp(1.4rem, 4vw, 2.2rem) clamp(1.8rem, 5vw, 2.6rem);
    position: relative;
  }
  /* fine paper grain — this is what makes it read as a textured surface rather than a flat color */
  .paper::before {
    background-image: url(/ash/paper-grain.png);
    background-repeat: repeat;
    content: "";
    inset: 0;
    mix-blend-mode: multiply;
    opacity: 0.75;
    pointer-events: none;
    position: absolute;
    z-index: 0;
  }
  /* a charred black rim that hugs the exact torn contour on all four sides, like it was held to a flame */
  .paper::after {
    background-image: url(/ash/paper-edge-top-rim.png), url(/ash/paper-edge-bottom-rim.png), url(/ash/paper-edge-left-rim.png), url(/ash/paper-edge-right-rim.png);
    background-position: top, bottom, left, right;
    background-size: 100% 44px, 100% 44px, 34px 140px, 34px 140px;
    background-repeat: no-repeat, no-repeat, repeat-y, repeat-y;
    content: "";
    inset: 0;
    mix-blend-mode: multiply;
    pointer-events: none;
    position: absolute;
    z-index: 0;
  }
  .paper p { font-family: ${ink}; font-size: clamp(1.65rem, 4vw, 2rem); font-weight: 400; letter-spacing: 0.015em; line-height: 1.5; color: #134e32; margin: 0 0 0.45em; mix-blend-mode: multiply; text-shadow: 0 0 1px rgba(19, 78, 50, 0.35); white-space: pre-line; position: relative; z-index: 1; }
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
